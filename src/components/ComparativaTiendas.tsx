import { StoreLogo } from "@/components/StoreLogo";
import { generarEnlaceAfiliado } from "@/lib/afiliados";
import { formatearPorcentaje, formatearPrecio } from "@/lib/formato";
import type { Producto } from "@/types/producto";

interface ComparativaTiendasProps {
  productoActual: Producto;
  ofertasTiendas: Producto[];
}

export function ComparativaTiendas({
  productoActual,
  ofertasTiendas,
}: ComparativaTiendasProps) {
  if (ofertasTiendas.length === 0) {
    return null;
  }

  const todasLasOfertas = [productoActual, ...ofertasTiendas].sort(
    (a, b) => a.price - b.price,
  );
  const mejorPrecioGlobal = todasLasOfertas[0].price;
  const esLaActualMasBarata = productoActual.price <= mejorPrecioGlobal;

  return (
    <section aria-labelledby="titulo-comparativa" className="panel p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="titulo-comparativa" className="titulo-seccion text-xl text-tinta sm:text-2xl">
          El mismo modelo en {todasLasOfertas.length} tiendas
        </h2>
        <p className="text-[0.9375rem] text-muted">
          {esLaActualMasBarata
            ? `${productoActual.storeName} tiene el mejor precio.`
            : "Hay una tienda con mejor precio."}
        </p>
      </div>

      <ul className="mt-5 divide-y divide-linea border-t border-linea">
        {todasLasOfertas.map((item) => {
          const esElActual = item.id === productoActual.id;
          const esLaMasBarata = item.price === mejorPrecioGlobal;
          const diferenciaConActual = productoActual.price - item.price;
          const enlace = generarEnlaceAfiliado(item);

          return (
            <li
              key={item.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StoreLogo storeName={item.storeName} />
                  <span className="text-[0.9375rem] font-semibold text-tinta">{item.storeName}</span>
                  {esLaMasBarata && (
                    <span className="sticker rotate-[-3deg] border-2 bg-coral px-2 py-0 text-xs text-tinta">
                      Mejor precio
                    </span>
                  )}
                  {esElActual && <span className="text-xs text-muted">(estás viendo esta)</span>}
                </div>
                <p className="numeros mt-1 truncate text-sm text-muted">
                  {item.sizes && item.sizes.length > 0 ? `Talles ${item.sizes.join(" · ")}` : "Talles en la tienda"}
                </p>
              </div>

              <div className="numeros text-right">
                <p className="text-lg font-extrabold tracking-tight text-tinta">
                  {formatearPrecio(item.price)}
                  <span className="ml-2 text-sm font-semibold text-oferta-texto">
                    −{formatearPorcentaje(item.discount)}
                  </span>
                </p>
                {!esElActual && diferenciaConActual > 0 && (
                  <p className="text-sm font-semibold text-verde">{formatearPrecio(diferenciaConActual)} menos</p>
                )}
                {!esElActual && diferenciaConActual < 0 && (
                  <p className="text-sm text-muted">{formatearPrecio(Math.abs(diferenciaConActual))} más</p>
                )}
              </div>

              <div className="col-span-2 sm:col-span-1">
                <a
                  href={enlace}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`boton w-full sm:w-auto ${esLaMasBarata ? "boton--oferta border-tinta" : "boton--borde"}`}
                >
                  Ir a {item.storeName}
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
