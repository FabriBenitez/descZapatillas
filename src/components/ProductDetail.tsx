"use client";

import { useState } from "react";
import { sendGAEvent } from "@next/third-parties/google";
import { ProductImage } from "@/components/ProductImage";
import { generarEnlaceAfiliado } from "@/lib/afiliados";
import {
  calcularAhorro,
  formatearPorcentaje,
  formatearPrecio,
} from "@/lib/formato";
import type { Producto } from "@/types/producto";

interface ProductDetailProps {
  producto: Producto;
}

export function ProductDetail({ producto }: ProductDetailProps) {
  const [talleSeleccionado, setTalleSeleccionado] = useState<string | null>(null);

  const enlaceCompra = generarEnlaceAfiliado(producto);
  const mejorHistorico = producto.historicalBestPrice ?? producto.price;
  const esPrecioMasBajo = producto.price <= mejorHistorico;

  const registrarClickOferta = () => {
    sendGAEvent("event", "click_oferta", {
      value: producto.storeName,
      talle: talleSeleccionado ?? "sin_seleccion",
    });
  };

  const textoCompra = talleSeleccionado
    ? `Comprar talle ${talleSeleccionado} en ${producto.storeName}`
    : `Ir a ${producto.storeName}`;

  return (
    <>
      <article className="grid items-start gap-6 pb-24 sm:pb-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)] lg:gap-10">
        <div className="relative aspect-square overflow-hidden rounded-[26px] border-2 border-tinta bg-superficie sm:aspect-[4/3] lg:aspect-square">
          <ProductImage
            src={producto.imageUrl}
            alt={producto.name}
            priority
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-contain p-6 mix-blend-multiply sm:p-10"
          />
          <span className="tag-descuento absolute left-4 top-4 px-3 py-1 text-2xl">
            −{formatearPorcentaje(producto.discount)}
          </span>
        </div>

        <section className="lg:sticky lg:top-24">
          <p className="text-[0.9375rem] text-muted">
            {producto.brand} · {producto.category}
            {producto.gender ? ` · ${producto.gender}` : ""}
          </p>
          <h1 className="titulo-seccion mt-2 text-4xl text-tinta sm:text-5xl">{producto.name}</h1>

          <div className="relative mt-6 rounded-[22px] border-2 border-tinta bg-superficie p-5">
            <div className="numeros flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-[2.5rem] font-extrabold leading-none tracking-tight text-tinta sm:text-5xl">
                {formatearPrecio(producto.price)}
              </p>
              <p className="text-lg text-muted line-through">{formatearPrecio(producto.listPrice)}</p>
            </div>
            <p className="numeros mt-2 text-base font-semibold text-verde">
              Ahorrás {formatearPrecio(calcularAhorro(producto))}
            </p>
            <p className="numeros mt-3 text-[0.9375rem] text-muted">
              {esPrecioMasBajo
                ? "Es el precio más bajo que registramos para este modelo."
                : `El precio más bajo que registramos fue ${formatearPrecio(mejorHistorico)}.`}
            </p>
            {esPrecioMasBajo && (
              <div className="pointer-events-none absolute -right-2 -top-10 hidden items-end gap-1 sm:flex">
                <p className="globo -rotate-3 text-sm">¡Precio récord!</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/mascota-default.png" alt="" width={80} height={82} className="mascota-sticker h-20 w-20 rotate-6" />
              </div>
            )}
          </div>

          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <p id="titulo-talles" className="text-[0.9375rem] font-semibold text-tinta">
                {producto.sizes && producto.sizes.length > 0
                  ? `Talles con stock (${producto.sizes.length})`
                  : "Talles"}
              </p>
              {talleSeleccionado && (
                <button
                  type="button"
                  onClick={() => setTalleSeleccionado(null)}
                  className="text-sm text-muted underline decoration-linea-fuerte underline-offset-4 hover:text-tinta"
                >
                  Quitar selección
                </button>
              )}
            </div>

            {producto.sizes && producto.sizes.length > 0 ? (
              <div role="group" aria-labelledby="titulo-talles" className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-6">
                {producto.sizes.map((talle) => {
                  const esActivo = talleSeleccionado === talle;
                  return (
                    <button
                      key={talle}
                      type="button"
                      aria-pressed={esActivo}
                      onClick={() => setTalleSeleccionado(esActivo ? null : talle)}
                      className="talle min-h-11 min-w-0"
                    >
                      {talle}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-[0.9375rem] text-muted">
                {producto.storeName} no publica los talles en su catálogo. Los vas a poder elegir en su sitio.
              </p>
            )}
          </div>

          <a
            href={enlaceCompra}
            target="_blank"
            rel="noopener noreferrer"
            onClick={registrarClickOferta}
            className="boton boton--oferta mt-6 h-14 w-full border-tinta text-base font-extrabold"
          >
            {textoCompra}
            <IconoExterno />
          </a>
          <p className="mt-2 text-center text-sm text-muted">Se abre el sitio oficial de {producto.storeName}.</p>
        </section>
      </article>

      {/* Barra fija inferior en mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t-2 border-tinta bg-superficie px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden">
        <div className="numeros min-w-0">
          <p className="text-xl font-extrabold leading-none tracking-tight text-tinta">
            {formatearPrecio(producto.price)}
          </p>
          <p className="mt-1 truncate text-sm text-muted">
            {talleSeleccionado ? `Talle ${talleSeleccionado} · ` : ""}
            {producto.storeName}
          </p>
        </div>
        <a
          href={enlaceCompra}
          target="_blank"
          rel="noopener noreferrer"
          onClick={registrarClickOferta}
          className="boton boton--oferta shrink-0 border-tinta font-extrabold"
        >
          {talleSeleccionado ? `Comprar talle ${talleSeleccionado}` : "Ir a la tienda"}
          <IconoExterno />
        </a>
      </div>
    </>
  );
}

function IconoExterno() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}
