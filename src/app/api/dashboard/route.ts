import { NextResponse } from "next/server";
import { resumo } from "@/lib/frota";
import { respostaErro } from "@/lib/erros";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await resumo());
  } catch (e) {
    return respostaErro(e);
  }
}
