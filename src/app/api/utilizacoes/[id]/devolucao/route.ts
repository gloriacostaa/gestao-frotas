import { NextResponse, type NextRequest } from "next/server";
import { registrarDevolucao } from "@/lib/frota";
import { respostaErro } from "@/lib/erros";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Registra a devolução com a km final. */
export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    return NextResponse.json(await registrarDevolucao((await params).id, await req.json()));
  } catch (e) {
    return respostaErro(e);
  }
}
