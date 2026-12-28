#!/usr/bin/env bash
# Makes shipseo.zip, ready to upload to WordPress. Usage: wordpress/build.sh [output folder]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$(mkdir -p "${1:-$here/dist}" && cd "${1:-$here/dist}" && pwd)"

header="$(sed -n 's/^ \* Version: *//p' "$here/shipseo/shipseo.php")"
constant="$(sed -n "s/^define( 'SHIPSEO_VERSION', '\(.*\)' );/\1/p" "$here/shipseo/shipseo.php")"
stable="$(sed -n 's/^Stable tag: *//p' "$here/shipseo/readme.txt")"
if [ "$header" != "$constant" ] || [ "$header" != "$stable" ]; then
  echo "Versions differ: header $header, constant $constant, readme $stable" >&2
  exit 1
fi

rm -f "$out/shipseo.zip"
(cd "$here" && zip -qrX "$out/shipseo.zip" shipseo -x '*/.*')
echo "$out/shipseo.zip ($header)"
