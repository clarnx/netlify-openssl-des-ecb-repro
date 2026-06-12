import { NextResponse } from "next/server";
import {
  encryptWithDesEcb,
  getCryptoDiagnostics,
} from "@/lib/des-crypto";

export const runtime = "nodejs";

export async function GET() {
  const diagnostics = getCryptoDiagnostics();

  try {
    const encrypted = encryptWithDesEcb("netlify-test", Buffer.from("12345678"));
    return NextResponse.json({
      ok: true,
      encrypted,
      diagnostics,
    });
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
        diagnostics,
      },
      { status: 500 },
    );
  }
}
