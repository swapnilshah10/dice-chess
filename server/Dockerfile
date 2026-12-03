# Distroless runtime: just Node + libc. No shell, no package manager, no perl/util-linux/ncurses to attack.
FROM gcr.io/distroless/nodejs22-debian12:nonroot
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5080
WORKDIR /app
COPY package.json ./
COPY node_modules ./node_modules
COPY server ./server
COPY src ./src
COPY out ./out
USER 65534:65534
EXPOSE 5080
HEALTHCHECK --interval=30s --timeout=3s CMD ["/nodejs/bin/node","-e","fetch('http://127.0.0.1:5080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["--import","tsx","server/index.ts"]
