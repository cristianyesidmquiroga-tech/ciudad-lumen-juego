# Web del juego: archivos estáticos con nginx sin root. La dirección del servidor sale de SERVIDOR_WS.
FROM nginxinc/nginx-unprivileged:stable-alpine

COPY web/ /usr/share/nginx/html/
COPY docker/web.conf.template /etc/nginx/templates/default.conf.template

ENV SERVIDOR_WS=wss://servidor.ejemplo/ws
EXPOSE 8080
