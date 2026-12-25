---
id: unreleased/sentry-rules
domain: monitoring
classification: migration
---

# Mask personal data in the Sentry project settings

## Goal

Emails and IP addresses are masked by the settings of each Sentry project, and the monitoring page says so.

## Why

The API sends personal data to Sentry (`sendDefaultPii: true`), and Sentry's default scrubbing does not reliably remove emails. Nothing in the documentation said so.

Masking in code (`beforeSend`) was rejected: it has to be written and maintained in every app, and it hides context that helps to debug. The Sentry settings cover every app that sends to the project, without a deployment.

## Applies When

- The project uses Sentry: `rg "@sentry/" apps/*/package.json` has a match.

## Do Not Apply When

- The project sends its errors to a compatible alternative that has no such settings. Tell the human, and mask by another means.

## Observable Gaps

1. **Documented rules** — signal: `rg "Mask emails and IP addresses in the settings" apps/documentation/src/content/docs/core-features/2_monitoring.mdx` has no match. Add the "Rules" section from the reference `2_monitoring.mdx`. Done when: the command matches.
2. **Link from the general rules** — signal: `rg "Sentry rules" apps/documentation/src/content/docs/references/general.mdx` has no match. Add the link from the reference. Done when: the command matches.
3. **Scrubbing in code** — signal: `rg "beforeSend|beforeBreadcrumb" apps/*/src apps/*/app` has a match. Report it to the human, with the reference `2_monitoring.mdx`. Remove it only if they agree, and only once the Sentry settings mask the same data. Done when: the human has decided.

## Out of Scope

- The options of `Sentry.init`.
- Events already stored in Sentry.

## Reference Paths

- `apps/documentation/src/content/docs/core-features/2_monitoring.mdx` — **adapt**
- `apps/documentation/src/content/docs/references/general.mdx` — **adapt**

## Validation

- The human confirms that each Sentry project masks emails and IP addresses, following the Sentry pages linked in the "Rules" section. The repository cannot show these settings. Do not change Sentry yourself.

## Record Result

Run `pnpm boilerplate upgrade record --id unreleased/sentry-rules --applied`.
