"use client";
import { useId, useState } from "react";

type Props = {
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  /** Sugestões para o texto digitado. */
  sugerir: (texto: string) => string[];
  /**
   * Se informado, o campo só aceita valores da lista: ao sair, troca o texto
   * pela grafia oficial ou mostra `mensagemInvalido`.
   */
  oficial?: (texto: string) => string | null;
  mensagemInvalido?: string;
  placeholder?: string;
  erro?: string;
  disabled?: boolean;
};

/** Campo de texto com lista de sugestões (combobox acessível, funciona com teclado). */
export function CampoSugestao({
  rotulo, valor, onChange, sugerir, oficial, mensagemInvalido = "Escolha uma opção da lista.",
  placeholder, erro, disabled,
}: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const [erroLocal, setErroLocal] = useState<string>();
  const opcoes = sugerir(valor);
  const mensagem = erroLocal ?? erro;
  const mostrarLista = aberto && (opcoes.length > 0 || !!oficial);

  function escolher(v: string) {
    onChange(v);
    setErroLocal(undefined);
    setAberto(false);
  }

  function aoSair() {
    setAberto(false);
    if (!oficial || !valor.trim()) return;
    const v = oficial(valor);
    if (v) escolher(v);
    else setErroLocal(mensagemInvalido);
  }

  function teclado(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAberto(true);
      setAtivo((a) => Math.min(a + 1, opcoes.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && aberto && opcoes[ativo]) {
      e.preventDefault(); // só escolhe a opção, não envia o formulário
      escolher(opcoes[ativo]);
    } else if (e.key === "Escape") {
      setAberto(false);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">{rotulo}</label>
      <input
        id={id}
        role="combobox"
        aria-expanded={mostrarLista}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-invalid={!!mensagem}
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        value={valor}
        onChange={(e) => {
          onChange(e.target.value);
          setErroLocal(undefined);
          setAtivo(0);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onBlur={aoSair}
        onKeyDown={teclado}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 disabled:bg-slate-50 ${
          mensagem ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
        }`}
      />
      {mostrarLista && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          className="absolute z-10 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          {opcoes.length === 0 ? (
            <li className="px-3 py-2 text-slate-500">Nenhuma opção encontrada.</li>
          ) : (
            opcoes.map((o, i) => (
              <li
                key={o}
                role="option"
                aria-selected={i === ativo}
                // onMouseDown (e não onClick) para escolher antes do blur do campo
                onMouseDown={(e) => {
                  e.preventDefault();
                  escolher(o);
                }}
                onMouseEnter={() => setAtivo(i)}
                className={`cursor-pointer px-3 py-2 ${i === ativo ? "bg-blue-50 text-blue-700" : "text-slate-700"}`}
              >
                {o}
              </li>
            ))
          )}
        </ul>
      )}
      {mensagem && <span className="mt-1 block text-xs text-red-600">{mensagem}</span>}
    </div>
  );
}
