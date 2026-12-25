#!/bin/sh
# Builds the web app into dist/sat.
# STABLE_NAMES=1 calls the files a/1.js, a/2.js… (for a claude.ai artifact). A website needs the default names, which change
# with the content: otherwise a browser could mix cached files of two versions.
set -e
cd "$(dirname "$0")/.."
sh scripts/courses/build.sh
out=dist/sat
AULA_EDITION=sat npx vite build -c vite.web.config.ts --logLevel warn
if [ -n "$STABLE_NAMES" ]; then node scripts/build/shortNames.mjs $out; fi
node scripts/build/offline.mjs $out
# the AGPL gives everyone who uses the page a right to its source, so each build carries it
git ls-files -co --exclude-standard -- . ':!docs/media' ':!native' ':!build' ':!scripts/video' | while read -r f; do [ -f "$f" ] && echo "$f"; done | tar -czf $out/source.tar.gz -T -
echo "$out: $(find $out -type f | wc -l) files, $(du -sh $out | cut -f1)"
