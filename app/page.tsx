"use client";

import { useEffect, useState } from "react";

type CryptoResult = {
  ok: boolean;
  encrypted?: string;
  error?: { code?: string; message?: string };
  diagnostics?: {
    nodeVersion?: string;
    opensslVersion?: string;
    hasDesEcb?: boolean;
    nodeOptions?: string | null;
    opensslModules?: string | null;
  };
};

export default function Home() {
  const [result, setResult] = useState<CryptoResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/crypto-test")
      .then((res) => res.json())
      .then((data: CryptoResult) => {
        setResult(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const broken = result && !result.ok;

  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem", maxWidth: 720 }}>
      <h1>OpenSSL DES-ECB repro</h1>
      <p>
        This page automatically calls <code>/api/crypto-test</code> on load.
        No extra clicks needed — the result appears below.
      </p>

      {loading && <p>Testing DES-ECB in the Netlify Functions runtime…</p>}

      {!loading && result && (
        <section
          style={{
            marginTop: "1.5rem",
            padding: "1rem",
            borderRadius: 8,
            background: broken ? "#3b1212" : "#123b1a",
            color: broken ? "#fecaca" : "#bbf7d0",
          }}
        >
          <h2 style={{ marginTop: 0 }}>
            {broken ? "Broken — DES-ECB unavailable" : "Fixed — DES-ECB works"}
          </h2>
          {broken && result.error && (
            <p>
              <strong>{result.error.code}</strong>
              <br />
              {result.error.message}
            </p>
          )}
          {!broken && result.encrypted && (
            <p>
              Encrypted sample: <code>{result.encrypted}</code>
            </p>
          )}
          {result.diagnostics && (
            <ul style={{ marginBottom: 0 }}>
              <li>Node: {result.diagnostics.nodeVersion}</li>
              <li>OpenSSL: {result.diagnostics.opensslVersion}</li>
              <li>des-ecb available: {String(result.diagnostics.hasDesEcb)}</li>
              <li>NODE_OPTIONS: {result.diagnostics.nodeOptions ?? "(not set)"}</li>
              <li>
                OPENSSL_MODULES: {result.diagnostics.opensslModules ?? "(not set)"}
              </li>
            </ul>
          )}
        </section>
      )}

      <p style={{ marginTop: "1.5rem", color: "#666" }}>
        <a href="/api/crypto-test" target="_blank" rel="noreferrer">/api/crypto-test</a>
        {" · "}
        <a href="/api/refid?nativeOnly=1" target="_blank" rel="noreferrer">/api/refid?nativeOnly=1</a> (scandic error pattern)
        {" · "}
        <a href="/api/refid?forge=1" target="_blank" rel="noreferrer">/api/refid?forge=1</a> (app workaround)
        {" · "}
        <a href="/refid-test">/refid-test</a> (SSR)
      </p>
    </main>
  );
}
