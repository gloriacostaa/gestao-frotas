import type { StatusVeiculo } from "@/lib/tipos";

export function StatusBadge({ status }: { status: StatusVeiculo }) {
  const emUso = status === "em_uso";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        emUso ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${emUso ? "bg-amber-500" : "bg-emerald-500"}`} />
      {emUso ? "Em uso" : "Disponível"}
    </span>
  );
}
