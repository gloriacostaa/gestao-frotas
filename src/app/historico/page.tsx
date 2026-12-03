"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatDataHora, formatKm, formatPlaca } from "@/lib/format";
import type { Utilizacao, Veiculo } from "@/lib/tipos";
import { Card, Carregando, Titulo, Vazio } from "@/components/ui";

const filtroCss = "rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500";

export default function HistoricoPage() {
  const [lista, setLista] = useState<Utilizacao[] | null>(null);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [f, setF] = useState({ veiculo: "", colaborador: "", de: "", ate: "", situacao: "" });

  useEffect(() => {
    api<Veiculo[]>("/api/veiculos").then(setVeiculos).catch(() => {});
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (f.veiculo) p.set("veiculo", f.veiculo);
    if (f.colaborador) p.set("colaborador", f.colaborador);
    if (f.situacao) p.set("situacao", f.situacao);
    if (f.de) p.set("de", new Date(`${f.de}T00:00`).toISOString());
    if (f.ate) p.set("ate", new Date(`${f.ate}T23:59:59`).toISOString());
    const t = setTimeout(() => {
      api<Utilizacao[]>(`/api/utilizacoes?${p}`).then(setLista).catch((e) => toast.error(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [f]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });
  const kmTotal = lista?.reduce((s, u) => s + (u.km_percorrido ?? 0), 0) ?? 0;

  return (
    <>
      <Titulo titulo="Histórico" descricao="Todas as utilizações registradas, da mais recente para a mais antiga." />
      <Card>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <select value={f.veiculo} onChange={set("veiculo")} className={filtroCss} aria-label="Veículo">
            <option value="">Todos os veículos</option>
            {veiculos.map((v) => (
              <option key={v.id} value={v.id}>{formatPlaca(v.placa)} — {v.modelo}</option>
            ))}
          </select>
          <input value={f.colaborador} onChange={set("colaborador")} placeholder="Colaborador" className={filtroCss} aria-label="Colaborador" />
          <input type="date" value={f.de} onChange={set("de")} className={filtroCss} aria-label="Saída a partir de" title="Saída a partir de" />
          <input type="date" value={f.ate} onChange={set("ate")} className={filtroCss} aria-label="Saída até" title="Saída até" />
          <select value={f.situacao} onChange={set("situacao")} className={filtroCss} aria-label="Situação">
            <option value="">Todas as situações</option>
            <option value="aberta">Em andamento</option>
            <option value="encerrada">Encerradas</option>
          </select>
        </div>

        {!lista ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio titulo="Nenhuma utilização encontrada." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Veículo</th>
                  <th className="px-4 py-3">Colaborador</th>
                  <th className="px-4 py-3">Saída</th>
                  <th className="px-4 py-3">Retorno</th>
                  <th className="px-4 py-3 text-right">Percorrido</th>
                  <th className="px-4 py-3">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lista.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="font-mono font-semibold">{u.veiculo && formatPlaca(u.veiculo.placa)}</span>
                      <span className="block text-xs text-slate-500">{u.veiculo?.marca} {u.veiculo?.modelo}</span>
                    </td>
                    <td className="px-4 py-3">{u.colaborador}</td>
                    <td className="px-4 py-3">
                      {formatDataHora(u.data_saida)}
                      <span className="block text-xs text-slate-500">{formatKm(u.km_saida)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {formatDataHora(u.data_retorno)}
                      <span className="block text-xs text-slate-500">{u.km_retorno != null && formatKm(u.km_retorno)}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatKm(u.km_percorrido)}</td>
                    <td className="px-4 py-3">
                      {u.data_retorno ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">Encerrada</span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Em andamento</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 text-sm">
                <tr>
                  <td className="px-4 py-3 text-slate-500" colSpan={4}>{lista.length} utilização(ões)</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">{formatKm(kmTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
