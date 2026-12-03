export type StatusVeiculo = "disponivel" | "em_uso";

export interface Veiculo {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  km_atual: number;
  status: StatusVeiculo;
  combustivel: import("./combustivel").Combustivel;
  created_at: string;
  updated_at: string;
}

export interface Utilizacao {
  id: string;
  veiculo_id: string;
  colaborador: string;
  data_saida: string;
  km_saida: number;
  data_retorno: string | null;
  km_retorno: number | null;
  km_percorrido: number | null;
  veiculo?: Pick<Veiculo, "id" | "placa" | "marca" | "modelo">;
}

export interface Resumo {
  total: number;
  disponiveis: number;
  em_uso: number;
  km_total: number;
}
