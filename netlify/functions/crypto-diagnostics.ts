import crypto from "node:crypto";

export default async () => {
  const diagnostics = {
    nodeVersion: process.version,
    opensslVersion: process.versions.openssl,
    hasDesEcb: crypto.getCiphers().includes("des-ecb"),
    nodeOptions: process.env.NODE_OPTIONS ?? null,
    opensslModules: process.env.OPENSSL_MODULES ?? null,
  };

  try {
    const cipher = crypto.createCipheriv("des-ecb", Buffer.alloc(8), null);
    cipher.update("test");
    cipher.final();
    return new Response(JSON.stringify({ ok: true, diagnostics }), {
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    return new Response(
      JSON.stringify({
        ok: false,
        diagnostics,
        error: { code: err.code, message: err.message },
      }),
      { status: 500, headers: { "content-type": "application/json" } },
    );
  }
};
