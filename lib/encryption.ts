import crypto from "node:crypto";
import fs from "node:fs";
import forge from "node-forge";

const REFID_PATTERN = /^[a-zA-Z0-9_-]{8,128}$/;

// mirrors scandic BOOKING_ENCRYPTION_KEY — 8-byte DES key
const ENCRYPTION_KEY = Buffer.from(
  process.env.BOOKING_ENCRYPTION_KEY ?? "12345678",
  "utf8",
).subarray(0, 8);

// known ciphertext for booking-ref-42 + key 12345678 (for testing when encrypt fails)
export const SAMPLE_ENCRYPTED_REFID = "rLqy7U1NbQDS3JHGr4lCfw==";

export function getExtendedDiagnostics() {
  let md4Test: string = "ok";
  try {
    crypto.createHash("md4");
  } catch (e) {
    md4Test = (e as NodeJS.ErrnoException).code ?? "error";
  }

  return {
    node: process.version,
    openssl: process.versions.openssl,
    execArgv: process.execArgv,
    nodeOptions: process.env.NODE_OPTIONS ?? null,
    opensslModules: process.env.OPENSSL_MODULES ?? null,
    legacySoExists: fs.existsSync("/var/lang/lib/ossl-modules/legacy.so"),
    hasDesEcb: crypto.getCiphers().includes("des-ecb"),
    md4Test,
  };
}

function decryptDesEcbNative(ciphertextB64: string): string {
  const decipher = crypto.createDecipheriv("des-ecb", ENCRYPTION_KEY, null);
  decipher.setAutoPadding(true);
  const decrypted = Buffer.concat([
    decipher.update(ciphertextB64, "base64"),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/** Pure-JS DES-ECB — works without OpenSSL legacy provider (scandic workaround). */
function decryptDesEcbForge(ciphertextB64: string): string {
  const key = forge.util.createBuffer(ENCRYPTION_KEY.toString("binary"));
  const input = forge.util.createBuffer(
    forge.util.decode64(ciphertextB64),
  );
  const cipher = forge.cipher.createDecipher("DES-ECB", key);
  cipher.start();
  cipher.update(input);
  cipher.finish();
  return cipher.output.toString();
}

function decryptDesEcb(ciphertextB64: string, useForge = false): string {
  if (useForge) return decryptDesEcbForge(ciphertextB64);
  return decryptDesEcbNative(ciphertextB64);
}

/**
 * Mirrors scandic-web: decrypt refId, log [encryption] on failure,
 * then throw Invalid refId format when plaintext is missing or invalid.
 */
export function parseRefId(
  encryptedRefId: string,
  options?: {
    useForgeFallback?: boolean;
    disableAutoFallback?: boolean;
  },
): string {
  let plaintext: string | null = null;
  const useForge =
    options?.useForgeFallback ||
    process.env.DES_USE_FORGE_FALLBACK === "true";

  try {
    plaintext = decryptDesEcb(encryptedRefId, useForge);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    console.error("[encryption] decryption error", err);

    // auto-fallback: env vars set but legacy provider still dead (scandic case)
    if (
      !useForge &&
      !options?.disableAutoFallback &&
      err.code === "ERR_OSSL_EVP_UNSUPPORTED"
    ) {
      try {
        plaintext = decryptDesEcbForge(encryptedRefId);
        console.warn("[encryption] used node-forge fallback after native DES failed");
      } catch {
        plaintext = null;
      }
    } else {
      plaintext = null;
    }
  }

  if (!plaintext || !REFID_PATTERN.test(plaintext)) {
    throw new Error("Invalid refId format");
  }

  return plaintext;
}

export function encryptRefId(refId: string): string {
  const cipher = crypto.createCipheriv("des-ecb", ENCRYPTION_KEY, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([
    cipher.update(refId, "utf8"),
    cipher.final(),
  ]).toString("base64");
}
