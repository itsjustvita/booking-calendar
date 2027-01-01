# syntax=docker/dockerfile:1

FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --ignore-platform-reqs
COPY . .
RUN composer dump-autoload --no-dev --no-scripts --optimize

FROM node:22-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
# Ziggy und eine der Tailwind-Quellen liegen in vendor/.
COPY --from=vendor /app/vendor ./vendor
ARG VITE_APP_NAME
RUN npm run build

FROM php:8.4-fpm-alpine
# GD verkleinert die Fotos auf Hüttagram. Alles andere, was die App an PHP-Erweiterungen braucht (auch SQLite), ist im Image schon drin.
RUN apk add --no-cache nginx sqlite su-exec supervisor libjpeg-turbo libpng \
    && apk add --no-cache --virtual .gd-deps libjpeg-turbo-dev libpng-dev \
    && docker-php-ext-configure gd --with-jpeg \
    && docker-php-ext-install gd opcache \
    && apk del .gd-deps \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && sed -i 's#^access.log = .*#access.log = /dev/null#' /usr/local/etc/php-fpm.d/docker.conf
COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-app.ini"
COPY docker/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/supervisord.conf /etc/supervisord.conf
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh

WORKDIR /var/www/html
COPY --from=vendor /app .
COPY --from=frontend /app/public/build ./public/build

EXPOSE 80
ENTRYPOINT ["entrypoint.sh"]
CMD ["supervisord", "-c", "/etc/supervisord.conf"]
