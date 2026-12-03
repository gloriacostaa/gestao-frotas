const km = new Intl.NumberFormat("pt-BR");
const dataHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export const formatKm = (valor: number | null | undefined) =>
  valor == null ? "—" : `${km.format(valor)} km`;

export const formatDataHora = (iso: string | null | undefined) =>
  iso ? dataHora.format(new Date(iso)) : "—";

/** Valor para <input type="datetime-local"> no horário local do navegador. */
export function agoraLocal(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Formata a placa para exibição: ABC1D23 → ABC-1D23 */
export const formatPlaca = (placa: string) => `${placa.slice(0, 3)}-${placa.slice(3)}`;
