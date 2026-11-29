FROM node:22-trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium postgresql postgresql-client poppler-utils libnss3-tools openssl util-linux ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/contract-hml
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund && npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund @playwright/test@1.56.1 express@5.2.1 pg@8.23.0
COPY . .
COPY scripts/protected-browser-hml-runner.sh ./runner.sh
CMD ["/bin/sh","/opt/contract-hml/runner.sh"]
