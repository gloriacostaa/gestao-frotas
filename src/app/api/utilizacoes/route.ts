import { NextResponse, type NextRequest } from "next/server";
import { listarUtilizacoes, registrarSaida } from "@/lib/frota";
import { respostaErro } from "@/lib/erros";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const p = req.nextUrl.searchParams;
    const get = (k: string) => p.get(k) || undefined;
    return NextResponse.json(
      await listarUtilizacoes({
        veiculo: get("veiculo"),
        colaborador: get("colaborador"),
        de: get("de"),
        ate: get("ate"),
        situacao: get("situacao"),
      }),
    );
  } catch (e) {
    return respostaErro(e);
  }
}

/** Registra a retirada (saída) de um veículo. */
export async function POST(req: NextRequest) {
  try {
    return NextResponse.json(await registrarSaida(await req.json()), { status: 201 });
  } catch (e) {
    return respostaErro(e);
  }
}
