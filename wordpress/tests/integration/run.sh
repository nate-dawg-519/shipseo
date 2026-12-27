#!/usr/bin/env bash
# Try the plugin on a throwaway WordPress with other real plugins, downloaded from WordPress.org. Needs Docker.
# Usage: run.sh "wordpress-seo woocommerce" "Yoast SEO" [WordPress image tag]
#   1: WordPress.org names of the plugins to install, or "" for none
#   2: the SEO plugin ShipSEO should notice, or ""
set -euo pipefail

plugins=${1-}
seo=${2-}
tag=${3:-latest}
here=$(cd "$(dirname "$0")" && pwd)
name=shipseo-test-$$
secret=$(openssl rand -hex 16)

cleanup() {
  docker rm -fv "$name-web" "$name-db" >/dev/null 2>&1 || true
  docker network rm "$name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

settings=(
  -e WORDPRESS_DB_HOST="$name-db" -e WORDPRESS_DB_USER=wp -e WORDPRESS_DB_PASSWORD="$secret" -e WORDPRESS_DB_NAME=wp
  -e "WORDPRESS_CONFIG_EXTRA=define( 'WP_ENVIRONMENT_TYPE', 'local' ); define( 'AUTOMATIC_UPDATER_DISABLED', true );"
)
docker network create "$name" >/dev/null
docker run -d --name "$name-db" --network "$name" \
  -e MARIADB_DATABASE=wp -e MARIADB_USER=wp -e MARIADB_PASSWORD="$secret" -e MARIADB_RANDOM_ROOT_PASSWORD=1 mariadb:lts >/dev/null
docker run -d --name "$name-web" --network "$name" "${settings[@]}" \
  -v "$here/../../shipseo:/var/www/html/wp-content/plugins/shipseo:ro" "wordpress:$tag" >/dev/null

# Shares the web server's files and its idea of "localhost", so the site opens itself just as it would for real.
site() {
  docker run --rm --user 33:33 -e HOME=/tmp --volumes-from "$name-web" --network "container:$name-web" \
    "${settings[@]}" -v "$here:/tests:ro" wordpress:cli "$@"
}

# WooCommerce needs more memory than PHP's command line default.
wp() { site php -d memory_limit=512M /usr/local/bin/wp "$@"; }

for try in $(seq 30); do
  if wp db query 'SELECT 1' >/dev/null 2>&1; then break; fi
  if [ "$try" = 30 ]; then
    docker logs "$name-web" | tail -20
    exit 1
  fi
  sleep 2
done

wp core install --url=http://localhost --title=Test --admin_user=admin --admin_password="$secret" --admin_email=admin@example.com --skip-email
wp rewrite structure '/%postname%/'
# First, because several SEO plugins open their setup wizard in place of whatever is activated next.
wp plugin activate shipseo
# shellcheck disable=SC2086 # One word for each plugin.
if [ -n "$plugins" ]; then wp plugin install $plugins --activate; fi
wp plugin list --status=active
wp core version

seed=$(wp eval-file /tests/seed.php "$seo" | tail -n 1)
wp rewrite flush
site sh -c 'printf %s "$1" > /tmp/seed.json && php /tests/drive.php http://localhost /tmp/seed.json "$2"' sh "$seed" "$seo"

# Nothing ShipSEO does should put a warning in the server's log.
if docker logs "$name-web" 2>&1 | grep -i 'PHP.*plugins/shipseo/'; then exit 1; fi
