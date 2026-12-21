import {
  formatearFecha,
  formatearPorcentaje,
  formatearPrecio,
} from "@/lib/formato";
import type { Producto, RegistroPrecio } from "@/types/producto";

interface PriceHistoryProps {
  producto: Producto;
}

function obtenerAnchoBarra(registro: RegistroPrecio, precioMayor: number) {
  return `${Math.max(18, (registro.precio / precioMayor) * 100)}%`;
}

export function PriceHistory({ producto }: PriceHistoryProps) {
  const historial = producto.priceHistory ?? [];

  if (historial.length === 0) {
    return (
      <section aria-labelledby="titulo-historial" className="panel p-5 sm:p-7">
        <h2 id="titulo-historial" className="titulo-seccion text-xl text-tinta sm:text-2xl">
          Historial de precios
        </h2>
        <p className="mt-2 text-[0.9375rem] text-muted">
          Todavía no tenemos registros suficientes de este producto. Lo vamos a ir completando día a día.
        </p>
      </section>
    );
  }

  const precioMayor = Math.max(...historial.map((registro) => registro.precio));
  const precioMenor = Math.min(...historial.map((registro) => registro.precio));

  return (
    <section aria-labelledby="titulo-historial" className="panel p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="titulo-historial" className="titulo-seccion text-xl text-tinta sm:text-2xl">
            Historial de precios
          </h2>
          <p className="mt-1 text-[0.9375rem] text-muted">Para saber si el descuento es real o si estuvo más barato.</p>
        </div>
        <div className="numeros text-right">
          <p className="text-sm text-muted">Precio más bajo registrado</p>
          <p className="text-2xl font-extrabold tracking-tight text-verde">{formatearPrecio(precioMenor)}</p>
        </div>
      </div>

      <ol className="mt-6 divide-y divide-linea border-t border-linea">
        {historial.map((registro) => {
          const esPrecioMinimo = registro.precio === precioMenor;
          return (
            <li
              key={registro.fecha}
              className="numeros grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 text-[0.9375rem] sm:grid-cols-[180px_minmax(0,1fr)_auto]"
            >
              <span className="text-muted" suppressHydrationWarning>
                {formatearFecha(registro.fecha)}
              </span>
              <div className="order-last col-span-2 h-2 overflow-hidden rounded-full bg-hundido sm:order-none sm:col-span-1">
                <div
                  className={`h-full rounded-full ${esPrecioMinimo ? "bg-verde" : "bg-tinta/70"}`}
                  style={{ width: obtenerAnchoBarra(registro, precioMayor) }}
                />
              </div>
              <span className={`text-right font-semibold ${esPrecioMinimo ? "text-verde" : "text-tinta"}`}>
                {formatearPrecio(registro.precio)}
                {registro.descuento > 0 && (
                  <span className="ml-2 text-sm font-normal text-muted">−{formatearPorcentaje(registro.descuento)}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
