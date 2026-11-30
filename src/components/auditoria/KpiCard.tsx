import React from "react";

interface KpiCardProps {
  titulo: string;
  valor: string | number;
  subtitulo: string;
  icono: string;
  tendencia?: "positiva" | "negativa" | "neutral";
  color?: "verde" | "amarillo" | "rojo" | "azul" | "naranja";
}

export function KpiCard({
  titulo,
  valor,
  subtitulo,
  icono,
  color = "azul",
}: KpiCardProps) {
  const colorBorde = {
    verde: "border-emerald-500/40 bg-emerald-500/5 text-emerald-400",
    amarillo: "border-amber-500/40 bg-amber-500/5 text-amber-400",
    rojo: "border-rose-500/40 bg-rose-500/5 text-rose-400",
    azul: "border-sky-500/40 bg-sky-500/5 text-sky-400",
    naranja: "border-orange-500/40 bg-orange-500/5 text-orange-400",
  }[color];

  const colorValor = {
    verde: "text-emerald-400",
    amarillo: "text-amber-400",
    rojo: "text-rose-400",
    azul: "text-sky-300",
    naranja: "text-orange-400",
  }[color];

  return (
    <div className={`p-4 sm:p-5 rounded-xl border bg-[#11161d] shadow-sm relative overflow-hidden transition-all hover:border-white/20 ${colorBorde}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs uppercase font-mono tracking-wider text-slate-400 font-semibold truncate">
          {titulo}
        </span>
        <span className="text-xl shrink-0 p-1.5 rounded-lg bg-black/40 border border-white/5">{icono}</span>
      </div>
      <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${colorValor}`}>
        {valor}
      </div>
      <p className="mt-1.5 text-xs text-slate-400 font-medium truncate">
        {subtitulo}
      </p>
    </div>
  );
}
