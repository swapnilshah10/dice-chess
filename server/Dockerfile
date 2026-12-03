# Minimal runtime image for the Dice Chess server (serves the static export and /ws).
FROM node:22-slim
# Drop package managers and corepack: the runtime never needs them, and an attacker shouldn't get them.
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn* /usr/local/bin/yarn* \
 && (apt-get update -qq && apt-get -y -qq upgrade; apt-get purge -y --auto-remove curl wget 2>/dev/null); rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5080
WORKDIR /app
COPY package.json ./
COPY node_modules ./node_modules
COPY --chown=root:root server ./server
COPY --chown=root:root src ./src
COPY --chown=root:root out ./out
USER 65534:65534
EXPOSE 5080
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:5080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","--import","tsx","server/index.ts"]
