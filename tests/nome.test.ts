import { describe, expect, it } from "vitest";
import { capitalizarAoDigitar, formatarNome } from "@/lib/nome";
import { saidaSchema } from "@/lib/schemas";

describe("nome do colaborador", () => {
  it("coloca a primeira letra de cada nome em maiúscula", () => {
    expect(formatarNome("ana")).toBe("Ana");
    expect(formatarNome("  JOÃO   pedro ")).toBe("João Pedro");
  });
  it("mantém partículas em minúsculas, exceto no início", () => {
    expect(formatarNome("ana beatriz DA souza")).toBe("Ana Beatriz da Souza");
    expect(formatarNome("maria e silva dos santos")).toBe("Maria e Silva dos Santos");
  });
  it("enquanto digita, só sobe a primeira letra (com acento)", () => {
    expect(capitalizarAoDigitar("élcio sOUZA")).toBe("Élcio SOUZA");
  });
  it("a API grava o nome padronizado", () => {
    const r = saidaSchema.parse({
      veiculo_id: "00000000-0000-4000-8000-000000000000", colaborador: "ana  lima",
      data_saida: new Date().toISOString(), km_saida: 0,
    });
    expect(r.colaborador).toBe("Ana Lima");
  });
});
