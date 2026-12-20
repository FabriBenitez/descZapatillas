import { ProductList } from "@/components/ProductList";
import type { Producto } from "@/types/producto";

interface SimilarProductsProps {
  productos: Producto[];
}

export function SimilarProducts({ productos }: SimilarProductsProps) {
  if (productos.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="titulo-similares">
      <h2 id="titulo-similares" className="titulo-seccion text-xl text-tinta sm:text-2xl">
        Te pueden interesar
      </h2>
      <p className="mt-1 text-[0.9375rem] text-muted">Ofertas parecidas por marca, precio y tipo de modelo.</p>
      <div className="mt-5">
        <ProductList productos={productos} cantidadPrioritaria={2} />
      </div>
    </section>
  );
}
