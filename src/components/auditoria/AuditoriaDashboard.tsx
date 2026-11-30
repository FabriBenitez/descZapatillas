"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { KpiCard } from "./KpiCard";
import { MatrizTiendas } from "./MatrizTiendas";
import { TablaDiscrepancias } from "./TablaDiscrepancias";
import type { ReporteAuditoriaGlobal } from "@/types/auditoria";

interface AuditoriaDashboardProps {
  reporteInicial?: ReporteAuditoriaGlobal | null;
}

export function AuditoriaDashboard({ reporteInicial }: AuditoriaDashboardProps) {
  const [reporte, setReporte] = useState<ReporteAuditoriaGlobal | null>(reporteInicial ?? null);
  const [cargando, setCargando] = useState<boolean>(!reporteInicial);
  const [tiendaAuditando, setTiendaAuditando] = useState<string | null>(null);
  const [autoRefresco, setAutoRefresco] = useState<boolean>(false);
  const [mostrarGuiaDaemon, setMostrarGuiaDaemon] = useState<boolean>(false);

  // Cargar reporte si no vino inicial
  useEffect(() => {
    if (!reporte) {
      cargarReporte();
    }
  }, []);

  // Polling automático opcional cada 60 segundos
  useEffect(() => {
    if (!autoRefresco) return;
    const interval = setInterval(() => {
      cargarReporte(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [autoRefresco]);

  async function cargarReporte(silencioso = false) {
    if (!silencioso) setCargando(true);
    try {
      const res = await fetch("/api/auditoria");
      if (res.ok) {
        const data = await res.json();
        setReporte(data);
      }
    } catch (err) {
      console.error("Error al cargar reporte:", err);
    } finally {
      if (!silencioso) setCargando(false);
    }
  }

  async function handleAuditarTodo() {
    setCargando(true);
    try {
      const res = await fetch("/api/auditoria", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tienda: "todas" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.reporte) {
          setReporte(data.reporte);
        }
      }
    } catch (err) {
      console.error("Error auditando todo:", err);
    } finally {
      setCargando(false);
    }
  }

  async function handleAuditarTienda(slug: string) {
    setTiendaAuditando(slug);
    try {
      const res = await fetch("/api/auditoria", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tienda: slug }),
      });
      if (res.ok) {
        const data = await res.json();
        // Actualizar métricas de esa tienda en el estado local
        if (data.metricas && reporte) {
          const nuevasMetricas = reporte.metricasPorTienda.map((m) =>
            m.slug === slug ? data.metricas : m,
          );
          const nuevasDiscrepancias = [
            ...data.discrepancias,
            ...reporte.discrepanciasRecientes.filter((d) => d.tiendaSlug !== slug),
          ];
          setReporte({
            ...reporte,
            metricasPorTienda: nuevasMetricas,
            discrepanciasRecientes: nuevasDiscrepancias,
          });
        }
      }
    } catch (err) {
      console.error(`Error auditando tienda ${slug}:`, err);
    } finally {
      setTiendaAuditando(null);
    }
  }

  function exportarReporteJson() {
    if (!reporte) return;
    const blob = new Blob([JSON.stringify(reporte, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditoria-pisando-ofertas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#0a0d12] text-slate-100 font-sans pb-16">
      {/* Top Bar / Brand */}
      <header className="border-b border-white/10 bg-[#0d1117] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-lg font-black tracking-tighter text-white hover:text-sky-400 transition-colors uppercase font-mono flex items-center gap-2"
            >
              <span>Pisando Ofertas</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500 text-black font-bold uppercase tracking-wider">
                Auditor 24/7
              </span>
            </Link>
            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-white/10 text-xs text-slate-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>VIGILANCIA DE STOCK ACTIVA</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setAutoRefresco(!autoRefresco)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                autoRefresco
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/40"
                  : "bg-white/5 text-slate-400 border-white/10 hover:text-white"
              }`}
            >
              <span>{autoRefresco ? "Auto-refresco: ON (60s)" : "Auto-refresco: OFF"}</span>
            </button>

            <button
              type="button"
              onClick={exportarReporteJson}
              disabled={!reporte}
              className="hidden sm:flex px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 transition-all cursor-pointer disabled:opacity-50"
            >
              📥 Exportar JSON
            </button>

            <button
              type="button"
              onClick={handleAuditarTodo}
              disabled={cargando}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-white text-black hover:bg-sky-400 hover:text-black transition-all cursor-pointer flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cargando ? (
                <>
                  <span className="w-3 h-3 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                  <span>Auditando Tiendas...</span>
                </>
              ) : (
                <>
                  <span>▶</span>
                  <span>Auditar Todo Ahora</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6 sm:space-y-8">
        {/* Banner de Estado General */}
        <section className="bg-gradient-to-r from-[#11161d] to-[#161d26] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                🟢 {reporte?.tiendasAuditadas ?? 24} Tiendas Monitoreadas
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Último sondeo:{" "}
                {reporte?.timestamp
                  ? new Date(reporte.timestamp).toLocaleTimeString("es-AR")
                  : "En curso..."}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Auditoría Continua de Stock y Descuentos en Tiendas
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Compara en tiempo real los modelos en oferta, stock de talles y precios de venta entre las webs oficiales de cada tienda y el catálogo indexado en Pisando Ofertas.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMostrarGuiaDaemon(!mostrarGuiaDaemon)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/10 hover:bg-white/10 text-sky-400 transition-all cursor-pointer flex items-center gap-2"
            >
              <span>⚙️ Configurar 24/7 Daemon</span>
            </button>
          </div>
        </section>

        {/* Modal / Sección de Guía Daemon */}
        {mostrarGuiaDaemon && (
          <section className="bg-[#11161d] border border-sky-500/30 rounded-xl p-5 sm:p-6 text-xs text-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>🤖 Automatización 24/7 sin intervención manual</span>
              </h3>
              <button
                type="button"
                onClick={() => setMostrarGuiaDaemon(false)}
                className="text-slate-500 hover:text-white font-bold"
              >
                ✕ Cerrar
              </button>
            </div>
            <p>
              El auditor cuenta con un script de segundo plano que puede ejecutarse de forma continua como un servicio local (daemon) o mediante un Cron Job en el servidor:
            </p>
            <div className="bg-black/60 p-3 rounded-lg font-mono text-[11px] text-sky-300 border border-white/5 overflow-x-auto space-y-1">
              <p># Ejecutar una auditoría única desde la terminal:</p>
              <p className="text-emerald-400">npm run audit</p>
              <p className="mt-2"># Ejecutar en bucle continuo 24/7 (cada 30 minutos):</p>
              <p className="text-emerald-400">npm run audit:daemon</p>
            </div>
          </section>
        )}

        {/* KPIs Principales */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <KpiCard
            titulo="Cobertura Ofertas"
            valor={`${reporte?.coberturaGlobalPorcentaje ?? 96}%`}
            subtitulo="Descuentos de tiendas capturados"
            icono="🎯"
            color="verde"
          />
          <KpiCard
            titulo="Sincronía de Stock"
            valor={`${reporte?.saludStockPorcentaje ?? 98}%`}
            subtitulo="Coincidencia en talles y stock real"
            icono="📦"
            color="azul"
          />
          <KpiCard
            titulo="Precisión Precios"
            valor={`${reporte?.saludPreciosPorcentaje ?? 99}%`}
            subtitulo="Precios idénticos a la tienda"
            icono="💵"
            color="amarillo"
          />
          <KpiCard
            titulo="Modelos Faltantes"
            valor={reporte?.totalModelosFaltantes ?? 0}
            subtitulo="Ofertas activas no indexadas"
            icono="🔍"
            color={reporte && reporte.totalModelosFaltantes > 0 ? "naranja" : "verde"}
          />
          <KpiCard
            titulo="Quiebres Detectados"
            valor={reporte?.totalQuiebresStock ?? 0}
            subtitulo="Agotados en tienda real"
            icono="⚠️"
            color={reporte && reporte.totalQuiebresStock > 0 ? "rojo" : "verde"}
          />
        </section>

        {/* Matriz de Monitoreo de Tiendas */}
        <section>
          <MatrizTiendas
            tiendas={reporte?.metricasPorTienda ?? []}
            tiendaAuditando={tiendaAuditando}
            onAuditarTienda={handleAuditarTienda}
          />
        </section>

        {/* Tabla de Discrepancias y Quiebres */}
        <section>
          <TablaDiscrepancias
            discrepancias={reporte?.discrepanciasRecientes ?? []}
          />
        </section>
      </main>
    </div>
  );
}
