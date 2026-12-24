#!/bin/sh
# Builds both web apps: dist/mathcounts and dist/sat. Pass one name to build only that one.
set -e
cd "$(dirname "$0")/.."
sh scripts/courses/build.sh
for e in ${1:-mathcounts sat}; do AULA_EDITION=$e npx vite build -c vite.web.config.ts --logLevel warn; node scripts/build/shortNames.mjs dist/$e
  # the AGPL gives everyone who uses the page a right to its source, so each build carries it
  git ls-files -co --exclude-standard -- . ':!docs/media' ':!native' ':!build' ':!scripts/video' | while read -r f; do [ -f "$f" ] && echo "$f"; done | tar -czf dist/$e/source.tar.gz -T -
  echo "dist/$e: $(find dist/$e -type f | wc -l) files, $(du -sh dist/$e | cut -f1)"; done
