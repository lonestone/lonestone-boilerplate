import type { FilterQuery } from '@mikro-orm/core'
import { MediaService } from '../../media/media.service'
import {
  type CreatePostInput,
  enabledPostSortingKey,
  type PostFiltering,
  type PostPagination,
  type PostSorting,
  type UpdatePostInput,
} from './contracts/posts.contract'
import { EntityManager, raw } from '@mikro-orm/core'
import { Injectable, NotFoundException } from '@nestjs/common'
import slugify from 'slugify'
import { User } from '../../auth/auth.entity'
import { buildOrderBy } from '../../db/query-order.util'
import { Comment } from '../../example/comments/comments.entity'
import { Tag } from '../tags/tag.entity'
import { Post, PostVersion } from './posts.entity'

/** An update from the JSON route, or from the multipart route with an optional cover image. */
export interface UpdatePostData extends UpdatePostInput {
  coverImage?: File
}

export interface UserPostsResult {
  posts: Post[]
  total: number
  pagination: PostPagination
}

export interface PublicPostResult {
  post: Post
  commentCount: number
}

export interface PublicPostsResult {
  posts: Post[]
  total: number
  pagination: PostPagination
  commentCountByPostId: Map<string, number>
}

export interface PublicAuthorPostsResult {
  posts: Post[]
  total: number
  pagination: PostPagination
  commentCountByPostId: Map<string, number>
}

@Injectable()
export class PostService {
  constructor(
    private readonly em: EntityManager,
    private readonly mediaService: MediaService,
  ) {}

  // Find existing tags by slug or create them on the fly (used by create/update).
  private async resolveTags(names: string[]): Promise<Tag[]> {
    const tags: Tag[] = []
    for (const name of names) {
      const slug = slugify(name, { lower: true, strict: true })
      let tag = await this.em.findOne(Tag, { slug })
      if (!tag) {
        tag = new Tag()
        tag.name = name
        tag.slug = slug
        this.em.persist(tag)
      }
      tags.push(tag)
    }
    return tags
  }

  async createPost(userId: string, data: CreatePostInput): Promise<Post> {
    const user = await this.em.findOne(User, { id: userId })
    if (!user) throw new Error('User not found')

    const post = new Post()
    post.user = user

    const version = new PostVersion()
    version.post = post
    version.title = data.title
    version.content = data.content
    post.versions.add(version)

    if (data.tags) post.tags.set(await this.resolveTags(data.tags))

    this.em.persist([post, version])
    await this.em.flush()
    return post
  }

  async updatePost(postId: string, userId: string, data: UpdatePostData): Promise<Post> {
    const post = await this.em.findOne(
      Post,
      { id: postId, user: userId },
      { populate: ['versions', 'tags', 'coverImage'] },
    )
    if (!post) throw new NotFoundException('Post not found')

    const latestVersion = await this.em.findOne(
      PostVersion,
      { post: post.id },
      {
        orderBy: { createdAt: 'DESC' },
      },
    )
    if (!latestVersion) throw new Error('No version found')

    // We create a new version only if the post is published and the last version
    // was created before the publication
    const shouldCreateNewVersion = post.publishedAt && post.publishedAt < latestVersion.createdAt

    if (shouldCreateNewVersion) {
      const version = new PostVersion()
      version.post = post
      version.title = data.title ?? latestVersion.title
      version.content = data.content ?? latestVersion.content
      post.versions.add(version)
      this.em.persist(version)
    } else {
      // Otherwise we update the last version
      if (data.title) latestVersion.title = data.title
      if (data.content) latestVersion.content = data.content
    }

    if (data.tags) post.tags.set(await this.resolveTags(data.tags))

    await this.flushWithCoverImage(post, data.coverImage)
    return post
  }

  async setCoverImage(postId: string, userId: string, file: File): Promise<Post> {
    const post = await this.findOwnedPost(postId, userId)
    await this.flushWithCoverImage(post, file)
    return post
  }

  async removeCoverImage(postId: string, userId: string): Promise<void> {
    const post = await this.findOwnedPost(postId, userId)
    const coverImage = post.coverImage
    if (!coverImage) throw new NotFoundException('Post cover image not found')

    post.coverImage = undefined
    this.em.remove(coverImage)
    await this.em.flush()
    await this.mediaService.remove(coverImage)
  }

