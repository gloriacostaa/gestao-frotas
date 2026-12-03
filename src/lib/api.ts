/** Cliente HTTP do front-end: chama a API e lança o erro já traduzido. */
export class ErroApi extends Error {
  constructor(message: string, public campo?: string) {
    super(message);
  }
}

export async function api<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) throw new ErroApi(dados.erro ?? "Erro inesperado.", dados.campo);
  return dados as T;
}
