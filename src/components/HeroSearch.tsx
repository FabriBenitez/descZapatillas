"use client";

import Link from "next/link";

import { IconoLupa, IconoCerrar } from "@/components/Header";
import { ProductImage } from "@/components/ProductImage";
import { StoreLogo } from "@/components/StoreLogo";
import {
  calcularAhorro,
  formatearPorcentaje,
  formatearPrecio,
} from "@/lib/formato";
import type { Producto } from "@/types/producto";

interface HeroSearchProps {
  terminoBusqueda: string;
  alCambiarBusqueda: (valor: string) => void;
  alEnviarBusqueda: (terminoOverride?: string) => void;
  irConFiltroDirecto?: (param: string, valor: string) => void;
  cantidadProductos: number;
  cantidadMarcas: number;
  cantidadTiendas: number;
  ofertaDestacada: Producto | null;
}

const busquedasSugeridas = ["Air Force", "Samba", "Campus", "Dunk", "Suede", "Gel", "574"];
const TALLES_HERO = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];

export function HeroSearch({
  terminoBusqueda,
  alCambiarBusqueda,
  alEnviarBusqueda,
  irConFiltroDirecto,
  cantidadProductos,
  cantidadMarcas,
  cantidadTiendas,
  ofertaDestacada,
}: HeroSearchProps) {
  function buscarSugerencia(valor: string) {
    alCambiarBusqueda(valor);
    alEnviarBusqueda(valor);
  }

  return (
    <section className="border-b border-linea bg-superficie">
      <div className="contenedor grid items-center gap-10 py-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16 lg:py-16">
        <div className="min-w-0">
          <h1 className="titulo-display max-w-[16ch] text-[2.375rem] text-tinta sm:text-6xl lg:text-[4rem]">
            Zapatillas y botines en oferta, en un solo lugar.
          </h1>

          <p className="mt-4 max-w-[52ch] text-base text-muted sm:mt-5 sm:text-lg">
            Revisamos todos los días{" "}
            <strong className="numeros font-semibold text-tinta">
              {cantidadProductos.toLocaleString("es-AR")} ofertas
            </strong>{" "}
            de {cantidadMarcas} marcas en {cantidadTiendas} tiendas oficiales de Argentina. Elegí tu talle y
            mirá dónde está más barato.
          </p>

          <form
            role="search"
            onSubmit={(evento) => {
              evento.preventDefault();
              alEnviarBusqueda();
            }}
            className="mt-7 flex max-w-xl items-stretch gap-2"
          >
            <label htmlFor="busqueda-hero" className="sr-only">
              Buscar zapatillas
            </label>
            <div className="relative min-w-0 flex-1">
              <IconoLupa className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <input
                id="busqueda-hero"
                type="search"
                name="q"
                autoComplete="off"
                enterKeyHint="search"
                value={terminoBusqueda}
                onChange={(evento) => alCambiarBusqueda(evento.target.value)}
                placeholder="Samba, Air Force…"
                className="campo h-13 rounded-full bg-papel pl-12 pr-10 text-base sm:h-14"
              />
              {terminoBusqueda && (
                <button
                  type="button"
                  onClick={() => alCambiarBusqueda("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-hundido hover:text-tinta"
                >
                  <IconoCerrar className="h-4 w-4" />
                </button>
              )}
            </div>
            <button type="submit" className="boton boton--primario h-13 shrink-0 rounded-full px-6 sm:h-14 sm:px-8">
              Buscar
            </button>
          </form>

          <div className="mt-3 flex max-w-xl items-center gap-x-1 gap-y-1 overflow-x-auto sin-scrollbar text-[0.9375rem]">
            <span className="shrink-0 pr-1 text-muted">Lo más buscado:</span>
            {busquedasSugeridas.map((sugerencia) => (
              <button
                key={sugerencia}
                type="button"
                onClick={() => buscarSugerencia(sugerencia)}
                className="shrink-0 rounded-md px-1.5 py-1 font-medium text-tinta underline decoration-linea-fuerte underline-offset-4 transition-colors hover:decoration-tinta"
              >
                {sugerencia}
              </button>
            ))}
          </div>

          {irConFiltroDirecto && (
            <div className="mt-8 max-w-xl">
              <p id="talle-hero" className="text-[0.9375rem] font-semibold text-tinta">
                ¿Qué talle usás?
              </p>
              <div
                role="group"
                aria-labelledby="talle-hero"
                className="mt-2.5 grid grid-cols-5 gap-1.5 sm:grid-cols-10"
              >
                {TALLES_HERO.map((talle) => (
                  <button
                    key={talle}
                    type="button"
                    onClick={() => irConFiltroDirecto("talle", talle)}
                    className="talle"
                    aria-label={`Ver ofertas en talle ${talle}`}
                  >
                    {talle}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {ofertaDestacada && (
          <Link
            href={`/producto/${ofertaDestacada.id}`}
            prefetch={false}
            className="group block min-w-0 overflow-hidden rounded-2xl border border-linea bg-papel transition-colors hover:border-linea-fuerte"
          >
            <div className="flex items-center justify-between gap-3 px-5 pt-4">
              <p className="text-[0.9375rem] font-semibold text-tinta">El mayor descuento de hoy</p>
              <StoreLogo storeName={ofertaDestacada.storeName} />
            </div>

            <div className="relative mx-5 mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-superficie">
              <ProductImage
                src={ofertaDestacada.imageUrl}
                alt={ofertaDestacada.name}
                priority
                sizes="(max-width: 1024px) 90vw, 400px"
                className="object-contain p-4 mix-blend-multiply transition-transform duration-500 ease-[var(--ease-salida)] group-hover:scale-[1.03] motion-reduce:transition-none"
              />
              <span className="tag-descuento absolute left-3 top-3 text-base">
                −{formatearPorcentaje(ofertaDestacada.discount)}
              </span>
            </div>

            <div className="p-5">
              <p className="text-sm text-muted">{ofertaDestacada.brand}</p>
              <h2 className="mt-0.5 line-clamp-2 text-lg font-semibold leading-snug tracking-normal text-tinta">
                {ofertaDestacada.name}
              </h2>
              <div className="numeros mt-3 flex flex-wrap items-baseline gap-x-2.5">
                <p className="text-[1.75rem] font-extrabold leading-none tracking-tight text-tinta">
                  {formatearPrecio(ofertaDestacada.price)}
                </p>
                <p className="text-[0.9375rem] text-muted line-through">
                  {formatearPrecio(ofertaDestacada.listPrice)}
                </p>
              </div>
              <p className="numeros mt-1.5 text-[0.9375rem] font-semibold text-verde">
                Ahorrás {formatearPrecio(calcularAhorro(ofertaDestacada))}
              </p>
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}
