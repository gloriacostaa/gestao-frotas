import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { formatDataHora, formatKm } from "./format";

/** Erro de negócio já traduzido para o usuário. */
export class ErroApp extends Error {
  constructor(
    message: string,
    public status = 400,
    public campo?: string,
  ) {
    super(message);
  }
}

type ErroBanco = { code?: string; message?: string; details?: string };

/** Traduz erros do Postgres/funções (códigos FROTA_*) em mensagens amigáveis. */
export function traduzirErroBanco(erro: ErroBanco): ErroApp {
  const msg = erro.message ?? "";
  const [codigo, valor] = msg.split(":");

  if (erro.code === "23505" && msg.includes("veiculos_placa_unica")) {
    return new ErroApp("Já existe um veículo cadastrado com esta placa.", 409, "placa");
  }
  if (erro.code === "23505" && msg.includes("utilizacoes_uma_aberta")) {
    return new ErroApp("Este veículo já está em utilização.", 409, "veiculo_id");
  }

  switch (codigo) {
    case "FROTA_VEICULO_NAO_ENCONTRADO":
      return new ErroApp("Veículo não encontrado.", 404, "veiculo_id");
    case "FROTA_UTILIZACAO_NAO_ENCONTRADA":
      return new ErroApp("Utilização não encontrada.", 404);
    case "FROTA_VEICULO_EM_USO":
      return new ErroApp("Este veículo já está em utilização. Registre a devolução antes de uma nova retirada.", 409, "veiculo_id");
    case "FROTA_KM_SAIDA_MENOR_QUE_ATUAL":
      return new ErroApp(`A km de saída não pode ser menor que a km atual do veículo (${formatKm(Number(valor))}).`, 400, "km_saida");
    case "FROTA_KM_RETORNO_MENOR_QUE_SAIDA":
      return new ErroApp(`A km de retorno não pode ser menor que a km de saída (${formatKm(Number(valor))}).`, 400, "km_retorno");
    case "FROTA_JA_DEVOLVIDO":
      return new ErroApp("Esta utilização já foi encerrada.", 409);
    case "FROTA_DATA_FUTURA":
      return new ErroApp("A data não pode estar no futuro.", 400);
    case "FROTA_DATA_RETORNO_ANTES_SAIDA":
      return new ErroApp("A data de retorno não pode ser anterior à data de saída.", 400, "data_retorno");
    case "FROTA_DATA_ANTES_ULTIMA_DEVOLUCAO":
      return new ErroApp(`A data de saída não pode ser anterior à última devolução deste veículo (${formatDataHora(msg.slice(codigo.length + 1))}).`, 400, "data_saida");
    case "FROTA_KM_NAO_PODE_DIMINUIR":
      return new ErroApp(`A quilometragem não pode ser reduzida (atual: ${formatKm(Number(valor))}).`, 400, "km_atual");
    case "FROTA_KM_VEICULO_EM_USO":
      return new ErroApp("Não é possível alterar a km de um veículo em utilização.", 409, "km_atual");
  }
  if (erro.code === "23514" && msg.includes("placa_formato")) {
    return new ErroApp("Placa inválida. Use o formato ABC1234 ou ABC1D23.", 400, "placa");
  }
  console.error("Erro inesperado do banco:", erro);
  return new ErroApp("Não foi possível concluir a operação. Tente novamente.", 500);
}

/** Converte qualquer erro em resposta JSON { erro, campo }. */
export function respostaErro(e: unknown) {
  if (e instanceof ZodError) {
    const p = e.issues[0];
    return NextResponse.json({ erro: p.message, campo: p.path.join(".") }, { status: 400 });
  }
  if (e instanceof ErroApp) {
    return NextResponse.json({ erro: e.message, campo: e.campo }, { status: e.status });
  }
  console.error(e);
  return NextResponse.json({ erro: "Erro interno. Tente novamente." }, { status: 500 });
}
