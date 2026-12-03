"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/", rotulo: "Dashboard" },
  { href: "/veiculos", rotulo: "Veículos" },
  { href: "/utilizacoes", rotulo: "Utilizações" },
  { href: "/historico", rotulo: "Histórico" },
];

export function Abas() {
  const atual = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto" aria-label="Seções">
      {ABAS.map((a) => {
        const ativa = a.href === "/" ? atual === "/" : atual.startsWith(a.href);
        return (
          <Link
            key={a.href}
            href={a.href}
            aria-current={ativa ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              ativa
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            }`}
          >
            {a.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
