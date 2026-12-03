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

/** Filtra uma lista: primeiro os itens que começam com o texto, depois os que contêm. */
function filtrar(lista: readonly string[], texto: string): string[] {
  const t = semAcento(texto);
  if (!t) return [...lista];
  const comeca = lista.filter((m) => semAcento(m).startsWith(t));
  const contem = lista.filter((m) => !semAcento(m).startsWith(t) && semAcento(m).includes(t));
  return [...comeca, ...contem];
}

export const sugerirMarcas = (texto: string) => filtrar(MARCAS, texto);

/** Modelos mais comuns em frotas, por marca. Servem de sugestão; outros modelos são aceitos. */
export const MODELOS: Partial<Record<(typeof MARCAS)[number], string[]>> = {
  BMW: ["320i", "X1", "X3"],
  BYD: ["Dolphin", "Dolphin Mini", "Song Plus", "Seal"],
  "Caoa Chery": ["Tiggo 5x", "Tiggo 7", "Tiggo 8"],
  Chevrolet: ["Onix", "Onix Plus", "Tracker", "S10", "Spin", "Montana", "Equinox"],
  "Citroën": ["C3", "C3 Aircross", "C4 Cactus", "Jumpy"],
  DAF: ["XF", "CF"],
  Fiat: ["Strada", "Toro", "Mobi", "Argo", "Cronos", "Pulse", "Fastback", "Fiorino", "Ducato", "Uno"],
  Ford: ["Ranger", "Maverick", "Territory", "Transit", "Ka"],
  GWM: ["Haval H6", "Ora 03"],
  Honda: ["City", "Civic", "HR-V", "CG 160", "Biz", "NXR 160 Bros"],
  Hyundai: ["HB20", "HB20S", "Creta", "Tucson", "HR"],
  Iveco: ["Daily", "Tector", "S-Way"],
  JAC: ["T40", "E-JS1", "iEV1200T"],
  Jeep: ["Renegade", "Compass", "Commander"],
  Kia: ["Sportage", "Bongo", "Stonic"],
  "Land Rover": ["Defender", "Discovery"],
  "Mercedes-Benz": ["Sprinter", "Accelo", "Atego", "Actros", "Classe C"],
  Mitsubishi: ["L200 Triton", "Pajero Sport", "Eclipse Cross"],
  Nissan: ["Kicks", "Versa", "Frontier", "Sentra"],
  Peugeot: ["208", "2008", "Partner", "Expert", "Boxer"],
  RAM: ["Rampage", "1500", "2500"],
  Renault: ["Kwid", "Sandero", "Logan", "Duster", "Oroch", "Kangoo", "Master"],
  Scania: ["R 450", "P 320", "G 410"],
  Toyota: ["Hilux", "Corolla", "Corolla Cross", "Yaris", "SW4"],
  Volkswagen: ["Gol", "Polo", "Virtus", "T-Cross", "Nivus", "Saveiro", "Amarok", "Delivery", "Constellation"],
  Volvo: ["FH", "VM", "XC40", "XC60"],
  Yamaha: ["Factor 150", "Fazer 250", "XTZ 150 Crosser"],
};

export function sugerirModelos(marca: string, texto: string): string[] {
  const oficial = marcaOficial(marca);
  const lista = oficial ? MODELOS[oficial as (typeof MARCAS)[number]] ?? [] : [];
  // Não sugere de novo o que já foi digitado por completo
  return filtrar(lista, texto).filter((m) => semAcento(m) !== semAcento(texto));
}
