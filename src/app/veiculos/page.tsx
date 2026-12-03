"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ErroApi } from "@/lib/api";
import { formatKm, formatPlaca } from "@/lib/format";
import type { Veiculo } from "@/lib/tipos";
import { StatusBadge } from "@/components/StatusBadge";
import { CampoMarca } from "@/components/CampoMarca";
import { Botao, Campo, Card, Carregando, Modal, Selecao, Titulo, Vazio } from "@/components/ui";

type Form = { placa: string; marca: string; modelo: string; km_atual: string };
const VAZIO: Form = { placa: "", marca: "", modelo: "", km_atual: "" };

export default function VeiculosPage() {
  const [veiculos, setVeiculos] = useState<Veiculo[] | null>(null);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("");
  const [editando, setEditando] = useState<Veiculo | null>(null);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<Form>(VAZIO);
  const [erros, setErros] = useState<Partial<Record<keyof Form, string>>>({});
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    const p = new URLSearchParams();
    if (busca) p.set("busca", busca);
    if (status) p.set("status", status);
    api<Veiculo[]>(`/api/veiculos?${p}`).then(setVeiculos).catch((e) => toast.error(e.message));
  }, [busca, status]);

  useEffect(() => {
    const t = setTimeout(carregar, 250); // espera a digitação parar
    return () => clearTimeout(t);
  }, [carregar]);

  function abrirNovo() {
    setEditando(null);
    setForm(VAZIO);
    setErros({});
    setAberto(true);
  }

  function abrirEdicao(v: Veiculo) {
    setEditando(v);
    setForm({ placa: formatPlaca(v.placa), marca: v.marca, modelo: v.modelo, km_atual: String(v.km_atual) });
    setErros({});
    setAberto(true);
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErros({});
    try {
      const corpo = { ...form, km_atual: form.km_atual === "" ? undefined : Number(form.km_atual) };
      if (editando) {
        await api(`/api/veiculos/${editando.id}`, { method: "PATCH", body: corpo });
        toast.success("Veículo atualizado.");
      } else {
        await api("/api/veiculos", { method: "POST", body: corpo });
        toast.success("Veículo cadastrado.");
      }
      setAberto(false);
      carregar();
    } catch (err) {
      const e = err as ErroApi;
      if (e.campo && e.campo in VAZIO) setErros({ [e.campo]: e.message });
      else toast.error(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <Titulo
        titulo="Veículos"
        descricao="Cadastre, consulte e edite os veículos da frota."
        acao={<Botao onClick={abrirNovo}>+ Novo veículo</Botao>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por placa, marca ou modelo…"
            aria-label="Buscar veículos"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filtrar por status"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Todos os status</option>
            <option value="disponivel">Disponíveis</option>
            <option value="em_uso">Em uso</option>
          </select>
        </div>

        {!veiculos ? (
          <Carregando />
        ) : veiculos.length === 0 ? (
          <Vazio titulo={busca || status ? "Nenhum veículo encontrado." : "Nenhum veículo cadastrado ainda."}>
            {!busca && !status && "Clique em “Novo veículo” para cadastrar o primeiro."}
          </Vazio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Placa</th>
                  <th className="px-4 py-3">Marca / modelo</th>
                  <th className="px-4 py-3 text-right">Km atual</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {veiculos.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold">{formatPlaca(v.placa)}</td>
                    <td className="px-4 py-3">
                      {v.marca} <span className="text-slate-500">{v.modelo}</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatKm(v.km_atual)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => abrirEdicao(v)} className="font-medium text-blue-600 hover:underline">
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal titulo={editando ? "Editar veículo" : "Novo veículo"} aberto={aberto} onFechar={() => setAberto(false)}>
        <form onSubmit={salvar} className="space-y-4" noValidate>
          <Campo rotulo="Placa" value={form.placa} onChange={set("placa")} erro={erros.placa}
            placeholder="ABC-1D23" maxLength={8} autoFocus ajuda="Padrão antigo (ABC-1234) ou Mercosul (ABC-1D23)." />
          <div className="grid grid-cols-2 gap-4">
            <CampoMarca valor={form.marca} onChange={(marca) => setForm((f) => ({ ...f, marca }))} erro={erros.marca} />
            <Campo rotulo="Modelo" value={form.modelo} onChange={set("modelo")} erro={erros.modelo} placeholder="Strada" />
          </div>
          <Campo rotulo="Quilometragem atual" type="number" min={editando?.km_atual ?? 0} inputMode="numeric"
            value={form.km_atual} onChange={set("km_atual")} erro={erros.km_atual}
            disabled={editando?.status === "em_uso"}
            ajuda={editando?.status === "em_uso" ? "Veículo em uso: a km será atualizada na devolução." : editando ? "Só pode aumentar." : undefined} />
          {editando && (
            <Selecao rotulo="Status" value={editando.status} disabled ajuda="Atualizado automaticamente pelas retiradas e devoluções.">
              <option value="disponivel">Disponível</option>
              <option value="em_uso">Em uso</option>
            </Selecao>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Botao type="button" variante="secundario" onClick={() => setAberto(false)}>Cancelar</Botao>
            <Botao type="submit" carregando={salvando}>{editando ? "Salvar alterações" : "Cadastrar"}</Botao>
          </div>
        </form>
      </Modal>
    </>
  );
}
