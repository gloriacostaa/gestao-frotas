/**
 * Testes de integração contra o Supabase real (mesmas funções usadas pela API).
 * Usam placas com prefixo TST e limpam tudo antes e depois.
 * Precisam de SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getSupabase } from "@/lib/supabase";
import {
  criarVeiculo, editarVeiculo, listarVeiculos, obterVeiculo, registrarDevolucao, registrarSaida, resumo,
} from "@/lib/frota";
import type { Veiculo } from "@/lib/tipos";

const temCredenciais = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

async function limpar() {
  const db = getSupabase();
  const { data } = await db.from("veiculos").select("id").like("placa", "TST%");
  const ids = (data ?? []).map((v) => v.id);
  if (ids.length) {
    await db.from("utilizacoes").delete().in("veiculo_id", ids);
    await db.from("veiculos").delete().in("id", ids);
  }
}

let seq = 0;
const placaTeste = () => `TST${Math.floor(Math.random() * 10)}A${String(++seq).padStart(2, "0")}`;
const novoVeiculo = (km = 1000) => criarVeiculo({ placa: placaTeste(), marca: "Fiat", modelo: "Teste Integração", km_atual: km, combustivel: "flex" });
const agora = () => new Date().toISOString();

describe.skipIf(!temCredenciais)("regras da frota (Supabase)", () => {
  beforeAll(limpar);
  afterAll(limpar);

  it("retirada muda o status de disponível para em uso e atualiza a km", async () => {
    const v = await novoVeiculo(1000);
    expect(v.status).toBe("disponivel");

    await registrarSaida({ veiculo_id: v.id, colaborador: "Fulano", data_saida: agora(), km_saida: 1010 });

    const depois = await obterVeiculo(v.id);
    expect(depois.status).toBe("em_uso");
    expect(depois.km_atual).toBe(1010);
  });

  it("devolução volta para disponível, atualiza a km e calcula a km percorrida", async () => {
    const v = await novoVeiculo(5000);
    const u = await registrarSaida({ veiculo_id: v.id, colaborador: "Ciclano", data_saida: agora(), km_saida: 5000 });

    const fechada = await registrarDevolucao(u.id, { km_retorno: 5240, data_retorno: agora() });

    expect(fechada.km_percorrido).toBe(240);
    const depois = await obterVeiculo(v.id);
    expect(depois.status).toBe("disponivel");
    expect(depois.km_atual).toBe(5240);
  });

  it("não permite retirar um veículo que já está em uso", async () => {
    const v = await novoVeiculo();
    await registrarSaida({ veiculo_id: v.id, colaborador: "A", data_saida: agora(), km_saida: 1000 });
    await expect(
      registrarSaida({ veiculo_id: v.id, colaborador: "B", data_saida: agora(), km_saida: 1000 }),
    ).rejects.toThrow(/já está em utilização/);
  });

  it("não permite km de saída menor que a km atual", async () => {
    const v = await novoVeiculo(2000);
    await expect(
      registrarSaida({ veiculo_id: v.id, colaborador: "A", data_saida: agora(), km_saida: 1999 }),
    ).rejects.toThrow(/menor que a km atual/);
    expect((await obterVeiculo(v.id)).status).toBe("disponivel");
  });

  it("não permite km de retorno menor que a km de saída", async () => {
    const v = await novoVeiculo(3000);
    const u = await registrarSaida({ veiculo_id: v.id, colaborador: "A", data_saida: agora(), km_saida: 3000 });
    await expect(registrarDevolucao(u.id, { km_retorno: 2999, data_retorno: agora() })).rejects.toThrow(
      /menor que a km de saída/,
    );
    const depois = await obterVeiculo(v.id);
    expect(depois.status).toBe("em_uso");
    expect(depois.km_atual).toBe(3000);
  });

  it("não permite devolver duas vezes", async () => {
    const v = await novoVeiculo();
    const u = await registrarSaida({ veiculo_id: v.id, colaborador: "A", data_saida: agora(), km_saida: 1000 });
    await registrarDevolucao(u.id, { km_retorno: 1100, data_retorno: agora() });
    await expect(registrarDevolucao(u.id, { km_retorno: 1200, data_retorno: agora() })).rejects.toThrow(/já foi encerrada/);
  });

  it("não permite placa duplicada, mesmo digitada de outro jeito", async () => {
    const v: Veiculo = await novoVeiculo();
    const comHifen = `${v.placa.slice(0, 3)}-${v.placa.slice(3)}`.toLowerCase();
    await expect(criarVeiculo({ placa: comHifen, marca: "Ford", modelo: "Y", km_atual: 0, combustivel: "flex" })).rejects.toThrow(
      /Já existe um veículo/,
    );
  });

  it("não permite reduzir a km na edição", async () => {
    const v = await novoVeiculo(800);
    await expect(editarVeiculo(v.id, { km_atual: 700 })).rejects.toThrow(/não pode ser reduzida/);
    expect((await editarVeiculo(v.id, { km_atual: 900 })).km_atual).toBe(900);
  });

  it("o banco padroniza o nome do colaborador mesmo sem passar pela API", async () => {
    const v = await novoVeiculo(10);
    const { data, error } = await getSupabase().rpc("registrar_saida", {
      p_veiculo_id: v.id, p_colaborador: "  ana   beatriz DA souza ", p_data_saida: agora(), p_km_saida: 10,
    });
    expect(error).toBeNull();
    expect(data.colaborador).toBe("Ana Beatriz da Souza");
  });

  it("cadastra o tipo de combustível e filtra por ele", async () => {
    const v = await criarVeiculo({ placa: placaTeste(), marca: "Volvo", modelo: "FH", km_atual: 0, combustivel: "diesel" });
    expect(v.combustivel).toBe("diesel");
    const diesel = await listarVeiculos({ combustivel: "diesel" });
    expect(diesel.some((x) => x.id === v.id)).toBe(true);
    expect(diesel.every((x) => x.combustivel === "diesel")).toBe(true);
    const flex = await listarVeiculos({ combustivel: "flex" });
    expect(flex.some((x) => x.id === v.id)).toBe(false);
    await expect(criarVeiculo({ placa: placaTeste(), marca: "Fiat", modelo: "Uno", km_atual: 0, combustivel: "agua" })).rejects.toThrow();
  });

  it("dashboard reflete retirada e devolução", async () => {
    const antes = await resumo();
    const v = await novoVeiculo(100);
    const u = await registrarSaida({ veiculo_id: v.id, colaborador: "A", data_saida: agora(), km_saida: 100 });
    const durante = await resumo();
    expect(durante.total).toBe(antes.total + 1);
    expect(durante.em_uso).toBe(antes.em_uso + 1);
    expect(durante.disponiveis).toBe(antes.disponiveis);

    await registrarDevolucao(u.id, { km_retorno: 175, data_retorno: agora() });
    const depois = await resumo();
    expect(depois.em_uso).toBe(antes.em_uso);
    expect(depois.disponiveis).toBe(antes.disponiveis + 1);
    expect(depois.km_total).toBe(antes.km_total + 75);
  });
});
