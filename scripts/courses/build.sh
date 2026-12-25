#!/bin/sh
# Rebuilds resources/editions from the course sources in this folder.
set -e
cd "$(dirname "$0")/../.."
npx esbuild scripts/courses/build.ts --bundle --platform=node --format=cjs --tsconfig=tsconfig.node.json --outfile=out/.courses.cjs --log-level=warning
node out/.courses.cjs
