set -e
node build-client.mjs
npx --no-install esbuild worker.js --bundle --format=esm --minify --loader:.html=text --loader:.jpg=dataurl --outfile=dist/server/index.js
