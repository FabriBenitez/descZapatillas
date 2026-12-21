"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import Link from "next/link";
import { Ticker } from "@/components/Ticker";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HeroSearch } from "@/components/HeroSearch";
import { ProductList } from "@/components/ProductList";
import type { Producto } from "@/types/producto";

interface ComparadorHomeProps {
  productosDestacados: Producto[];
  cantidadProductos: number;
  cantidadMarcas: number;
  cantidadTiendas: number;
}

const ATAJOS_RAPIDOS = [
  { label: "50% o más", param: "descuento", val: "50" },
  { label: "40% o más", param: "descuento", val: "40" },
  { label: "Zapatillas", param: "categoria", val: "Zapatillas" },
  { label: "Botines", param: "categoria", val: "Botines" },
  { label: "Nike", param: "marca", val: "Nike" },
  { label: "Adidas", param: "marca", val: "Adidas" },
  { label: "Puma", param: "marca", val: "Puma" },
  { label: "New Balance", param: "marca", val: "New Balance" },
  { label: "Vans", param: "marca", val: "Vans" },
  { label: "Topper", param: "marca", val: "Topper" },
];

export function ComparadorHome({
  productosDestacados,
  cantidadProductos,
  cantidadMarcas,
  cantidadTiendas,
}: ComparadorHomeProps) {
  const router = useRouter();
  const [terminoBusqueda, setTerminoBusqueda] = useState("");

  const ofertaDestacada = productosDestacados[0] ?? null;

  function irAPaginaComparador(terminoOverride?: string) {
    const parametros = new URLSearchParams();
    const valorFinal = typeof terminoOverride === "string" ? terminoOverride : terminoBusqueda;

    if (valorFinal.trim()) {
      parametros.set("q", valorFinal.trim());
    }

    if (typeof window !== "undefined") {
      sessionStorage.removeItem("comparadorState");
    }

    router.push(`/comparador${parametros.toString() ? `?${parametros}` : ""}`);
  }

  function irConFiltroDirecto(param: string, valor: string) {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("comparadorState");
    }
    const parametros = new URLSearchParams();
    parametros.set(param, valor);
    router.push(`/comparador?${parametros.toString()}`);
  }

  return (
    <>
      <Header
        terminoBusqueda={terminoBusqueda}
        alCambiarBusqueda={setTerminoBusqueda}
        alEnviarBusqueda={irAPaginaComparador}
        ocultarBuscador={true}
      />

      <main id="contenido" className="flex-1">
        <HeroSearch
          terminoBusqueda={terminoBusqueda}
          alCambiarBusqueda={setTerminoBusqueda}
          alEnviarBusqueda={irAPaginaComparador}
          irConFiltroDirecto={irConFiltroDirecto}
          cantidadProductos={cantidadProductos}
          cantidadMarcas={cantidadMarcas}
          cantidadTiendas={cantidadTiendas}
          ofertaDestacada={ofertaDestacada}
        />

        <div className="relative z-10">
          <Ticker
            frases={[
              "Zapatillas",
              "Botines",
              `${cantidadTiendas} tiendas oficiales`,
              "Talles confirmados",
              "Precios de todos los días",
              `${cantidadMarcas} marcas`,
            ]}
          />
        </div>

        {/* ¿Qué buscás? Dos accesos grandes tipo afiche */}
        <section aria-labelledby="titulo-categorias" className="pt-16 sm:pt-20">
          <div className="contenedor">
            <h2 id="titulo-categorias" className="titulo-seccion text-4xl text-tinta sm:text-6xl">
              ¿Qué andás buscando?
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => irConFiltroDirecto("categoria", "Zapatillas")}
                className="@container grano group relative flex min-h-48 flex-col justify-between overflow-hidden rounded-[26px] border-2 border-tinta bg-petroleo p-6 text-left text-white transition-transform duration-200 ease-[var(--ease-salida)] active:scale-[0.98] sm:min-h-64 sm:p-8"
              >
                <span className="titulo-display text-[min(19cqi,6rem)]">Zapatillas</span>
                <span className="relative z-10 inline-flex items-center gap-2 font-bold">
                  Ver ofertas
                  <span className="sticker border-2 bg-coral px-2 py-0 text-tinta">→</span>
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/img/mascota-flecha.png"
                  alt=""
                  width={180}
                  height={184}
                  className="mascota-sticker absolute -bottom-6 right-4 w-28 rotate-6 transition-transform duration-300 ease-[var(--ease-salida)] group-hover:-translate-y-2 motion-reduce:transition-none sm:w-40"
                />
              </button>
              <button
                type="button"
                onClick={() => irConFiltroDirecto("categoria", "Botines")}
                className="@container grano group relative flex min-h-48 flex-col justify-between overflow-hidden rounded-[26px] border-2 border-tinta bg-cereza p-6 text-left text-white transition-transform duration-200 ease-[var(--ease-salida)] active:scale-[0.98] sm:min-h-64 sm:p-8"
              >
                <span className="titulo-display text-[min(19cqi,6rem)]">Botines</span>
                <span className="relative z-10 inline-flex items-center gap-2 font-bold">
                  Ver ofertas
                  <span className="sticker border-2 bg-coral px-2 py-0 text-tinta">→</span>
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/img/mascota-buscando.png"
                  alt=""
                  width={180}
                  height={185}
                  className="mascota-sticker absolute -bottom-6 right-4 w-28 -rotate-6 transition-transform duration-300 ease-[var(--ease-salida)] group-hover:-translate-y-2 motion-reduce:transition-none sm:w-40"
                />
              </button>
            </div>
          </div>
        </section>

        <section id="ofertas" aria-labelledby="titulo-destacadas" className="scroll-mt-20 py-14 sm:py-20">
          <div className="contenedor">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div>
                <p className="sticker rotate-2 bg-cereza text-sm text-white">Actualizado hoy</p>
                <h2 id="titulo-destacadas" className="titulo-seccion mt-3 text-4xl text-tinta sm:text-6xl">
                  Los descuentos más zarpados
                </h2>
              </div>
              <Link
                href="/comparador"
                className="hidden font-bold text-tinta underline decoration-coral decoration-2 underline-offset-4 sm:inline"
              >
                Ver las {cantidadProductos.toLocaleString("es-AR")} ofertas
              </Link>
            </div>

            <nav aria-label="Filtros rápidos" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sin-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
              {ATAJOS_RAPIDOS.map((atajo) => (
                <button
                  key={`${atajo.param}-${atajo.val}`}
                  type="button"
                  onClick={() => irConFiltroDirecto(atajo.param, atajo.val)}
                  className="chip"
                >
                  {atajo.label}
                </button>
              ))}
            </nav>

            <div className="mt-6">
              <ProductList productos={productosDestacados} cantidadPrioritaria={4} />
            </div>
          </div>
        </section>

        {/* Banda final con la mascota */}
        <section className="grano relative overflow-hidden bg-cereza text-white">
          <div className="contenedor flex flex-col items-start gap-6 py-14 sm:flex-row sm:items-center sm:justify-between sm:py-16">
            <div className="relative z-10">
              <h2 className="titulo-display text-5xl sm:text-7xl">
                Hay {cantidadProductos.toLocaleString("es-AR")} ofertas
                <br />
                esperándote
              </h2>
              <Link href="/comparador" className="boton boton--oferta mt-6 h-13 border-tinta px-8 text-base">
                Ver todas las ofertas
              </Link>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/mascota-default.png"
              alt=""
              width={220}
              height={225}
              className="mascota-sticker w-36 self-end rotate-6 sm:w-52"
            />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
