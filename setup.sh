#!/bin/bash
# Install the private workspace. The docs host needs no secrets or services.
set -euo pipefail
cd "$(dirname "$0")"
if [ -x "$PWD/.data/runtime/bin/node" ]; then
  export PATH="$PWD/.data/runtime/bin:$PATH"
fi

command -v node >/dev/null || { echo "error: install Node.js first" >&2; exit 1; }
command -v pnpm >/dev/null || { echo "error: install pnpm (see package.json)" >&2; exit 1; }

pnpm install --frozen-lockfile
echo "Setup done. Start the app with ./run.sh"