  // One query for all posts in a page, instead of one count query per post.
  private async countCommentsByPostId(posts: Post[]): Promise<Map<string, number>> {
    const commentCountByPostId = new Map<string, number>()
    posts.forEach((post) => commentCountByPostId.set(post.id, 0))
    if (posts.length === 0) return commentCountByPostId

    const comments = await this.em.find(
      Comment,
      { post: { $in: posts.map((post) => post.id) } },
      { fields: ['id', 'post'] },
    )
    for (const comment of comments) {
      commentCountByPostId.set(
        comment.post.id,
        (commentCountByPostId.get(comment.post.id) ?? 0) + 1,
      )
    }

    return commentCountByPostId
  }

  async computeSlug(post: Post) {
    if (post.versions.length === 0) return

    const baseSlug = slugify(post.versions.getItems()[0].title, {
      lower: true,
      strict: true,
    })
    const shortId = post.id.substring(0, 8)
    return `${baseSlug}-${shortId}`
  }

  async publishPost(userId: string, postId: string): Promise<Post> {
    const post = await this.em.findOne(
      Post,
      { id: postId, user: userId },
      { populate: ['versions', 'tags', 'coverImage'] },
    )
    if (!post) throw new NotFoundException('Post not found')

    const latestVersion = await this.em.findOne(
      PostVersion,
      { post: post.id },
      {
        orderBy: { createdAt: 'DESC' },
      },
    )
    if (!latestVersion) throw new Error('No version found')

    const now = new Date()
    // We check that the last version is older than the publication date
    if (latestVersion.createdAt > now) {
      throw new Error('Cannot publish: latest version is newer than publication date')
    }

    if (!post.publishedAt) {
      post.slug = await this.computeSlug(post)
    }

    post.publishedAt = now

    await this.em.flush()

    return post
  }

  async unpublishPost(userId: string, postId: string): Promise<Post> {
    const post = await this.em.findOne(
      Post,
      { id: postId, user: userId },
      { populate: ['versions', 'tags', 'coverImage'] },
    )
    if (!post) throw new NotFoundException('Post not found')

    post.publishedAt = undefined
    await this.em.flush()
    return post
  }

  async getUserPost(postId: string, userId: string): Promise<Post> {
    const post = await this.em.findOne(
      Post,
      { id: postId, user: userId },
      {
        populate: ['versions', 'user', 'coverImage'],
      },
    )
    if (!post) throw new NotFoundException('Post not found')

    return post
  }

  async getUserPosts(
    userId: string,
    pagination: PostPagination,
    sort?: PostSorting,
    filter?: PostFiltering,
  ): Promise<UserPostsResult> {
    const where: FilterQuery<Post> = { user: userId }
    const orderBy = buildOrderBy({
      sort,
      allowedProperties: enabledPostSortingKey,
      defaultProperty: 'createdAt',
    })

    if (filter?.length) {
      filter.forEach((item) => {
        if (item.property === 'title') {
          where.versions = { title: { $like: `%${item.value}%` } }
        }
      })
    }

    const [posts, total] = await this.em.findAndCount(Post, where, {
      populate: ['versions', 'coverImage'],
      orderBy,
      limit: pagination.pageSize,
      offset: pagination.offset,
    })

    return {
      posts,
      total,
      pagination,
    }
  }

  async getRandomPublicPost(): Promise<PublicPostResult> {
    const postsCount = await this.em.count(Post, {
      publishedAt: { $ne: null },
    })
    if (postsCount === 0) throw new NotFoundException('No post found')

    const randomIndex = Math.floor(Math.random() * postsCount)
    const posts = await this.em.find(
      Post,
      { publishedAt: { $ne: null } },
      {
        populate: ['user', 'versions', 'tags', 'coverImage'],
        orderBy: { createdAt: 'DESC' },
        offset: randomIndex,
        limit: 1,
      },
    )

    const randomPost = posts[0]
    if (!randomPost?.slug) throw new NotFoundException('No post found')

    const commentCount = await this.em.count(Comment, { post: randomPost.id })

    return {
      post: randomPost,
      commentCount,
    }
  }

