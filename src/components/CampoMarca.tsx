"use client";
import { marcaOficial, sugerirMarcas, sugerirModelos } from "@/lib/marcas";
import { CampoSugestao } from "./CampoSugestao";

type Props = { valor: string; onChange: (v: string) => void; erro?: string };

/** Marca: só aceita marcas da lista e corrige a grafia ("fiat" → "Fiat"). */
export function CampoMarca(props: Props) {
  return (
    <CampoSugestao
      rotulo="Marca"
      placeholder="Digite ou escolha…"
      sugerir={sugerirMarcas}
      oficial={marcaOficial}
      mensagemInvalido="Escolha uma marca da lista."
      {...props}
    />
  );
}

/** Modelo: sugere os modelos da marca escolhida, mas aceita outros (a lista não é exaustiva). */
export function CampoModelo({ marca, ...props }: Props & { marca: string }) {
  return (
    <CampoSugestao
      rotulo="Modelo"
      placeholder={marca ? "Digite ou escolha…" : "Escolha a marca primeiro"}
      sugerir={(texto) => sugerirModelos(marca, texto)}
      {...props}
    />
  );
}
