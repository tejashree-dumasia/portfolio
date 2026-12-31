#!/bin/bash
# Run as portfolio-web. Only static files are read from GitHub.
set -euo pipefail
umask 022
cd /var/www/portfolio
repo=https://github.com/tejashree-dumasia/portfolio.git
export GIT_TERMINAL_PROMPT=0
revision=$(git ls-remote --exit-code "$repo" refs/heads/site | cut -f1)
[[ $revision =~ ^[0-9a-f]{40}$ ]]
[[ $(readlink current || true) != "releases/$revision" ]] || exit 0
mkdir -p releases
stage=$(mktemp -d ./incoming-XXXXXXXX)
trap 'rm -rf -- "$stage"' EXIT
git clone -q --depth=1 --single-branch --branch site "$repo" "$stage/site"
test "$(git -C "$stage/site" rev-parse HEAD)" = "$revision"
rm -rf -- "$stage/site/.git"
test -s "$stage/site/index.html"
test -z "$(find "$stage/site" -type l -print -quit)"
if [[ ! -d releases/$revision ]]; then
  mv "$stage/site" "releases/$revision"
fi
ln -s "releases/$revision" "$stage/current"
mv -Tf "$stage/current" current
# Keep two previous releases for rollback. Only remove generated revision folders.
ls -t releases | tail -n +4 | while read -r old; do
  if [[ $old =~ ^[0-9a-f]{40}$ && $old != "$revision" ]]; then
    rm -rf -- "releases/$old"
  fi
done
echo "Published $revision"
