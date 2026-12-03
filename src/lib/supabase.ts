import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase usado SOMENTE no servidor (rotas de API).
 * As credenciais vêm de variáveis de ambiente — nunca do código —
 * e, por não terem o prefixo NEXT_PUBLIC_, não chegam ao navegador.
 */
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configuradas.");
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}
