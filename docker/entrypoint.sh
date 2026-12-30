#!/bin/sh
set -e

# storage/app liegt auf einem Volume. Dort überlebt die Datenbank jeden neuen Container.
mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs
touch "$DB_DATABASE"
chown -R www-data:www-data storage bootstrap/cache

su-exec www-data php artisan migrate --force
su-exec www-data php artisan optimize

exec "$@"
