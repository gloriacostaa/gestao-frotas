"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ErroApi } from "@/lib/api";
import { agoraLocal, formatDataHora, formatKm, formatPlaca } from "@/lib/format";
import type { Utilizacao, Veiculo } from "@/lib/tipos";
import { Botao, Campo, Card, Carregando, Modal, Selecao, Titulo, Vazio } from "@/components/ui";

type Erros = Record<string, string>;

export default function UtilizacoesPage() {
  const [disponiveis, setDisponiveis] = useState<Veiculo[] | null>(null);
  const [abertas, setAbertas] = useState<Utilizacao[] | null>(null);

  const carregar = useCallback(() => {
    api<Veiculo[]>("/api/veiculos?status=disponivel").then(setDisponiveis).catch((e) => toast.error(e.message));
    api<Utilizacao[]>("/api/utilizacoes?situacao=aberta").then(setAbertas).catch((e) => toast.error(e.message));
  }, []);

  useEffect(carregar, [carregar]);

  return (
    <>
      <Titulo titulo="Utilizações" descricao="Registre a retirada e a devolução dos veículos." />
      <div className="grid gap-6 lg:grid-cols-5">
        <FormRetirada veiculos={disponiveis} onSucesso={carregar} />
        <EmAndamento abertas={abertas} onSucesso={carregar} />
      </div>
    </>
  );
}

function FormRetirada({ veiculos, onSucesso }: { veiculos: Veiculo[] | null; onSucesso: () => void }) {
  const [veiculoId, setVeiculoId] = useState("");
  const [colaborador, setColaborador] = useState("");
  const [data, setData] = useState(agoraLocal);
  const [km, setKm] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [enviando, setEnviando] = useState(false);

  const selecionado = veiculos?.find((v) => v.id === veiculoId);

  function escolher(id: string) {
    setVeiculoId(id);
    const v = veiculos?.find((x) => x.id === id);
    setKm(v ? String(v.km_atual) : ""); // pré-preenche com a km atual
    setErros({});
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const novos: Erros = {};
    if (!veiculoId) novos.veiculo_id = "Selecione um veículo.";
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
        body: { veiculo_id: veiculoId, colaborador, data_saida: new Date(data).toISOString(), km_saida: Number(km) },
      });
      toast.success(`Retirada registrada: ${formatPlaca(selecionado!.placa)} agora está em uso.`);
      setVeiculoId("");
      setColaborador("");
      setKm("");
      setData(agoraLocal());
      onSucesso();
    } catch (err) {
      const e = err as ErroApi;
      if (e.campo) setErros({ [e.campo]: e.message });
      else toast.error(e.message);
      onSucesso(); // atualiza a lista caso o veículo tenha sido retirado por outra pessoa
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Card className="p-5 lg:col-span-2">
      <h2 className="mb-4 font-semibold">Registrar retirada</h2>
      {!veiculos ? (
        <Carregando />
      ) : veiculos.length === 0 ? (
        <Vazio titulo="Nenhum veículo disponível.">Todos estão em uso ou ainda não há veículos cadastrados.</Vazio>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          <Selecao rotulo="Veículo" value={veiculoId} onChange={(e) => escolher(e.target.value)} erro={erros.veiculo_id}
            ajuda="Só aparecem veículos disponíveis.">
            <option value="">Selecione…</option>
            {veiculos.map((v) => (
              <option key={v.id} value={v.id}>
                {formatPlaca(v.placa)} — {v.marca} {v.modelo}
              </option>
            ))}
          </Selecao>
          <Campo rotulo="Colaborador" value={colaborador} onChange={(e) => setColaborador(e.target.value)}
            erro={erros.colaborador} placeholder="Nome de quem vai usar o veículo" />
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Data e hora de saída" type="datetime-local" value={data} max={agoraLocal()}
              onChange={(e) => setData(e.target.value)} erro={erros.data_saida} />
            <Campo rotulo="Km de saída" type="number" inputMode="numeric" value={km} min={selecionado?.km_atual}
              onChange={(e) => setKm(e.target.value)} erro={erros.km_saida}
              ajuda={selecionado && `Km atual: ${formatKm(selecionado.km_atual)}`} />
          </div>
          <Botao type="submit" carregando={enviando} className="w-full">Registrar retirada</Botao>
        </form>
      )}
    </Card>
  );
}

function EmAndamento({ abertas, onSucesso }: { abertas: Utilizacao[] | null; onSucesso: () => void }) {
  const [alvo, setAlvo] = useState<Utilizacao | null>(null);

  return (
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
      <ModalDevolucao utilizacao={alvo} onFechar={() => setAlvo(null)} onSucesso={onSucesso} />
    </Card>
  );
}

function ModalDevolucao({ utilizacao, onFechar, onSucesso }: { utilizacao: Utilizacao | null; onFechar: () => void; onSucesso: () => void }) {
  const [km, setKm] = useState("");
  const [data, setData] = useState(agoraLocal);
  const [erros, setErros] = useState<Erros>({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setKm("");
    setData(agoraLocal());
    setErros({});
  }, [utilizacao]);

  if (!utilizacao) return null;
  const percorrido = km === "" ? null : Number(km) - utilizacao.km_saida;
  const invalido = percorrido != null && percorrido < 0;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (km === "") return setErros({ km_retorno: "Informe a km de retorno." });
    if (invalido) return setErros({ km_retorno: `Não pode ser menor que a km de saída (${formatKm(utilizacao!.km_saida)}).` });
    setEnviando(true);
    try {
      await api(`/api/utilizacoes/${utilizacao!.id}/devolucao`, {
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
        <strong className="font-mono">{utilizacao.veiculo && formatPlaca(utilizacao.veiculo.placa)}</strong> com{" "}
        {utilizacao.colaborador}. Saiu com <strong>{formatKm(utilizacao.km_saida)}</strong>.
      </p>
      <form onSubmit={enviar} className="space-y-4" noValidate>
        <Campo rotulo="Km de retorno" type="number" inputMode="numeric" min={utilizacao.km_saida} autoFocus
          value={km} onChange={(e) => { setKm(e.target.value); setErros({}); }} erro={erros.km_retorno} />
        <Campo rotulo="Data e hora de retorno" type="datetime-local" value={data} max={agoraLocal()}
          onChange={(e) => setData(e.target.value)} erro={erros.data_retorno} />
        <div className={`rounded-lg px-4 py-3 text-sm ${invalido ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-800"}`}>
          Km percorrida: <strong>{percorrido == null ? "—" : invalido ? "inválida" : formatKm(percorrido)}</strong>
        </div>
        <div className="flex justify-end gap-2">
          <Botao type="button" variante="secundario" onClick={onFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando} disabled={invalido}>Confirmar devolução</Botao>
        </div>
      </form>
    </Modal>
  );
}
