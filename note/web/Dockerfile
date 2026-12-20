# Konteks build berisi folder web/ dan mobile/ hasil `yarn affine ... build`.
FROM nginx:1.29-alpine@sha256:5616878291a2eed594aee8db4dade5878cf7edcb475e59193904b198d9b830de
ENV BACKEND_HOST=affine:3010 NGINX_ENVSUBST_FILTER=^BACKEND_HOST$
COPY note.conf.template /etc/nginx/templates/default.conf.template
COPY web /srv/web
COPY mobile /srv/mobile
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/healthz