  async getPublicPosts(
    pagination: PostPagination,
    sort?: PostSorting,
    filter?: PostFiltering,
  ): Promise<PublicPostsResult> {
    const where: FilterQuery<Post> = { publishedAt: { $ne: null } }
    const orderBy = buildOrderBy({
      sort,
      allowedProperties: enabledPostSortingKey,
      defaultProperty: 'publishedAt',
      stableProperty: 'createdAt',
    })

    if (filter?.length) {
      filter.forEach((item) => {
        if (item.property === 'title') {
          where.versions = { title: { $like: `%${item.value}%` } }
        }
        if (item.property === 'tag') {
          where.tags = { $or: [{ slug: item.value }, { name: item.value }] }
        }
      })
    }

    const [posts, total] = await this.em.findAndCount(Post, where, {
      populate: ['user', 'versions', 'tags', 'coverImage'],
      orderBy,
      limit: pagination.pageSize,
      offset: pagination.offset,
    })

    const commentCountByPostId = await this.countCommentsByPostId(posts)

    return {
      posts,
      total,
      pagination,
      commentCountByPostId,
    }
  }

  async getPublicPostsByAuthor(
    authorSlug: string,
    pagination: PostPagination,
    sort?: PostSorting,
  ): Promise<PublicAuthorPostsResult> {
    const author = await this.em.findOne(User, { name: authorSlug })
    if (!author) throw new NotFoundException(`Author not found: ${authorSlug}`)

    const orderBy = buildOrderBy({
      sort,
      allowedProperties: enabledPostSortingKey,
      defaultProperty: 'publishedAt',
      stableProperty: 'createdAt',
    })

    const where: FilterQuery<Post> = {
      user: author.id,
      publishedAt: { $ne: null },
    }

    const [posts, total] = await this.em.findAndCount(Post, where, {
      populate: ['user', 'versions', 'tags', 'coverImage'],
      orderBy,
      limit: pagination.pageSize,
      offset: pagination.offset,
    })

    const commentCountByPostId = await this.countCommentsByPostId(posts)

    return { posts, total, pagination, commentCountByPostId }
  }

  async likePost(slug: string): Promise<PublicPostResult> {
    const post = await this.em.findOne(
      Post,
      { slug, publishedAt: { $ne: null } },
      { populate: ['user', 'versions', 'tags', 'coverImage'] },
    )

    if (!post) throw new NotFoundException(`Post not found: ${slug}`)

    // A SQL fragment inside a MikroORM call is allowed: see "Queries" in references/backend.mdx.
    await this.em.nativeUpdate(Post, { id: post.id }, { likesCount: raw('"likesCount" + 1') })
    await this.em.refresh(post, { populate: ['user', 'versions', 'tags', 'coverImage'] })

    const commentCount = await this.em.count(Comment, { post: post.id })

    return { post, commentCount }
  }

  async getPublicPost(slug: string): Promise<PublicPostResult> {
    const post = await this.em.findOne(
      Post,
      { slug, publishedAt: { $ne: null } },
      {
        populate: ['user', 'versions', 'tags', 'coverImage'],
      },
    )

    if (!post) throw new NotFoundException('Post not found')

    const commentCount = await this.em.count(Comment, {
      post: post.id,
    })

    return {
      post,
      commentCount,
    }
  }

  /**
   * Saves the post's pending changes, with a new cover image when a file is given. The uploaded
   * file is removed if the save fails. The previous file is removed only once the save succeeded,
   * so a failed save keeps the current image working.
   */
  private async flushWithCoverImage(post: Post, file?: File): Promise<void> {
    const previousCoverImage = file ? post.coverImage : undefined
    const coverImage = file
      ? this.mediaService.attach(await this.mediaService.upload(file))
      : undefined
    if (coverImage) post.coverImage = coverImage
    if (previousCoverImage) this.em.remove(previousCoverImage)

    try {
      await this.em.flush()
    } catch (error: unknown) {
      if (coverImage) await this.mediaService.remove(coverImage)
      throw error
    }

    if (previousCoverImage) await this.mediaService.remove(previousCoverImage)
  }

  private async findOwnedPost(postId: string, userId: string): Promise<Post> {
    const post = await this.em.findOne(
      Post,
      { id: postId, user: userId },
      { populate: ['versions', 'tags', 'coverImage'] },
    )
    if (!post) throw new NotFoundException('Post not found')

    return post
  }
}
