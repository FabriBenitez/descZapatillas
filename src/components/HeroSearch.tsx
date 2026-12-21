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

// Cada letra de "MENOS" es un sticker recortado: colores e inclinaciones fijas (nada aleatorio)
const LETRAS_MENOS = [
  { letra: "M", fondo: "bg-coral text-tinta", giro: "-rotate-6" },
  { letra: "E", fondo: "bg-white text-petroleo", giro: "rotate-3" },
  { letra: "N", fondo: "bg-cereza text-white", giro: "-rotate-2" },
  { letra: "O", fondo: "bg-white text-cereza", giro: "rotate-6" },
  { letra: "S", fondo: "bg-coral text-tinta", giro: "-rotate-3" },
];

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
    <section className="grano relative overflow-hidden bg-hero text-white">
      <div className="contenedor relative grid items-center gap-10 pb-14 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12 lg:pb-20 lg:pt-16">
        <div className="relative z-10 min-w-0">
          <p className="sticker numeros -rotate-2 bg-coral text-sm text-tinta">
            {`${cantidadProductos.toLocaleString("es-AR")} ofertas hoy`}
          </p>

          <h1 className="titulo-display mt-5 text-[clamp(3.5rem,17vw,7rem)] lg:text-[clamp(5.75rem,8.4vw,8.5rem)]">
            <span className="block">Pisá fuerte,</span>
            <span className="block">
              pagá{" "}
              <span className="letras-recortadas align-top" aria-label="menos">
                {LETRAS_MENOS.map(({ letra, fondo, giro }, i) => (
                  <span key={i} aria-hidden="true" className={`${fondo} ${giro}`}>
                    {letra}
                  </span>
                ))}
              </span>
            </span>
          </h1>

          <p className="mt-6 max-w-[46ch] text-base text-white/85 sm:text-lg">
            Juntamos las zapatillas y botines en oferta de {cantidadMarcas} marcas y {cantidadTiendas} tiendas
            oficiales. Buscá tu modelo, elegí tu talle y mirá dónde está más barato.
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
                className="campo h-14 rounded-full border-2 border-tinta bg-superficie pl-12 pr-10 text-base"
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
            <button type="submit" className="boton boton--oferta h-14 shrink-0 border-tinta px-6 sm:px-8">
              Buscar
            </button>
          </form>

          <div className="mt-3 flex max-w-xl items-center gap-x-1 overflow-x-auto sin-scrollbar text-[0.9375rem]">
            <span className="shrink-0 pr-1 text-white/70">Lo más buscado:</span>
            {busquedasSugeridas.map((sugerencia) => (
              <button
                key={sugerencia}
                type="button"
                onClick={() => buscarSugerencia(sugerencia)}
                className="shrink-0 rounded-md px-1.5 py-1 font-semibold text-white underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-coral"
              >
                {sugerencia}
              </button>
            ))}
          </div>

          {irConFiltroDirecto && (
            <div className="mt-8 max-w-xl">
              <p id="talle-hero" className="font-bold text-white">
                ¿Qué talle usás?
              </p>
              <div role="group" aria-labelledby="talle-hero" className="mt-2.5 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                {TALLES_HERO.map((talle) => (
                  <button
                    key={talle}
                    type="button"
                    onClick={() => irConFiltroDirecto("talle", talle)}
                    className="talle border-white/35 bg-white/10 text-white hover:border-white hover:bg-white hover:text-tinta"
                    aria-label={`Ver ofertas en talle ${talle}`}
                  >
                    {talle}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative mx-auto w-full max-w-[440px] lg:mx-0">
          {/* Mascota con globo de diálogo */}
          <div className="pointer-events-none absolute -top-6 right-0 z-20 flex w-40 flex-col items-end sm:-top-10 sm:w-52 xl:-right-6">
            <p className="globo rotate-2 text-sm sm:text-base">¡Yo busco, vos ahorrás!</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/mascota-default.png"
              alt="Mascota de Pisando Ofertas: una caja de zapatillas con zapatillas puestas"
              width={208}
              height={213}
              className="mascota-sticker mt-3 h-auto w-32 -rotate-6 sm:w-44"
            />
          </div>

          {ofertaDestacada && (
            <Link
              href={`/producto/${ofertaDestacada.id}`}
              prefetch={false}
              className="group relative mt-40 block rotate-[-2deg] rounded-[26px] border-2 border-tinta bg-superficie text-tinta shadow-[0_3px_0_rgba(16,39,42,0.35),0_22px_40px_rgba(0,30,34,0.35)] transition-transform duration-300 ease-[var(--ease-salida)] hover:rotate-0 motion-reduce:transition-none sm:mt-44"
            >
              <span className="cinta -top-3 left-8 -rotate-6" aria-hidden="true" />
              <span className="cinta cinta--clara -top-2 right-10 rotate-[8deg]" aria-hidden="true" />

              <div className="relative m-3 aspect-[4/3] overflow-hidden rounded-[18px] bg-hundido">
                <ProductImage
                  src={ofertaDestacada.imageUrl}
                  alt={ofertaDestacada.name}
                  priority
                  sizes="(max-width: 1024px) 90vw, 440px"
                  className="object-contain p-4 mix-blend-multiply"
                />
                <span className="tag-descuento absolute left-3 top-3 text-xl">
                  −{formatearPorcentaje(ofertaDestacada.discount)}
                </span>
              </div>

              <div className="px-5 pb-5 pt-1">
                <div className="flex items-center justify-between gap-3">
                  <p className="titulo-seccion text-lg text-cereza">El descuentazo del día</p>
                  <StoreLogo storeName={ofertaDestacada.storeName} />
                </div>
                <h2 className="mt-1.5 line-clamp-2 text-lg font-semibold leading-snug tracking-normal">
                  {ofertaDestacada.name}
                </h2>
                <div className="numeros mt-3 flex flex-wrap items-baseline gap-x-2.5">
                  <p className="text-3xl font-black leading-none tracking-tight">
                    {formatearPrecio(ofertaDestacada.price)}
                  </p>
                  <p className="text-[0.9375rem] text-muted line-through">
                    {formatearPrecio(ofertaDestacada.listPrice)}
                  </p>
                </div>
                <p className="numeros mt-1.5 font-bold text-petroleo">
                  Ahorrás {formatearPrecio(calcularAhorro(ofertaDestacada))}
                </p>
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
