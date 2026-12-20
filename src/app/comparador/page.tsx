import type { Metadata } from "next";
import { Suspense } from "react";

export const dynamic = "force-static";

import { ComparadorHeader } from "@/components/ComparadorHeader";
import { ComparadorResultados } from "@/components/ComparadorResultados";
import { Footer } from "@/components/Footer";
import { ComparadorSkeleton } from "@/components/ProductSkeleton";

export const metadata: Metadata = {
  title: "Comparador de ofertas",
  description:
    "Busca y filtra zapatillas en oferta por marca, tienda, precio, descuento, talle, categoria y stock.",
  alternates: {
    canonical: "/comparador",
  },
};

export default function ComparadorPage() {
  return (
    <>
      <Suspense fallback={null}>
        <ComparadorHeader />
      </Suspense>

      <main id="contenido" className="flex-1">
        <Suspense fallback={<ComparadorSkeleton />}>
          <ComparadorResultados />
        </Suspense>
      </main>

      <Footer />
    </>
  );
}
