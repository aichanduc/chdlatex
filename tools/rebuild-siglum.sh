#!/usr/bin/env bash
set -euo pipefail
source_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
install_package(){
  local remote="$1" dest="$2" digest="$3"
  curl -fsSL -o archive.tgz "https://registry.npmjs.org/$remote"
  echo "$digest  archive.tgz" | sha256sum --check --status
  mkdir -p "$dest"
  tar --extract --gzip --file=archive.tgz --strip-components=1 --directory="$dest"
}
install_package '@siglum/engine/-/engine-0.2.2.tgz' node_modules/@siglum/engine 7ece3a28307a66b72cc08c1aac526348f34c5259a54e1907aed05a24c5e29b95
install_package '@siglum/filesystem/-/filesystem-0.3.0.tgz' node_modules/@siglum/filesystem 2eaa42ab9d84dd5c68301d3d5da19ad457d915662914c9c1cfc878231ec1e723
install_package 'fflate/-/fflate-0.8.2.tgz' node_modules/fflate 61fd5061e2fc8e5e3e3129f7f2fec7bd78a313e1bf4becbf1cc1cc9998d141dc
printf "throw new Error('Optional BLAKE3 not bundled'); export function hash() {}" > blake3-disabled.js
if [[ -n ${ESBUILD:-} ]]; then builder=("$ESBUILD"); else builder=(npx --yes esbuild@0.28.2); fi
"${builder[@]}" node_modules/@siglum/engine/src/index.js --bundle --format=esm --platform=browser --target=es2022 --alias:blake3-wasm/browser.js=./blake3-disabled.js --outfile="$source_root/vendor/tex/siglum.mjs"
cp node_modules/@siglum/engine/src/worker.js "$source_root/vendor/tex/worker.js"
cp node_modules/@siglum/filesystem/LICENSE "$source_root/vendor/tex/LICENSE-filesystem"
cp node_modules/fflate/LICENSE "$source_root/vendor/tex/LICENSE-fflate"
