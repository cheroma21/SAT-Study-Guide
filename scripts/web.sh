#!/bin/sh
# Builds both web apps, dist/mathcounts and dist/sat, and the page that links to them. Pass one name to build only that one.
# STABLE_NAMES=1 calls the files a/1.js, a/2.js… (for a claude.ai artifact). A website needs the default names, which change
# with the content: otherwise a browser could mix cached files of two versions.
set -e
cd "$(dirname "$0")/.."
sh scripts/courses/build.sh
for e in ${1:-mathcounts sat}; do AULA_EDITION=$e npx vite build -c vite.web.config.ts --logLevel warn
  if [ -n "$STABLE_NAMES" ]; then node scripts/build/shortNames.mjs dist/$e; fi
  node scripts/build/offline.mjs dist/$e
  # the AGPL gives everyone who uses the page a right to its source, so each build carries it
  git ls-files -co --exclude-standard -- . ':!docs/media' ':!native' ':!build' ':!scripts/video' | while read -r f; do [ -f "$f" ] && echo "$f"; done | tar -czf dist/$e/source.tar.gz -T -
  echo "dist/$e: $(find dist/$e -type f | wc -l) files, $(du -sh dist/$e | cut -f1)"; done
cp src/web/home.html dist/index.html
for e in sat mathcounts; do cp editions/$e/icons/256x256.png dist/$e.png; done
