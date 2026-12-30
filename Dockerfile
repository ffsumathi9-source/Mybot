FROM node:20-bookworm-slim

# git: one Baileys dependency is fetched from GitHub
# ffmpeg: audio/video conversion (yt-dlp, video stickers)
# curl: to fetch yt-dlp | fonts-noto-core: Sinhala/Tamil letters in text stickers (.ttp)
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates ffmpeg curl unzip fonts-noto-core \
    && rm -rf /var/lib/apt/lists/*

# yt-dlp standalone binary (no Python needed). Re-deploy to get a newer version.
RUN curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp \
    && chmod a+rx /usr/local/bin/yt-dlp

# deno: yt-dlp needs a JavaScript runtime for YouTube nowadays (without it many YouTube links fail)
RUN curl -fsSL https://github.com/denoland/deno/releases/latest/download/deno-x86_64-unknown-linux-gnu.zip -o /tmp/deno.zip \
    && unzip -o /tmp/deno.zip -d /usr/local/bin && chmod a+rx /usr/local/bin/deno && rm /tmp/deno.zip || true

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
# optional: set the service variable BAILEYS_VERSION (e.g. latest) to use another WhatsApp library version
ARG BAILEYS_VERSION
RUN if [ -n "$BAILEYS_VERSION" ]; then npm install --omit=dev @whiskeysockets/baileys@$BAILEYS_VERSION; fi
COPY . .
ENV NODE_ENV=production
CMD ["node", "start.js"]
