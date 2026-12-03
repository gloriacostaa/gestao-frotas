import { describe, expect, it } from "vitest";
import { normalizarPlaca, placaValida } from "@/lib/placa";
import { veiculoSchema } from "@/lib/schemas";

describe("placa", () => {
  it("normaliza maiúsculas, hífen e espaços", () => {
    expect(normalizarPlaca(" abc-1d23 ")).toBe("ABC1D23");
  });
  it("aceita padrão antigo e Mercosul", () => {
    expect(placaValida("ABC-1234")).toBe(true);
    expect(placaValida("abc1d23")).toBe(true);
  });
  it("recusa formatos inválidos", () => {
    expect(placaValida("AB12345")).toBe(false);
    expect(placaValida("ABCD123")).toBe(false);
    expect(placaValida("")).toBe(false);
  });
});

describe("validação de veículo", () => {
  it("recusa km negativa e campos vazios", () => {
    expect(veiculoSchema.safeParse({ placa: "ABC1234", marca: "Fiat", modelo: "Uno", km_atual: -1 }).success).toBe(false);
    expect(veiculoSchema.safeParse({ placa: "ABC1234", marca: " ", modelo: "Uno", km_atual: 0 }).success).toBe(false);
  });
  it("entrega a placa normalizada", () => {
    const r = veiculoSchema.parse({ placa: "abc-1d23", marca: "fiat", modelo: "Uno", km_atual: "100", combustivel: "flex" });
    expect(r).toEqual({ placa: "ABC1D23", marca: "Fiat", modelo: "Uno", km_atual: 100, combustivel: "flex" });
  });
});
