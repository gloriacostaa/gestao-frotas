/**
 * Padronização do nome do colaborador.
 * Mesma regra da função SQL public.formatar_nome (migração 003).
 */
const PARTICULAS = new Set(["da", "de", "do", "das", "dos", "e"]);

const maiuscula = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);

/** Formatação final: "ana  beatriz DA souza" → "Ana Beatriz da Souza". */
export function formatarNome(nome: string): string {
  return nome
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .split(" ")
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : maiuscula(p)))
    .join(" ");
}

/**
 * Enquanto digita: só coloca em maiúscula a primeira letra de cada palavra,
 * sem mexer no resto (não atrapalha a digitação). O ajuste completo
 * (partículas "da", "de"…) acontece ao sair do campo, com formatarNome.
 */
export function capitalizarAoDigitar(texto: string): string {
  return texto.replace(/(^|\s)(\p{L})/gu, (_, espaco: string, letra: string) => espaco + letra.toUpperCase());
}
