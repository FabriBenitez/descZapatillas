import Link from "next/link";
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
    <section className="comparativa-tiendas mt-6 sm:mt-8 rounded-[8px] border-2 border-[#111] bg-white p-4 sm:p-6 shadow-[4px_4px_0px_#111]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b-2 border-[#111] pb-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🔥</span>
            <h2 className="text-lg sm:text-2xl font-black uppercase tracking-tight text-[#111]">
              Comparativa de Precios Multitienda
            </h2>
          </div>
          <p className="text-xs font-bold text-black/60 mt-0.5">
            Encontramos este mismo modelo en {ofertasTiendas.length + 1} tiendas distintas.
          </p>
        </div>

        {esLaActualMasBarata ? (
          <span className="inline-flex items-center gap-1.5 self-start sm:self-auto bg-[#10b981] text-white text-[11px] font-black uppercase px-3 py-1 rounded-[4px] border border-black shadow-[2px_2px_0px_#111]">
            🥇 ¡Mejor precio en {productoActual.storeName}!
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 self-start sm:self-auto bg-[#FF4500] text-white text-[11px] font-black uppercase px-3 py-1 rounded-[4px] border border-black shadow-[2px_2px_0px_#111]">
            💡 ¡Hay mejores precios abajo!
          </span>
        )}
      </div>

      <div className="flex flex-col divide-y-2 divide-black/10">
        {todasLasOfertas.map((item) => {
          const esElActual = item.id === productoActual.id;
          const diferenciaConActual = productoActual.price - item.price;
          const enlace = generarEnlaceAfiliado(item);

          return (
            <div
              key={item.id}
              className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                esElActual ? "bg-[#FFFBEB] -mx-2 sm:-mx-3 px-2 sm:px-3 rounded-[6px]" : "hover:bg-black/[0.02]"
              }`}
            >
              {/* Tienda y Talles */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="shrink-0 scale-95">
                  <StoreLogo storeName={item.storeName} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-[#111] tracking-wide uppercase">
                      {item.storeName}
                    </span>
                    {esElActual && (
                      <span className="bg-[#111] text-white text-[9px] font-black uppercase px-1.5 py-0.5 rounded">
                        Viendo ahora
                      </span>
                    )}
                    {item.price === mejorPrecioGlobal && !esElActual && (
                      <span className="bg-[#10b981] text-white text-[9px] font-black uppercase px-1.5 py-0.5 rounded">
                        Más barata
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-black/60 font-medium truncate mt-0.5">
                    {item.sizes && item.sizes.length > 0 ? (
                      <>Talles: <strong className="text-black font-bold">{item.sizes.join(", ")}</strong></>
                    ) : (
                      "Consultar talles en tienda"
                    )}
                  </p>
                </div>
              </div>

              {/* Precios y Botón */}
              <div className="flex items-center justify-between sm:justify-end gap-3.5 shrink-0">
                <div className="text-left sm:text-right">
                  <div className="flex items-baseline sm:justify-end gap-2">
                    <span className="font-mono text-base sm:text-lg font-black text-[#111]">
                      {formatearPrecio(item.price)}
                    </span>
                    <span className="text-[10px] sm:text-xs font-black bg-[#10b981] text-white px-1.5 py-0.2 rounded">
                      -{formatearPorcentaje(item.discount)}
                    </span>
                  </div>

                  {diferenciaConActual > 0 && !esElActual && (
                    <p className="text-[11px] font-black text-[#10b981]">
                      💥 Ahorrás {formatearPrecio(diferenciaConActual)} más
                    </p>
                  )}
                  {diferenciaConActual < 0 && !esElActual && (
                    <p className="text-[10px] font-bold text-black/40">
                      +{formatearPrecio(Math.abs(diferenciaConActual))} más cara
                    </p>
                  )}
                </div>

                {esElActual ? (
                  <span className="text-xs font-black text-black/40 uppercase tracking-wider py-2 px-3 border border-black/20 rounded-[4px] bg-black/5 text-center">
                    Oferta actual
                  </span>
                ) : (
                  <a
                    href={enlace}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center bg-[#111] hover:bg-[#FF4500] text-white text-xs font-black uppercase tracking-wider px-3.5 py-2 rounded-[4px] border border-black shadow-[2px_2px_0px_#111] hover:translate-y-[1px] hover:translate-x-[1px] transition-all text-center min-w-[120px]"
                  >
                    Ver en {item.storeName} ↗
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
