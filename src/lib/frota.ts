/**
 * Camada de serviço: única porta de entrada para os dados da frota.
 * Usada pelas rotas de API e pelos testes de integração.
 * As regras críticas são garantidas pelo banco (ver supabase/migrations).
 */
import { getSupabase } from "./supabase";
import { ErroApp, traduzirErroBanco } from "./erros";
import { devolucaoSchema, saidaSchema, veiculoEdicaoSchema, veiculoSchema } from "./schemas";
import type { Resumo, Utilizacao, Veiculo } from "./tipos";
import { COMBUSTIVEIS } from "./combustivel";

const db = () => getSupabase();

function checar<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw traduzirErroBanco(res.error as { code?: string; message?: string });
  return res.data as T;
}

// ---------- Veículos ----------

export async function listarVeiculos(
  filtro: { busca?: string; status?: string; combustivel?: string } = {},
): Promise<Veiculo[]> {
  let q = db().from("veiculos").select("*").order("placa");
  if (filtro.combustivel && filtro.combustivel in COMBUSTIVEIS) q = q.eq("combustivel", filtro.combustivel);
  if (filtro.status === "disponivel" || filtro.status === "em_uso") q = q.eq("status", filtro.status);
  if (filtro.busca?.trim()) {
    const b = filtro.busca.trim().replace(/[,()%]/g, "");
    const placa = b.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    q = q.or(`placa.ilike.%${placa || b}%,marca.ilike.%${b}%,modelo.ilike.%${b}%`);
  }
  return checar(await q);
}

export async function obterVeiculo(id: string): Promise<Veiculo> {
  const v = checar(await db().from("veiculos").select("*").eq("id", id).maybeSingle());
  if (!v) throw new ErroApp("Veículo não encontrado.", 404);
  return v as Veiculo;
}

export async function criarVeiculo(entrada: unknown): Promise<Veiculo> {
  const dados = veiculoSchema.parse(entrada);
  return checar(await db().from("veiculos").insert(dados).select().single());
}

export async function editarVeiculo(id: string, entrada: unknown): Promise<Veiculo> {
  const dados = veiculoEdicaoSchema.parse(entrada);
  // Status nunca é editado manualmente: só muda via retirada/devolução
  const v = checar(await db().from("veiculos").update(dados).eq("id", id).select().maybeSingle());
  if (!v) throw new ErroApp("Veículo não encontrado.", 404);
  return v as Veiculo;
}

// ---------- Utilizações ----------

export async function listarUtilizacoes(
  filtro: { veiculo?: string; colaborador?: string; de?: string; ate?: string; situacao?: string } = {},
): Promise<Utilizacao[]> {
  let q = db()
    .from("utilizacoes")
    .select("*, veiculo:veiculos(id, placa, marca, modelo)")
    .order("data_saida", { ascending: false });
  if (filtro.veiculo) q = q.eq("veiculo_id", filtro.veiculo);
  if (filtro.colaborador?.trim()) q = q.ilike("colaborador", `%${filtro.colaborador.trim()}%`);
  if (filtro.de) q = q.gte("data_saida", filtro.de);
  if (filtro.ate) q = q.lte("data_saida", filtro.ate);
  if (filtro.situacao === "aberta") q = q.is("data_retorno", null);
  if (filtro.situacao === "encerrada") q = q.not("data_retorno", "is", null);
  return checar(await q);
}

export async function registrarSaida(entrada: unknown): Promise<Utilizacao> {
  const d = saidaSchema.parse(entrada);
  return checar(
    await db().rpc("registrar_saida", {
      p_veiculo_id: d.veiculo_id,
      p_colaborador: d.colaborador,
      p_data_saida: d.data_saida.toISOString(),
      p_km_saida: d.km_saida,
    }),
  );
}

export async function registrarDevolucao(utilizacaoId: string, entrada: unknown): Promise<Utilizacao> {
  const d = devolucaoSchema.parse(entrada);
  return checar(
    await db().rpc("registrar_devolucao", {
      p_utilizacao_id: utilizacaoId,
      p_km_retorno: d.km_retorno,
      p_data_retorno: d.data_retorno.toISOString(),
    }),
  );
}

// ---------- Dashboard ----------

export async function resumo(): Promise<Resumo> {
  const linhas = checar(await db().rpc("dashboard_resumo")) as Record<string, number | string>[];
  const r = linhas[0];
  return {
    total: Number(r.total),
    disponiveis: Number(r.disponiveis),
    em_uso: Number(r.em_uso),
    km_total: Number(r.km_total),
  };
}
