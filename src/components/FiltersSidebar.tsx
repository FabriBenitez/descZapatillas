"use client";

import { type ReactNode, useState, useEffect } from "react";

import type { OpcionesFiltros } from "@/lib/comparador";
import type { FiltrosProductos, OrdenProductos } from "@/types/producto";
import { IconoCerrar } from "@/components/Header";
import { SortSelect } from "@/components/SortSelect";

interface FiltersSidebarProps {
  filtros: FiltrosProductos;
  opciones: OpcionesFiltros;
  totalResultados?: number;
  totalProductos?: never;
  estaActualizando: boolean;
  alCambiarFiltro: (
    nombre: keyof FiltrosProductos,
    valor: string | boolean,
  ) => void;
  alLimpiarFiltros: () => void;
  ordenSeleccionado: OrdenProductos;
  alCambiarOrden: (valor: OrdenProductos) => void;
}

interface GrupoSelectProps {
  id: keyof FiltrosProductos;
  etiqueta: string;
  valor: string;
  opciones: string[];
  placeholder: string;
  alCambiarFiltro: (
    nombre: keyof FiltrosProductos,
    valor: string | boolean,
  ) => void;
}

const MARCAS_DESTACADAS = [
  "Nike",
  "Adidas",
  "Puma",
  "New Balance",
  "Vans",
  "Topper",
  "Asics",
  "Converse",
];

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
      className={`h-4 w-4 transition-transform duration-200 ease-[var(--ease-salida)] ${className ?? ""}`}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
    </svg>
  );
}

function GrupoSelect({
  id,
  etiqueta,
  valor,
  opciones,
  placeholder,
  alCambiarFiltro,
}: GrupoSelectProps) {
  return (
    <label className="grid gap-1.5 text-sm text-muted">
      <span>{etiqueta}</span>
      <select
        value={valor}
        onChange={(evento) => alCambiarFiltro(id, evento.target.value)}
        className={`campo text-[0.9375rem] ${valor ? "border-tinta font-semibold" : ""}`}
      >
        <option value="">{placeholder}</option>
        {opciones.map((opcion) => (
          <option key={opcion} value={opcion}>
            {opcion}
          </option>
        ))}
      </select>
    </label>
  );
}

