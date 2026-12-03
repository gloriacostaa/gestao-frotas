"use client";
import { useState } from "react";
import { toast } from "sonner";
import { api, ErroApi } from "@/lib/api";
import { agoraLocal, formatKm, formatPlaca } from "@/lib/format";
import type { Veiculo } from "@/lib/tipos";
import { capitalizarAoDigitar, formatarNome } from "@/lib/nome";
import { Botao, Campo, Selecao } from "./ui";

type Props = {
  /** Veículos disponíveis para escolher. */
  veiculos: Veiculo[];
  /** Quando informado, a retirada é deste veículo (sem campo de seleção). */
  veiculoFixo?: Veiculo;
  onSucesso: () => void;
  /** Recarrega a tela após um erro (ex.: o veículo foi retirado por outra pessoa). */
  onRecarregar?: () => void;
  onCancelar?: () => void;
};

/** Formulário de retirada, usado na aba Utilizações e direto na lista de veículos. */
export function FormRetirada({ veiculos, veiculoFixo, onSucesso, onRecarregar, onCancelar }: Props) {
  const [veiculoId, setVeiculoId] = useState(veiculoFixo?.id ?? "");
  const [colaborador, setColaborador] = useState("");
  const [data, setData] = useState(agoraLocal);
  const [km, setKm] = useState(veiculoFixo ? String(veiculoFixo.km_atual) : "");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const selecionado = veiculoFixo ?? veiculos.find((v) => v.id === veiculoId);

  function escolher(id: string) {
    setVeiculoId(id);
    const v = veiculos.find((x) => x.id === id);
    setKm(v ? String(v.km_atual) : ""); // pré-preenche com a km atual
    setErros({});
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!selecionado) novos.veiculo_id = "Selecione um veículo.";
    if (!colaborador.trim()) novos.colaborador = "Informe o nome do colaborador.";
    if (km === "") novos.km_saida = "Informe a km de saída.";
    else if (selecionado && Number(km) < selecionado.km_atual)
      novos.km_saida = `Não pode ser menor que a km atual (${formatKm(selecionado.km_atual)}).`;
    setErros(novos);
    if (Object.keys(novos).length) return;

    setEnviando(true);
    try {
      await api("/api/utilizacoes", {
        method: "POST",
        body: { veiculo_id: selecionado!.id, colaborador, data_saida: new Date(data).toISOString(), km_saida: Number(km) },
      });
      toast.success(`Retirada registrada: ${formatPlaca(selecionado!.placa)} agora está em uso.`);
      if (!veiculoFixo) {
        setVeiculoId("");
        setKm("");
      }
      setColaborador("");
      setData(agoraLocal());
      onSucesso();
    } catch (err) {
      const e = err as ErroApi;
      if (e.campo && e.campo !== "veiculo_id") setErros({ [e.campo]: e.message });
      else toast.error(e.message);
      onRecarregar?.();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      {veiculoFixo ? (
        <p className="text-sm text-slate-600">
          <strong className="font-mono">{formatPlaca(veiculoFixo.placa)}</strong> — {veiculoFixo.marca} {veiculoFixo.modelo}
        </p>
      ) : (
        <Selecao rotulo="Veículo" value={veiculoId} onChange={(e) => escolher(e.target.value)} erro={erros.veiculo_id}
          ajuda="Só aparecem veículos disponíveis.">
          <option value="">Selecione…</option>
          {veiculos.map((v) => (
            <option key={v.id} value={v.id}>
              {formatPlaca(v.placa)} — {v.marca} {v.modelo}
            </option>
          ))}
        </Selecao>
      )}
      <Campo rotulo="Colaborador" value={colaborador} autoFocus={!!veiculoFixo} autoCapitalize="words"
        onChange={(e) => setColaborador(capitalizarAoDigitar(e.target.value))}
        onBlur={() => setColaborador((c) => formatarNome(c))}
        erro={erros.colaborador} placeholder="Nome de quem vai usar o veículo" />
      <div className="grid grid-cols-2 gap-4">
        <Campo rotulo="Data e hora de saída" type="datetime-local" value={data} max={agoraLocal()}
          onChange={(e) => setData(e.target.value)} erro={erros.data_saida} />
        <Campo rotulo="Km de saída" type="number" inputMode="numeric" value={km} min={selecionado?.km_atual}
          onChange={(e) => setKm(e.target.value)} erro={erros.km_saida}
          ajuda={selecionado && `Km atual: ${formatKm(selecionado.km_atual)}`} />
      </div>
      <div className="flex justify-end gap-2">
        {onCancelar && <Botao type="button" variante="secundario" onClick={onCancelar}>Cancelar</Botao>}
        <Botao type="submit" carregando={enviando} className={onCancelar ? "" : "w-full"}>Registrar retirada</Botao>
      </div>
    </form>
  );
}
