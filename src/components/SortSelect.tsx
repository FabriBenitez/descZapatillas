import type { OrdenProductos } from "@/types/producto";

interface SortSelectProps {
  valor: OrdenProductos;
  alCambiar: (valor: OrdenProductos) => void;
  ocultarEtiqueta?: boolean;
}

const opcionesOrdenamiento: Array<{
  valor: OrdenProductos;
  etiqueta: string;
}> = [
  { valor: "precio-asc", etiqueta: "Menor precio" },
  { valor: "precio-desc", etiqueta: "Mayor precio" },
  { valor: "descuento-desc", etiqueta: "Mayor descuento" },
  { valor: "descuento-asc", etiqueta: "Menor descuento" },
  { valor: "recientes", etiqueta: "Más recientes" },
];

export function SortSelect({ valor, alCambiar, ocultarEtiqueta = false }: SortSelectProps) {
  return (
    <label className={`grid text-sm font-semibold text-tinta ${ocultarEtiqueta ? "" : "gap-2"}`}>
      <span className={ocultarEtiqueta ? "sr-only" : ""}>Ordenar por</span>
      <select
        value={valor}
        onChange={(evento) => alCambiar(evento.target.value as OrdenProductos)}
        className="campo text-[0.9375rem] font-medium"
      >
        {opcionesOrdenamiento.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </label>
  );
}
