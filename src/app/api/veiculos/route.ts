import { NextResponse, type NextRequest } from "next/server";
import { criarVeiculo, listarVeiculos } from "@/lib/frota";
import { respostaErro } from "@/lib/erros";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const p = req.nextUrl.searchParams;
    return NextResponse.json(
      await listarVeiculos({
        busca: p.get("busca") ?? undefined,
        status: p.get("status") ?? undefined,
        combustivel: p.get("combustivel") ?? undefined,
      }),
    );
  } catch (e) {
    return respostaErro(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    return NextResponse.json(await criarVeiculo(await req.json()), { status: 201 });
  } catch (e) {
    return respostaErro(e);
  }
}
