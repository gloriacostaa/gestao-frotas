/**
 * Marcas aceitas no cadastro. Lista fechada para evitar variações
 * ("Volks", "volkswagem", "VW") que bagunçariam buscas e relatórios.
 */
export const MARCAS = [
  "BMW", "BYD", "Caoa Chery", "Chevrolet", "Citroën", "DAF", "Fiat", "Ford",
  "GWM", "Honda", "Hyundai", "Iveco", "JAC", "Jeep", "Kia", "Land Rover",
  "Mercedes-Benz", "Mitsubishi", "Nissan", "Peugeot", "RAM", "Renault",
  "Scania", "Toyota", "Volkswagen", "Volvo", "Yamaha",
] as const;

/** Remove acentos, espaços extras e caixa para comparar textos. */
export const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[\s-]+/g, " ").trim();

/** Devolve a grafia oficial da marca ("fiat" → "Fiat") ou null se não estiver na lista. */
export function marcaOficial(texto: string): string | null {
  const alvo = semAcento(texto);
  return MARCAS.find((m) => semAcento(m) === alvo) ?? null;
}

/** Sugestões para o que foi digitado: primeiro as que começam com o texto, depois as que contêm. */
export function sugerirMarcas(texto: string): string[] {
  const t = semAcento(texto);
  if (!t) return [...MARCAS];
  const comeca = MARCAS.filter((m) => semAcento(m).startsWith(t));
  const contem = MARCAS.filter((m) => !semAcento(m).startsWith(t) && semAcento(m).includes(t));
  return [...comeca, ...contem];
}
