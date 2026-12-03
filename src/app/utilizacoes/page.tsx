"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatDataHora, formatKm, formatPlaca } from "@/lib/format";
import type { Utilizacao, Veiculo } from "@/lib/tipos";
import { FormRetirada } from "@/components/FormRetirada";
import { ModalDevolucao } from "@/components/ModalDevolucao";
import { Botao, Card, Carregando, Titulo, Vazio } from "@/components/ui";

export default function UtilizacoesPage() {
  const [disponiveis, setDisponiveis] = useState<Veiculo[] | null>(null);
  const [abertas, setAbertas] = useState<Utilizacao[] | null>(null);
  const [alvo, setAlvo] = useState<Utilizacao | null>(null);

  const carregar = useCallback(() => {
    api<Veiculo[]>("/api/veiculos?status=disponivel").then(setDisponiveis).catch((e) => toast.error(e.message));
    api<Utilizacao[]>("/api/utilizacoes?situacao=aberta").then(setAbertas).catch((e) => toast.error(e.message));
  }, []);

  useEffect(carregar, [carregar]);

  return (
    <>
      <Titulo titulo="Utilizações" descricao="Registre a retirada e a devolução dos veículos." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Registrar retirada</h2>
          {!disponiveis ? (
            <Carregando />
          ) : disponiveis.length === 0 ? (
            <Vazio titulo="Nenhum veículo disponível.">Todos estão em uso ou ainda não há veículos cadastrados.</Vazio>
          ) : (
            <FormRetirada veiculos={disponiveis} onSucesso={carregar} onRecarregar={carregar} />
          )}
        </Card>

        <Card className="lg:col-span-3">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">
            Em andamento {abertas && <span className="text-slate-400">({abertas.length})</span>}
          </h2>
          {!abertas ? (
            <Carregando />
          ) : abertas.length === 0 ? (
            <Vazio titulo="Nenhuma utilização em andamento." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {abertas.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="text-sm">
                    <p>
                      <strong className="font-mono">{u.veiculo && formatPlaca(u.veiculo.placa)}</strong>{" "}
                      <span className="text-slate-500">{u.veiculo?.marca} {u.veiculo?.modelo}</span>
                    </p>
                    <p className="text-slate-600">
                      {u.colaborador} · saiu {formatDataHora(u.data_saida)} com {formatKm(u.km_saida)}
                    </p>
                  </div>
                  <Botao variante="secundario" onClick={() => setAlvo(u)}>Registrar devolução</Botao>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <ModalDevolucao utilizacao={alvo} onFechar={() => setAlvo(null)} onSucesso={carregar} />
    </>
  );
}
