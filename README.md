# openssl des-ecb thing on netlify

threw this together while debugging scandic-web — suddenly started getting `ERR_OSSL_EVP_UNSUPPORTED` in functions for anything using `des-ecb`. works fine locally, breaks on netlify. annoying.

it's a tiny next app. homepage pings `/api/crypto-test` and just shows red or green.

## how to try it

hook it up to a new netlify site, `npm run build`, deploy. don't add any openssl env vars yet — you want to see it fail first.

should be red. `ERR_OSSL_EVP_UNSUPPORTED`, no `des-ecb`.

then stick these in the netlify ui under environment variables. **functions** scope. all deploy contexts is fine.

```
NODE_OPTIONS=--openssl-legacy-provider
OPENSSL_MODULES=/var/lang/lib/ossl-modules
```

redeploy. clear cache if you want. reload. goes green.

(putting them in netlify.toml doesn't work btw — build env ≠ function runtime)

## why two vars

lambda + openssl 3 = legacy ciphers off unless you load the legacy provider. `--openssl-legacy-provider` on its own still fails on lambda with "Unable to load legacy provider". you also need `OPENSSL_MODULES` pointed at `/var/lang/lib/ossl-modules`.

found that here: https://github.com/aws/aws-lambda-base-images/issues/114

## misc

- `/api/crypto-test` — json
- `/.netlify/functions/crypto-diagnostics` — same check, separate function
- `./scripts/simulate-lambda.sh` — docker image `public.ecr.aws/lambda/nodejs:22` if you want to poke at it locally

long term you probably shouldn't be on des-ecb at all but that's a different conversation.
