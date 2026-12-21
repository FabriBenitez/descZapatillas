import Link from "next/link";

import { ProductImage } from "@/components/ProductImage";
import { StoreLogo } from "@/components/StoreLogo";
import {
  calcularAhorro,
  formatearPorcentaje,
  formatearPrecio,
} from "@/lib/formato";
import type { Producto } from "@/types/producto";

interface ProductCardProps {
  producto: Producto;
  prioridadImagen?: boolean;
  vista?: "grid" | "lista";
  esMejorOferta?: boolean;
}

function TallesResumen({ producto }: { producto: Producto }) {
  const talles = producto.sizes ?? [];
  const ultimoTalle = talles.length === 1 ? talles[0] : talles.length === 0 ? producto.size : null;

  if (ultimoTalle) {
    return (
      <span className="inline-flex items-center rounded-full bg-oferta-suave px-2 py-0.5 text-xs font-bold text-cereza">
        Queda talle {ultimoTalle}
      </span>
    );
  }

  if (talles.length > 1) {
    return (
      <span className="numeros truncate text-muted">
        Talles {talles.slice(0, 4).join(" · ")}
        {talles.length > 4 ? ` +${talles.length - 4}` : ""}
      </span>
    );
  }

  return <span className="text-muted">Talles en la tienda</span>;
}

export function ProductCard({
  producto,
  prioridadImagen = false,
  vista = "grid",
  esMejorOferta = false,
}: ProductCardProps) {
  const esLista = vista === "lista";

  const hrefProducto = producto.isFresh
    ? `/producto/${producto.id}?f=${encodeURIComponent(JSON.stringify(producto))}`
    : `/producto/${producto.id}`;

  return (
    <Link
      href={hrefProducto}
      prefetch={false}
      className={`group relative flex h-full min-w-0 overflow-hidden rounded-[20px] border-2 border-tinta bg-superficie transition-[transform,box-shadow] duration-200 ease-[var(--ease-salida)] hover:-translate-y-1 hover:shadow-[0_3px_0_var(--color-tinta)] motion-reduce:transition-none ${
        esMejorOferta ? "ring-4 ring-coral/60" : ""
      } ${esLista ? "flex-row" : "flex-col"}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-hundido ${
          esLista ? "w-32 border-r-2 border-tinta sm:w-52" : "aspect-square w-full border-b-2 border-tinta"
        }`}
      >
        <ProductImage
          src={producto.imageUrl}
          alt={producto.name}
          priority={prioridadImagen}
          sizes={
            esLista
              ? "(max-width: 640px) 128px, 208px"
              : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          }
          className="object-contain p-3 mix-blend-multiply transition-transform duration-500 ease-[var(--ease-salida)] group-hover:scale-[1.04] motion-reduce:transition-none"
        />

        <span className="absolute bottom-2 right-2 z-10">
          <StoreLogo storeName={producto.storeName} />
        </span>

        <span className="tag-descuento absolute left-2 top-2.5">
          −{formatearPorcentaje(producto.discount)}
        </span>

        {esMejorOferta && !esLista && (
          <span className="sticker absolute bottom-2 left-2 rotate-2 max-[419px]:hidden bg-cereza px-2 py-0 text-xs text-white">
            Top descuento
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
        <p className="truncate text-[0.8125rem] text-muted">{producto.brand}</p>

        <h3 className="line-clamp-2 text-[0.9375rem] font-medium leading-snug tracking-normal text-tinta">
          {producto.name}
        </h3>

        <div className="numeros mt-auto pt-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <p className="text-base font-extrabold leading-tight tracking-tight text-tinta min-[360px]:text-lg sm:text-xl">
              {formatearPrecio(producto.price)}
            </p>
            <p className="text-[0.8125rem] text-muted line-through">
              {formatearPrecio(producto.listPrice)}
            </p>
          </div>
          <p className="mt-0.5 text-[0.8125rem] font-bold leading-snug text-verde">
            Ahorrás {formatearPrecio(calcularAhorro(producto))}
          </p>
        </div>

        <div className="flex min-w-0 items-center gap-2 border-t-2 border-dashed border-linea pt-2 text-[0.8125rem]">
          <TallesResumen producto={producto} />
          {producto.freeShipping && (
            <span className="ml-auto shrink-0 text-xs font-medium text-muted">Envío gratis</span>
          )}
        </div>
      </div>
    </Link>
  );
}
