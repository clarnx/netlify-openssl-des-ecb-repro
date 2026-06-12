import { encryptRefId, getExtendedDiagnostics, parseRefId } from "@/lib/encryption";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ refId?: string }>;
};

export default async function RefIdTestPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const diagnostics = getExtendedDiagnostics();

  // sample refId encrypted when legacy ciphers work (generated at build/dev with des-ecb)
  const sampleRefId = "booking-ref-42";
  let encryptedSample: string | null = null;
  try {
    encryptedSample = encryptRefId(sampleRefId);
  } catch {
    encryptedSample = null;
  }

  const refIdToTest = params.refId ?? encryptedSample;

  if (!refIdToTest) {
    return (
      <main style={{ fontFamily: "system-ui", padding: "2rem" }}>
        <h1>refId SSR test</h1>
        <p>Cannot encrypt sample refId — DES-ECB unavailable.</p>
        <pre>{JSON.stringify(diagnostics, null, 2)}</pre>
      </main>
    );
  }

  try {
    const parsed = parseRefId(refIdToTest);
    return (
      <main style={{ fontFamily: "system-ui", padding: "2rem" }}>
        <h1>refId SSR test — ok</h1>
        <p>
          Parsed refId: <code>{parsed}</code>
        </p>
        <pre>{JSON.stringify(diagnostics, null, 2)}</pre>
      </main>
    );
  } catch (error) {
    const err = error as Error;
    return (
      <main style={{ fontFamily: "system-ui", padding: "2rem" }}>
        <h1>refId SSR test — failed</h1>
        <p style={{ color: "#b91c1c" }}>
          <strong>{err.message}</strong>
        </p>
        <p>Check function logs for `[encryption] decryption error` above this.</p>
        <pre>{JSON.stringify(diagnostics, null, 2)}</pre>
      </main>
    );
  }
}
