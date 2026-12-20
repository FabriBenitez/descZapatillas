"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import Link from "next/link";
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

        <section id="ofertas" aria-labelledby="titulo-destacadas" className="scroll-mt-20 py-10 sm:py-14">
          <div className="contenedor">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div>
                <h2 id="titulo-destacadas" className="titulo-seccion text-2xl text-tinta sm:text-[2rem]">
                  Los descuentos más grandes de hoy
                </h2>
                <p className="mt-1.5 text-[0.9375rem] text-muted">
                  Con stock y talles confirmados en la tienda.
                </p>
              </div>
              <Link
                href="/comparador"
                className="hidden text-[0.9375rem] font-semibold text-tinta underline decoration-linea-fuerte underline-offset-4 transition-colors hover:decoration-tinta sm:inline"
              >
                Ver las {cantidadProductos.toLocaleString("es-AR")} ofertas
              </Link>
            </div>

            <nav aria-label="Filtros rápidos" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sin-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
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

            <div className="mt-10 flex justify-center">
              <Link href="/comparador" className="boton boton--primario w-full rounded-full px-8 sm:w-auto">
                Ver las {cantidadProductos.toLocaleString("es-AR")} ofertas
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
