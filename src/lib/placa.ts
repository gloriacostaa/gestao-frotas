/** Remove espaços/hífens e coloca em maiúsculas: "abc-1d23" → "ABC1D23". */
export function normalizarPlaca(placa: string): string {
  return placa.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

/** Aceita o padrão antigo (AAA9999) e o Mercosul (AAA9A99). */
export function placaValida(placa: string): boolean {
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(normalizarPlaca(placa));
}
