import crypto from "node:crypto";

/**
 * Mirrors legacy integrations that still rely on DES-ECB via Node's native crypto.
 * This fails on AWS Lambda / Netlify Functions without the OpenSSL legacy provider.
 */
export function encryptWithDesEcb(plaintext: string, key: Buffer): string {
  const cipher = crypto.createCipheriv("des-ecb", key, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]).toString("base64");
}

export function getCryptoDiagnostics() {
  const ciphers = crypto.getCiphers();
  return {
    nodeVersion: process.version,
    opensslVersion: process.versions.openssl,
    hasDesEcb: ciphers.includes("des-ecb"),
    legacyCiphers: ["des-ecb", "des-cbc", "rc4", "bf-ecb"].filter((name) =>
      ciphers.includes(name),
    ),
    nodeOptions: process.env.NODE_OPTIONS ?? null,
    opensslModules: process.env.OPENSSL_MODULES ?? null,
    opensslConf: process.env.OPENSSL_CONF ?? null,
  };
}
