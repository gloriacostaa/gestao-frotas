"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatDataHora, formatKm, formatPlaca } from "@/lib/format";
import type { Resumo, Utilizacao } from "@/lib/tipos";
import { Card, Carregando, Titulo, Vazio } from "@/components/ui";

const INDICADORES: { chave: keyof Resumo; rotulo: string; cor: string; km?: boolean }[] = [
  { chave: "total", rotulo: "Total de veículos", cor: "text-slate-900" },
  { chave: "disponiveis", rotulo: "Disponíveis", cor: "text-emerald-600" },
  { chave: "em_uso", rotulo: "Em utilização", cor: "text-amber-600" },
  { chave: "km_total", rotulo: "Km percorridos (utilizações)", cor: "text-blue-700", km: true },
];

export default function Dashboard() {
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [emUso, setEmUso] = useState<Utilizacao[] | null>(null);

  useEffect(() => {
    Promise.all([api<Resumo>("/api/dashboard"), api<Utilizacao[]>("/api/utilizacoes?situacao=aberta")])
      .then(([r, u]) => {
        setResumo(r);
        setEmUso(u);
      })
      .catch((e) => toast.error(e.message));
  }, []);

  return (
    <>
      <Titulo titulo="Dashboard" descricao="Visão geral da frota agora." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {INDICADORES.map((i) => (
          <Card key={i.chave} className="p-5">
            <p className="text-sm text-slate-500">{i.rotulo}</p>
            <p className={`mt-2 text-3xl font-bold ${i.cor}`} data-testid={`indicador-${i.chave}`}>
              {resumo ? (i.km ? formatKm(resumo[i.chave]) : resumo[i.chave]) : "…"}
            </p>
          </Card>
        ))}
      </div>

      <Card className="mt-8">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Em uso agora</h2>
          <Link href="/utilizacoes" className="text-sm font-medium text-blue-600 hover:underline">
            Registrar retirada ou devolução →
          </Link>
        </div>
        {!emUso ? (
          <Carregando />
        ) : emUso.length === 0 ? (
          <Vazio titulo="Nenhum veículo em uso no momento." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {emUso.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span>
                  <strong className="font-mono">{u.veiculo && formatPlaca(u.veiculo.placa)}</strong>{" "}
                  <span className="text-slate-500">{u.veiculo?.marca} {u.veiculo?.modelo}</span>
                </span>
                <span className="text-slate-600">
                  {u.colaborador} · desde {formatDataHora(u.data_saida)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
