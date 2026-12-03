"use client";
import { useId, useState } from "react";
import { marcaOficial, sugerirMarcas } from "@/lib/marcas";

type Props = { valor: string; onChange: (v: string) => void; erro?: string };

/**
 * Campo de marca com sugestões enquanto digita (combobox acessível).
 * Aceita só marcas da lista; ao sair do campo, corrige a grafia ("fiat" → "Fiat").
 */
export function CampoMarca({ valor, onChange, erro }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const [erroLocal, setErroLocal] = useState<string>();
  const opcoes = sugerirMarcas(valor);
  const mensagem = erroLocal ?? erro;

  function escolher(marca: string) {
    onChange(marca);
    setErroLocal(undefined);
    setAberto(false);
  }

  function aoSair() {
    setAberto(false);
    if (!valor.trim()) return;
    const oficial = marcaOficial(valor);
    if (oficial) escolher(oficial);
    else setErroLocal("Escolha uma marca da lista.");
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
      e.preventDefault(); // não envia o formulário: só escolhe a marca
      escolher(opcoes[ativo]);
    } else if (e.key === "Escape") {
      setAberto(false);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">Marca</label>
      <input
        id={id}
        role="combobox"
        aria-expanded={aberto}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-invalid={!!mensagem}
        autoComplete="off"
        placeholder="Digite ou escolha…"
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
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
          mensagem ? "border-red-400 focus:ring-red-200" : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
        }`}
      />
      {aberto && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          className="absolute z-10 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          {opcoes.length === 0 ? (
            <li className="px-3 py-2 text-slate-500">Nenhuma marca encontrada.</li>
          ) : (
            opcoes.map((m, i) => (
              <li
                key={m}
                role="option"
                aria-selected={i === ativo}
                // onMouseDown (e não onClick) para escolher antes do blur do campo
                onMouseDown={(e) => {
                  e.preventDefault();
                  escolher(m);
                }}
                onMouseEnter={() => setAtivo(i)}
                className={`cursor-pointer px-3 py-2 ${i === ativo ? "bg-blue-50 text-blue-700" : "text-slate-700"}`}
              >
                {m}
              </li>
            ))
          )}
        </ul>
      )}
      {mensagem && <span className="mt-1 block text-xs text-red-600">{mensagem}</span>}
    </div>
  );
}
