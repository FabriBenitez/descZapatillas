"use client";

import React, { useState } from "react";
import type { Discrepancia, TipoDiscrepancia } from "@/types/auditoria";

interface TablaDiscrepanciasProps {
  discrepancias: Discrepancia[];
}

export function TablaDiscrepancias({ discrepancias }: TablaDiscrepanciasProps) {
  const [filtroTipo, setFiltroTipo] = useState<string>("todas");
  const [busqueda, setBusqueda] = useState<string>("");

  const discrepanciasFiltradas = discrepancias.filter((d) => {
    const coincideTipo = filtroTipo === "todas" || d.tipo === filtroTipo;
    const coincideBusqueda =
      d.productoNombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      d.tiendaNombre.toLowerCase().includes(busqueda.toLowerCase());
    return coincideTipo && coincideBusqueda;
  });

  const getBadgeTipo = (tipo: TipoDiscrepancia) => {
    switch (tipo) {
      case "modelo_faltante":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-tight bg-sky-500/10 text-sky-400 border border-sky-500/30">
            Falta en Catálogo
          </span>
        );
      case "quiebre_stock":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-tight bg-rose-500/10 text-rose-400 border border-rose-500/30">
            Quiebre en Tienda
          </span>
        );
      case "precio_desactualizado":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-tight bg-amber-500/10 text-amber-400 border border-amber-500/30">
            Diferencia de Precio
          </span>
        );
      case "talles_divergentes":
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-tight bg-purple-500/10 text-purple-400 border border-purple-500/30">
            Talles Divergentes
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-tight bg-slate-500/10 text-slate-400 border border-slate-500/30">
            Alerta
          </span>
        );
    }
  };

  const getBadgeSeveridad = (sev: "alta" | "media" | "baja") => {
    switch (sev) {
      case "alta":
        return <span className="text-rose-400 font-bold text-[11px]">🔴 Alta</span>;
      case "media":
        return <span className="text-amber-400 font-bold text-[11px]">🟡 Media</span>;
      default:
        return <span className="text-slate-400 font-medium text-[11px]">🟢 Baja</span>;
    }
  };

  return (
    <div className="bg-[#11161d] border border-white/10 rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Divergencias y Quiebres Detectados</span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-white/10 text-slate-300 font-mono">
              {discrepanciasFiltradas.length} hallazgos
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Modelos faltantes, cambios de precio o roturas de stock detectados entre cada tienda y nuestro catálogo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Filtrar por modelo o tienda..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="px-3 py-1.5 text-xs bg-black/40 border border-white/10 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 w-48 sm:w-56"
          />
          <div className="flex flex-wrap gap-1 bg-black/40 p-1 rounded-lg border border-white/5 text-xs">
            <button
              type="button"
              onClick={() => setFiltroTipo("todas")}
              className={`px-2.5 py-1 rounded font-medium transition-all cursor-pointer ${
                filtroTipo === "todas" ? "bg-white text-black font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setFiltroTipo("modelo_faltante")}
              className={`px-2.5 py-1 rounded font-medium transition-all cursor-pointer ${
                filtroTipo === "modelo_faltante" ? "bg-sky-500 text-black font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Faltantes
            </button>
            <button
              type="button"
              onClick={() => setFiltroTipo("quiebre_stock")}
              className={`px-2.5 py-1 rounded font-medium transition-all cursor-pointer ${
                filtroTipo === "quiebre_stock" ? "bg-rose-500 text-white font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Quiebres
            </button>
            <button
              type="button"
              onClick={() => setFiltroTipo("precio_desactualizado")}
              className={`px-2.5 py-1 rounded font-medium transition-all cursor-pointer ${
                filtroTipo === "precio_desactualizado" ? "bg-amber-500 text-black font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              Precios
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-black/30 border-b border-white/10 text-slate-400 uppercase font-mono text-[10px] tracking-wider">
            <tr>
              <th className="px-4 py-3">Severidad</th>
              <th className="px-4 py-3">Tipo de Divergencia</th>
              <th className="px-4 py-3">Tienda</th>
              <th className="px-4 py-3">Producto / Modelo</th>
              <th className="px-4 py-3">Precio Tienda vs Nuestro</th>
              <th className="px-4 py-3">Talles Tienda vs Nuestro</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-slate-300">
            {discrepanciasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  ✅ No se encontraron divergencias para los filtros seleccionados. El catálogo está sincronizado con las tiendas.
                </td>
              </tr>
            ) : (
              discrepanciasFiltradas.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    {getBadgeSeveridad(item.severidad)}
                  </td>
                  <td className="px-4 py-3">
                    {getBadgeTipo(item.tipo)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-200">
                    {item.tiendaNombre}
                  </td>
                  <td className="px-4 py-3 max-w-[260px]">
                    <div className="font-medium text-white truncate" title={item.productoNombre}>
                      {item.productoNombre}
                    </div>
                    {item.descuentoTienda ? (
                      <span className="text-[10px] text-emerald-400 font-bold">
                        {item.descuentoTienda}% OFF en tienda
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {item.precioTienda ? (
                      <div>
                        <span className="text-white font-bold">
                          ${item.precioTienda.toLocaleString("es-AR")}
                        </span>
                        {item.precioNuestro && item.precioNuestro !== item.precioTienda ? (
                          <span className="text-slate-500 text-[11px] block">
                            vs ${item.precioNuestro.toLocaleString("es-AR")} (nuestro)
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono max-w-[200px]">
                    <div className="truncate">
                      <span className="text-slate-400">Tienda: </span>
                      <span className="text-slate-200 font-bold">
                        {item.tallesTienda && item.tallesTienda.length > 0
                          ? item.tallesTienda.join(", ")
                          : "Sin stock"}
                      </span>
                    </div>
                    {item.tallesNuestro ? (
                      <div className="text-slate-500 text-[11px] truncate">
                        Nuestro: {item.tallesNuestro.join(", ") || "Ninguno"}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      {item.productoUrl ? (
                        <a
                          href={item.productoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 rounded bg-white/5 border border-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-semibold transition-all"
                        >
                          Ver en Tienda ↗
                        </a>
                      ) : null}
                      {item.nuestroId ? (
                        <a
                          href={`/producto/${item.nuestroId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 rounded bg-sky-500/10 border border-sky-500/30 hover:bg-sky-500/20 text-sky-400 text-[11px] font-semibold transition-all"
                        >
                          Ficha ↗
                        </a>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
