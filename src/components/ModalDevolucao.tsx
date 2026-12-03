"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ErroApi } from "@/lib/api";
import { agoraLocal, formatDataHora, formatKm, formatPlaca } from "@/lib/format";
import type { Utilizacao } from "@/lib/tipos";
import { Botao, Campo, Modal } from "./ui";

/** Acima disso pedimos confirmação: provável zero a mais na digitação. */
export const KM_ALERTA = 1000;

type Props = { utilizacao: Utilizacao | null; onFechar: () => void; onSucesso: () => void };

export function ModalDevolucao({ utilizacao, onFechar, onSucesso }: Props) {
  const [km, setKm] = useState("");
  const [data, setData] = useState(agoraLocal);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [confirmandoKmAlta, setConfirmandoKmAlta] = useState(false);

  useEffect(() => {
    setKm("");
    setData(agoraLocal());
    setErros({});
    setConfirmandoKmAlta(false);
  }, [utilizacao]);

  if (!utilizacao) return null;
  const u = utilizacao;
  const percorrido = km === "" ? null : Number(km) - u.km_saida;
  const invalido = percorrido != null && percorrido < 0;
  const kmAlta = percorrido != null && percorrido > KM_ALERTA;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (km === "") return setErros({ km_retorno: "Informe a km de retorno." });
    if (invalido) return setErros({ km_retorno: `Não pode ser menor que a km de saída (${formatKm(u.km_saida)}).` });
    // Km muito alta: primeiro clique só pede confirmação
    if (kmAlta && !confirmandoKmAlta) return setConfirmandoKmAlta(true);

    setEnviando(true);
    try {
      await api(`/api/utilizacoes/${u.id}/devolucao`, {
        method: "POST",
        body: { km_retorno: Number(km), data_retorno: new Date(data).toISOString() },
      });
      toast.success(`Devolução registrada: ${formatKm(percorrido)} percorridos. Veículo disponível.`);
      onFechar();
      onSucesso();
    } catch (err) {
      const e = err as ErroApi;
      if (e.campo) setErros({ [e.campo]: e.message });
      else toast.error(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Registrar devolução" aberto onFechar={onFechar}>
      <p className="mb-4 text-sm text-slate-600">
        <strong className="font-mono">{u.veiculo && formatPlaca(u.veiculo.placa)}</strong> com {u.colaborador}, desde{" "}
        {formatDataHora(u.data_saida)}. Saiu com <strong>{formatKm(u.km_saida)}</strong>.
      </p>
      <form onSubmit={enviar} className="space-y-4" noValidate>
        <Campo rotulo="Km de retorno" type="number" inputMode="numeric" min={u.km_saida} autoFocus
          value={km} onChange={(e) => { setKm(e.target.value); setErros({}); setConfirmandoKmAlta(false); }}
          erro={erros.km_retorno} />
        <Campo rotulo="Data e hora de retorno" type="datetime-local" value={data} max={agoraLocal()}
          onChange={(e) => setData(e.target.value)} erro={erros.data_retorno} />

        {confirmandoKmAlta ? (
          <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>{formatKm(percorrido)} percorridos.</strong> Esse valor é bem alto. Confira se não sobrou um zero
            na km de retorno ({formatKm(Number(km))}).
          </div>
        ) : (
          <div className={`rounded-lg px-4 py-3 text-sm ${invalido ? "bg-red-50 text-red-700" : kmAlta ? "bg-amber-50 text-amber-900" : "bg-blue-50 text-blue-800"}`}>
            Km percorrida: <strong>{percorrido == null ? "—" : invalido ? "inválida" : formatKm(percorrido)}</strong>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {confirmandoKmAlta ? (
            <>
              <Botao type="button" variante="secundario" onClick={() => setConfirmandoKmAlta(false)}>Corrigir</Botao>
              <Botao type="submit" carregando={enviando}>Confirmar mesmo assim</Botao>
            </>
          ) : (
            <>
              <Botao type="button" variante="secundario" onClick={onFechar}>Cancelar</Botao>
              <Botao type="submit" carregando={enviando} disabled={invalido}>Confirmar devolução</Botao>
            </>
          )}
        </div>
      </form>
    </Modal>
  );
}
