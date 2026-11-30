"use client";

import React, { useState } from "react";
import type { MetricasTiendaAuditoria } from "@/types/auditoria";

interface MatrizTiendasProps {
  tiendas: MetricasTiendaAuditoria[];
  tiendaAuditando: string | null;
  onAuditarTienda: (slug: string) => void;
}

export function MatrizTiendas({
  tiendas,
  tiendaAuditando,
  onAuditarTienda,
}: MatrizTiendasProps) {
  const [filtroTexto, setFiltroTexto] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");

  const tiendasFiltradas = tiendas.filter((t) => {
    const coincideTexto =
      t.nombre.toLowerCase().includes(filtroTexto.toLowerCase()) ||
      t.slug.toLowerCase().includes(filtroTexto.toLowerCase());
    const coincideEstado = filtroEstado === "todos" || t.estado === filtroEstado;
    return coincideTexto && coincideEstado;
  });

  const getBadgeEstado = (estado: string) => {
    switch (estado) {
      case "optimo":
        return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">● Óptimo</span>;
      case "advertencia":
        return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">▲ Advertencia</span>;
      case "critico":
        return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">✖ Crítico</span>;
      case "bloqueado":
        return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-900/40 text-red-300 border border-red-700/50">⛔ WAF/403</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/30">○ Pendiente</span>;
    }
  };

  return (
    <div className="bg-[#11161d] border border-white/10 rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Matriz de Monitoreo por Tienda</span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-white/10 text-slate-300 font-mono">
              {tiendasFiltradas.length} / {tiendas.length}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Comparativa en tiempo real de cobertura, stock sincronizado y latencia de conexión
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Buscar tienda..."
            value={filtroTexto}
            onChange={(e) => setFiltroTexto(e.target.value)}
            className="px-3 py-1.5 text-xs bg-black/40 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors w-36 sm:w-48"
          />
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-black/40 border border-white/10 rounded-lg text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="todos">Todos los estados</option>
            <option value="optimo">Óptimo (🟢)</option>
            <option value="advertencia">Advertencia (🟡)</option>
            <option value="critico">Crítico (🔴)</option>
            <option value="bloqueado">Bloqueado (⛔)</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-black/30 border-b border-white/10 text-slate-400 uppercase font-mono text-[10px] tracking-wider">
            <tr>
              <th className="px-4 py-3">Tienda</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">En Catálogo / Sondeado</th>
              <th className="px-4 py-3">Cobertura Ofertas</th>
              <th className="px-4 py-3">Precisión Precios</th>
              <th className="px-4 py-3">Alertas Stock</th>
              <th className="px-4 py-3">Latencia</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-slate-300">
            {tiendasFiltradas.map((tienda) => {
              const estaAuditando = tiendaAuditando === tienda.slug;
              return (
                <tr
                  key={tienda.slug}
                  className="hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-4 py-3.5 font-medium text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-400"></span>
                    <a
                      href={tienda.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline hover:text-sky-300 font-semibold"
                    >
                      {tienda.nombre}
                    </a>
                  </td>
                  <td className="px-4 py-3.5">
                    {getBadgeEstado(tienda.estado)}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-300">
                    <span className="font-bold text-white">{tienda.totalEnCatalogo}</span>{" "}
                    <span className="text-slate-500">/ {tienda.totalEnTiendaSondeado || "—"}</span>
                  </td>
                  <td className="px-4 py-3.5 min-w-[130px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            tienda.coberturaPorcentaje >= 90
                              ? "bg-emerald-400"
                              : tienda.coberturaPorcentaje >= 75
                              ? "bg-amber-400"
                              : "bg-rose-400"
                          }`}
                          style={{ width: `${Math.min(100, tienda.coberturaPorcentaje)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-bold text-slate-200">
                        {tienda.coberturaPorcentaje}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono">
                    <span
                      className={`font-semibold ${
                        tienda.coincidenciaPreciosPorcentaje >= 95
                          ? "text-emerald-400"
                          : "text-amber-400"
                      }`}
                    >
                      {tienda.coincidenciaPreciosPorcentaje}%
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono">
                    {tienda.quiebresDetectados > 0 || tienda.modelosFaltantes > 0 ? (
                      <span className="text-rose-400 font-bold">
                        {tienda.quiebresDetectados > 0 && `⚠️ ${tienda.quiebresDetectados} quiebres `}
                        {tienda.modelosFaltantes > 0 && `(+${tienda.modelosFaltantes} faltan)`}
                      </span>
                    ) : (
                      <span className="text-slate-500">0 alertas</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-400">
                    {tienda.latenciaMs > 0 ? `${tienda.latenciaMs} ms` : "—"}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onAuditarTienda(tienda.slug)}
                      disabled={estaAuditando}
                      className="px-2.5 py-1 text-xs font-semibold rounded-md border border-white/20 bg-white/5 hover:bg-sky-500 hover:border-sky-500 hover:text-black transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {estaAuditando ? "Auditando..." : "Auditar"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
