import { NextResponse } from "next/server";
import {
  encryptRefId,
  getExtendedDiagnostics,
  parseRefId,
  SAMPLE_ENCRYPTED_REFID,
} from "@/lib/encryption";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const diagnostics = getExtendedDiagnostics();
  const { searchParams } = new URL(request.url);
  const refIdParam = searchParams.get("refId");
  const nativeOnly = searchParams.get("nativeOnly") === "1";
  const forceForge = searchParams.get("forge") === "1";

  let encrypted = refIdParam ?? SAMPLE_ENCRYPTED_REFID;
  if (!refIdParam) {
    try {
      encrypted = encryptRefId("booking-ref-42");
    } catch {
      encrypted = SAMPLE_ENCRYPTED_REFID;
    }
  }

  try {
    const parsed = parseRefId(encrypted, {
      useForgeFallback: forceForge,
      disableAutoFallback: nativeOnly,
    });
    return NextResponse.json({
      ok: true,
      encrypted,
      parsed,
      mode: forceForge ? "forge" : nativeOnly ? "native-only" : "native+auto-fallback",
      diagnostics,
    });
  } catch (error) {
    const err = error as Error;
    return NextResponse.json(
      {
        ok: false,
        encrypted,
        refIdError: err.message,
        mode: nativeOnly ? "native-only" : "native+auto-fallback",
        diagnostics,
        note: "Matches scandic logs: [encryption] decryption error then Invalid refId format. Try ?forge=1 or set DES_USE_FORGE_FALLBACK=true",
      },
      { status: 500 },
    );
  }
}
