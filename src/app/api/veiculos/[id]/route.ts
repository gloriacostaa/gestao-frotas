import { NextResponse, type NextRequest } from "next/server";
import { editarVeiculo, obterVeiculo } from "@/lib/frota";
import { respostaErro } from "@/lib/erros";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    return NextResponse.json(await obterVeiculo((await params).id));
  } catch (e) {
    return respostaErro(e);
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    return NextResponse.json(await editarVeiculo((await params).id, await req.json()));
  } catch (e) {
    return respostaErro(e);
  }
}
