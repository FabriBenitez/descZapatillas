"use client";

import { useRef, useState } from "react";

import { ProductCard } from "@/components/ProductCard";
import { ProductListSkeleton } from "@/components/ProductSkeleton";
import type { Producto } from "@/types/producto";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";

interface ProductListProps {
  titulo?: string;
  descripcion?: string;
  productos: Producto[];
  mensajeVacio?: string;
  cantidadPrioritaria?: number;
  vista?: "grid" | "lista";
  cargando?: boolean;
  alLimpiarFiltros?: () => void;
}

const ITEMS_PER_PAGE = 48;

export const CLASES_GRILLA =
  "grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5";

export function ProductList({
  titulo,
  descripcion,
  productos,
  mensajeVacio = "No encontramos productos para esa combinación de búsqueda y filtros.",
  cantidadPrioritaria = 0,
  vista = "grid",
  cargando = false,
  alLimpiarFiltros,
}: ProductListProps) {
  const [limite, setLimite] = useState(ITEMS_PER_PAGE);
  const [prevProductos, setPrevProductos] = useState(productos);

  if (productos !== prevProductos) {
    setPrevProductos(productos);
    setLimite(ITEMS_PER_PAGE);
  }

  const triggerRef = useRef<HTMLDivElement>(null);

  useIntersectionObserver(triggerRef, { rootMargin: "600px" }, (isIntersecting) => {
    if (isIntersecting) {
      setLimite((prev) => (prev < productos.length ? prev + ITEMS_PER_PAGE : prev));
    }
  });

  const productosVisibles = productos.slice(0, limite);
  const tieneMas = limite < productos.length;

  const maxDescuento = productosVisibles.length
    ? Math.max(...productosVisibles.map((p) => p.discount))
    : 0;
  const idMejorOferta =
    maxDescuento > 40 ? productosVisibles.find((p) => p.discount === maxDescuento)?.id : null;

  return (
    <section className="flex flex-col gap-5">
      {titulo || descripcion ? (
        <div>
          {titulo ? <h2 className="titulo-seccion text-2xl text-tinta sm:text-[2rem]">{titulo}</h2> : null}
          {descripcion ? <p className="mt-1.5 text-[0.9375rem] text-muted">{descripcion}</p> : null}
        </div>
      ) : null}

      {cargando ? (
        <div aria-busy="true" aria-live="polite">
          <div className="mb-5 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/mascota-buscando.png" alt="" width={64} height={66} className="mascota-sticker h-16 w-16 -rotate-6" />
            <p className="globo globo--izq text-sm">Buscando ofertas…</p>
          </div>
          <ProductListSkeleton cantidad={8} vista={vista} />
        </div>
      ) : productos.length > 0 ? (
        <>
          <div className={vista === "lista" ? "grid gap-2.5 sm:gap-3" : CLASES_GRILLA}>
            {productosVisibles.map((producto, indice) => (
              <ProductCard
                key={producto.id}
                producto={producto}
                prioridadImagen={indice < cantidadPrioritaria}
                vista={vista}
                esMejorOferta={producto.id === idMejorOferta}
              />
            ))}
          </div>

          {tieneMas && (
            <div ref={triggerRef} className="flex items-center justify-center gap-3 py-8 text-[0.9375rem] font-semibold text-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/mascota-buscando.png" alt="" width={44} height={45} className="h-11 w-11" />
              Cargando más ofertas…
            </div>
          )}
        </>
      ) : (
        <div className="panel flex flex-col items-center px-6 py-12 text-center sm:py-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/mascota-triste.png"
            alt=""
            width={120}
            height={123}
            className="mascota-sticker h-28 w-28 object-contain"
          />
          <p className="titulo-seccion mt-4 text-3xl text-tinta">Nada por acá</p>
          <p className="mt-2 max-w-md text-[0.9375rem] text-muted">{mensajeVacio}</p>
          {alLimpiarFiltros && (
            <button type="button" onClick={alLimpiarFiltros} className="boton boton--primario mt-6 rounded-full">
              Quitar todos los filtros
            </button>
          )}
        </div>
      )}
    </section>
  );
}
