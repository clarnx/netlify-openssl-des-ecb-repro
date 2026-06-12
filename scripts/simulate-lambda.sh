#!/usr/bin/env bash
set -euo pipefail

IMAGE="${LAMBDA_IMAGE:-public.ecr.aws/lambda/nodejs:22}"

echo "=== Simulating AWS Lambda Node.js runtime (${IMAGE}) ==="
echo

echo "--- Default runtime (no env vars) ---"
docker run --rm --entrypoint="" "$IMAGE" node -e "
const crypto = require('crypto');
const diag = {
  node: process.version,
  openssl: process.versions.openssl,
  desEcb: crypto.getCiphers().includes('des-ecb'),
};
try {
  crypto.createCipheriv('des-ecb', Buffer.alloc(8), null);
  diag.desEcbWorks = true;
} catch (e) {
  diag.desEcbWorks = false;
  diag.error = e.code;
}
console.log(JSON.stringify(diag, null, 2));
"

echo
echo "--- With NODE_OPTIONS only (common misconfiguration) ---"
docker run --rm --entrypoint="" -e "NODE_OPTIONS=--openssl-legacy-provider" "$IMAGE" node -e "
const crypto = require('crypto');
const diag = {
  nodeOptions: process.env.NODE_OPTIONS,
  desEcb: crypto.getCiphers().includes('des-ecb'),
};
try {
  crypto.createCipheriv('des-ecb', Buffer.alloc(8), null);
  diag.desEcbWorks = true;
} catch (e) {
  diag.desEcbWorks = false;
  diag.error = e.code;
}
console.log(JSON.stringify(diag, null, 2));
" 2>&1

echo
echo "--- With NODE_OPTIONS + OPENSSL_MODULES (required fix) ---"
docker run --rm --entrypoint="" \
  -e "NODE_OPTIONS=--openssl-legacy-provider" \
  -e "OPENSSL_MODULES=/var/lang/lib/ossl-modules/" \
  "$IMAGE" node -e "
const crypto = require('crypto');
const diag = {
  nodeOptions: process.env.NODE_OPTIONS,
  opensslModules: process.env.OPENSSL_MODULES,
  desEcb: crypto.getCiphers().includes('des-ecb'),
};
try {
  crypto.createCipheriv('des-ecb', Buffer.alloc(8), null);
  diag.desEcbWorks = true;
} catch (e) {
  diag.desEcbWorks = false;
  diag.error = e.code;
}
console.log(JSON.stringify(diag, null, 2));
"
