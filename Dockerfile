FROM golang:1.27-bookworm AS source
WORKDIR /src
COPY go.mod go.sum ./
COPY internal/ internal/
COPY cmd/ cmd/

FROM source AS native
RUN CGO_ENABLED=0 go build -trimpath -o /kart-api ./cmd/api

FROM alpine:3.23 AS api
COPY --from=native /kart-api /usr/local/bin/kart-api
USER 10001:10001
ENTRYPOINT ["kart-api"]

FROM node:22-bookworm-slim AS client
WORKDIR /src/web
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY --from=source /usr/local/go /usr/local/go
ENV PATH="/usr/local/go/bin:${PATH}"
COPY --from=source /src /src
COPY api/ /src/api/
COPY web/index.html web/prepare.mjs web/tsconfig.json web/vite.config.ts ./
COPY web/src/ src/
COPY web/public/ public/
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine AS web
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=client /src/web/dist /usr/share/nginx/html
