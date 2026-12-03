export const COMBUSTIVEIS = {
  flex: "Flex",
  gasolina: "Gasolina",
  etanol: "Etanol",
  diesel: "Diesel",
  eletrico: "Elétrico",
  hibrido: "Híbrido",
  gnv: "GNV",
} as const;

export type Combustivel = keyof typeof COMBUSTIVEIS;
export const TIPOS_COMBUSTIVEL = Object.keys(COMBUSTIVEIS) as [Combustivel, ...Combustivel[]];
