import { describe, expect, it } from "vitest";
import { marcaOficial, sugerirMarcas, sugerirModelos } from "@/lib/marcas";
import { veiculoSchema } from "@/lib/schemas";

describe("marcas", () => {
  it("sugere marcas enquanto digita, começando pelas que iniciam com o texto", () => {
    expect(sugerirMarcas("vo")).toEqual(["Volkswagen", "Volvo"]);
    expect(sugerirMarcas("ci")[0]).toBe("Citroën");
  });
  it("ignora acentos, maiúsculas e hífens", () => {
    expect(marcaOficial("citroen")).toBe("Citroën");
    expect(marcaOficial("MERCEDES BENZ")).toBe("Mercedes-Benz");
  });
  it("recusa marca fora da lista (ex.: erro de digitação)", () => {
    expect(marcaOficial("Volkswagem")).toBeNull();
    const r = veiculoSchema.safeParse({ placa: "ABC1234", marca: "Volkswagem", modelo: "Gol", km_atual: 0, combustivel: "flex" });
    expect(r.success).toBe(false);
  });
  it("grava a marca com a grafia oficial", () => {
    const r = veiculoSchema.parse({ placa: "ABC1234", marca: "fiat", modelo: "Uno", km_atual: 0, combustivel: "flex" });
    expect(r.marca).toBe("Fiat");
  });
});

describe("modelos", () => {
  it("sugere modelos da marca escolhida", () => {
    expect(sugerirModelos("Fiat", "st")).toEqual(["Strada", "Fastback"]); // começa com "st" primeiro
    expect(sugerirModelos("fiat", "")).toContain("Toro");
  });
  it("sem marca válida não sugere modelos", () => {
    expect(sugerirModelos("", "st")).toEqual([]);
    expect(sugerirModelos("Volkswagem", "go")).toEqual([]);
  });
});
