# Used by directory scanners to list the tools. The image runs the launcher in
# guide mode: the real server lives in the Mac app and cannot run in a container.
FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY server ./server
CMD ["node", "server/makegames-mcp.mjs"]
