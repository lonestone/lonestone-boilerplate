// Empty on purpose. In a container, the start script (docker-entrypoint.sh) overwrites this file
// with the public settings of the environment. The dev server reads the .env file instead, so this
// file only keeps it from answering 404.
window.ENV = {}