function GrupoPlegable({
  titulo,
  resumen,
  children,
  abiertoInicial = true,
}: {
  titulo: string;
  resumen?: string;
  children: ReactNode;
  abiertoInicial?: boolean;
}) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const id = `grupo-${titulo.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <section className="border-t border-linea py-4 first:border-t-0 first:pt-0">
      <button
        type="button"
        className="flex min-h-8 w-full items-center justify-between gap-3 text-left"
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => setAbierto((valorActual) => !valorActual)}
      >
        <span className="text-[0.9375rem] font-semibold text-tinta">{titulo}</span>
        <span className="flex min-w-0 items-center gap-2">
          {resumen && (
            <span className="truncate text-sm font-medium text-oferta-texto">{resumen}</span>
          )}
          <ChevronIcon className={`shrink-0 text-muted ${abierto ? "rotate-180" : ""}`} />
        </span>
      </button>
      <div id={id} hidden={!abierto} className="mt-3 grid gap-3">
        {children}
      </div>
    </section>
  );
}

export function FiltersSidebar({
  filtros,
  opciones,
  totalResultados,
  alCambiarFiltro,
  alLimpiarFiltros,
  ordenSeleccionado,
  alCambiarOrden,
}: FiltersSidebarProps) {
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  // Bloquear scroll de fondo y cerrar con Escape cuando la hoja mobile está abierta
  useEffect(() => {
    if (!filtrosAbiertos) return;
    document.body.style.overflow = "hidden";
    const alPresionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setFiltrosAbiertos(false);
    };
    window.addEventListener("keydown", alPresionarTecla);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", alPresionarTecla);
    };
  }, [filtrosAbiertos]);

  const cantidadFiltrosActivos = Object.entries(filtros).filter(
    ([key, value]) => key !== "soloStock" && value !== "" && value !== false,
  ).length;

  const marcasPopularesDisponibles = MARCAS_DESTACADAS.filter((m) =>
    opciones.marcas.includes(m),
  );

  const contenidoFiltros = (
    <div>
      <GrupoPlegable titulo="Categoría" resumen={filtros.categoria || undefined}>
        <div className="grid grid-cols-2 gap-2">
          {["Zapatillas", "Botines"].map((cat) => {
            const activa = filtros.categoria === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={activa}
                onClick={() => alCambiarFiltro("categoria", activa ? "" : cat)}
                className="talle min-h-11 text-[0.9375rem]"
              >
                {cat}
              </button>
            );
          })}
        </div>
      </GrupoPlegable>

      <GrupoPlegable titulo="Talle" resumen={filtros.talle || undefined}>
        <div className="grid max-h-56 grid-cols-5 gap-1.5 overflow-y-auto p-0.5 sm:grid-cols-4">
          {opciones.talles.map((talle) => {
            const activo = filtros.talle === talle;
            return (
              <button
                key={talle}
                type="button"
                aria-pressed={activo}
                onClick={() => alCambiarFiltro("talle", activo ? "" : talle)}
                className="talle min-w-0 text-sm"
              >
                {talle}
              </button>
            );
          })}
        </div>
      </GrupoPlegable>

      <GrupoPlegable titulo="Descuento" resumen={filtros.descuentoMinimo ? `${filtros.descuentoMinimo}% o más` : undefined}>
        <div className="grid grid-cols-2 gap-2">
          {["50", "40", "30", "20"].map((valor) => {
            const activo = filtros.descuentoMinimo === valor;
            return (
              <button
                key={valor}
                type="button"
                aria-pressed={activo}
                onClick={() => alCambiarFiltro("descuentoMinimo", activo ? "" : valor)}
                className="talle min-h-11 text-[0.9375rem]"
              >
                {valor}% o más
              </button>
            );
          })}
        </div>
      </GrupoPlegable>

      <GrupoPlegable titulo="Marca y tienda" resumen={filtros.marca || filtros.tienda || undefined}>
        {marcasPopularesDisponibles.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {marcasPopularesDisponibles.map((marca) => {
              const activa = filtros.marca === marca;
              return (
                <button
                  key={marca}
                  type="button"
                  aria-pressed={activa}
                  onClick={() => alCambiarFiltro("marca", activa ? "" : marca)}
                  className="chip h-9 px-3 text-sm"
                >
                  {marca}
                </button>
              );
            })}
          </div>
        )}
        <GrupoSelect
          id="marca"
          etiqueta="Otras marcas"
          valor={filtros.marca}
          opciones={opciones.marcas}
          placeholder="Todas las marcas"
          alCambiarFiltro={alCambiarFiltro}
        />
        <GrupoSelect
          id="tienda"
          etiqueta="Tienda"
          valor={filtros.tienda}
          opciones={opciones.tiendas}
          placeholder="Todas las tiendas"
          alCambiarFiltro={alCambiarFiltro}
        />
      </GrupoPlegable>

      <GrupoPlegable titulo="Precio">
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1.5 text-sm text-muted">
            <span>Desde</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={filtros.precioMinimo}
              onChange={(evento) => alCambiarFiltro("precioMinimo", evento.target.value)}
              placeholder="$ 0"
              className="campo numeros"
            />
          </label>
          <label className="grid gap-1.5 text-sm text-muted">
            <span>Hasta</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={filtros.precioMaximo}
              onChange={(evento) => alCambiarFiltro("precioMaximo", evento.target.value)}
              placeholder="Sin límite"
              className="campo numeros"
            />
          </label>
        </div>
      </GrupoPlegable>

      <GrupoPlegable titulo="Género" resumen={filtros.genero || undefined}>
        <GrupoSelect
          id="genero"
          etiqueta="Para"
          valor={filtros.genero}
          opciones={opciones.generos}
          placeholder="Cualquier género"
          alCambiarFiltro={alCambiarFiltro}
        />
      </GrupoPlegable>
    </div>
  );

  const chipsRapidos = [
    { label: "Zapatillas", key: "categoria" as const, val: "Zapatillas" },
    { label: "Botines", key: "categoria" as const, val: "Botines" },
    { label: "50% o más", key: "descuentoMinimo" as const, val: "50" },
    { label: "40% o más", key: "descuentoMinimo" as const, val: "40" },
    { label: "Nike", key: "marca" as const, val: "Nike" },
    { label: "Adidas", key: "marca" as const, val: "Adidas" },
    { label: "Puma", key: "marca" as const, val: "Puma" },
    { label: "New Balance", key: "marca" as const, val: "New Balance" },
  ];

  return (
    <aside aria-label="Filtros" className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto sin-scrollbar">
      {/* Barra mobile / tablet */}
      <div className="space-y-3 lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`boton h-11 shrink-0 max-[359px]:px-3 ${cantidadFiltrosActivos > 0 ? "boton--primario" : "boton--borde"}`}
            onClick={() => setFiltrosAbiertos(true)}
            aria-haspopup="dialog"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
            <span>Filtros</span>
            {cantidadFiltrosActivos > 0 && (
              <span className="numeros inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-oferta px-1 text-xs font-bold text-tinta">
                {cantidadFiltrosActivos}
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <SortSelect valor={ordenSeleccionado} alCambiar={alCambiarOrden} ocultarEtiqueta />
          </div>
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sin-scrollbar sm:-mx-6 sm:px-6">
          {chipsRapidos.map((chip) => {
            const activo = filtros[chip.key] === chip.val;
            return (
              <button
                key={`${chip.key}-${chip.val}`}
                type="button"
                aria-pressed={activo}
                onClick={() => alCambiarFiltro(chip.key, activo ? "" : chip.val)}
                className="chip"
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hoja inferior mobile */}
      {filtrosAbiertos && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end lg:hidden">
          <div
            className="animar-fondo absolute inset-0 bg-tinta/50"
            onClick={() => setFiltrosAbiertos(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-filtros-mobile"
            className="animar-hoja relative flex max-h-[88vh] flex-col rounded-t-2xl bg-superficie pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex items-center justify-between border-b border-linea px-5 py-3">
              <h2 id="titulo-filtros-mobile" className="text-lg font-semibold tracking-normal text-tinta">
                Filtros
              </h2>
              <button
                type="button"
                onClick={() => setFiltrosAbiertos(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-tinta hover:bg-hundido"
                aria-label="Cerrar filtros"
              >
                <IconoCerrar className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">{contenidoFiltros}</div>

            <div className="grid grid-cols-[auto_1fr] gap-2 border-t border-linea p-4">
              <button type="button" onClick={alLimpiarFiltros} className="boton boton--borde">
                Limpiar
              </button>
              <button type="button" onClick={() => setFiltrosAbiertos(false)} className="boton boton--primario">
                {typeof totalResultados === "number"
                  ? `Ver ${totalResultados.toLocaleString("es-AR")} ofertas`
                  : "Ver ofertas"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar desktop */}
      <div className="hidden lg:block">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-normal text-tinta">Filtros</h2>
          {cantidadFiltrosActivos > 0 && (
            <button
              type="button"
              className="text-sm font-semibold text-tinta underline decoration-linea-fuerte underline-offset-4 hover:decoration-tinta"
              onClick={alLimpiarFiltros}
            >
              Limpiar todo
            </button>
          )}
        </div>
        {contenidoFiltros}
      </div>
    </aside>
  );
}
