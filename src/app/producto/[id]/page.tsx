import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ComparativaTiendas } from "@/components/ComparativaTiendas";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PriceHistory } from "@/components/PriceHistory";
import { ProductDetail } from "@/components/ProductDetail";
import { SimilarProducts } from "@/components/SimilarProducts";
import {
  calcularProductosSimilares,
  obtenerMismoModeloEnOtrasTiendas,
} from "@/lib/comparador";
import { obtenerProductoPorId, obtenerProductosSinHistorial } from "@/lib/productos";

interface ProductoPageProps {
  params: Promise<{ id: string }>;
}

export const revalidate = 86400; // Cachear en CDN 24 horas (ISR real sin prefetch masivo)

export async function generateMetadata({
  params,
}: ProductoPageProps): Promise<Metadata> {
  const { id } = await params;
  const producto = await obtenerProductoPorId(id);

  if (!producto) {
    return {
      title: "Producto no encontrado",
    };
  }

  // Sanitizar nombre para metadata
  const safeName = producto.name.replace(/<[^>]*>?/gm, '');

  return {
    title: `${safeName} en oferta`,
    description: `${safeName} disponible en ${producto.storeName}, ${producto.province}. Consulta precio actual, descuento, talles e historial.`,
    alternates: {
      canonical: `/producto/${producto.id}`,
    },
    openGraph: {
      title: `${safeName} | Pisando Ofertas`,
      description: `Precio actual ${producto.price} con descuento del ${producto.discount}% en ${producto.storeName}.`,
      url: `/producto/${producto.id}`,
      images: [
        {
          url: producto.imageUrl,
          alt: safeName,
        },
      ],
    },
  };
}

export default async function ProductoPage({ params }: ProductoPageProps) {
  const { id } = await params;
  const productoBase = await obtenerProductoPorId(id);

  if (!productoBase) {
    notFound();
  }

  const productos = await obtenerProductosSinHistorial();
  const mismoModeloEnOtrasTiendas = obtenerMismoModeloEnOtrasTiendas(
    productoBase,
    productos,
  );
  const productosSimilares = calcularProductosSimilares(
    productoBase,
    productos,
    4,
  );

  return (
    <>
      <Header />
      <main id="contenido" className="flex-1 pb-10 sm:pb-16">
        <div className="contenedor flex flex-col gap-8 pt-4 sm:gap-10 sm:pt-6">
          <nav aria-label="Ruta de navegación" className="text-sm text-muted">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="inline-block py-1 hover:text-tinta">
                  Inicio
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/comparador" className="inline-block py-1 hover:text-tinta">
                  Ofertas
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={`/comparador?marca=${encodeURIComponent(productoBase.brand)}`} className="inline-block py-1 hover:text-tinta">
                  {productoBase.brand}
                </Link>
              </li>
            </ol>
          </nav>

          <ProductDetail producto={productoBase} />

          <ComparativaTiendas productoActual={productoBase} ofertasTiendas={mismoModeloEnOtrasTiendas} />

          <PriceHistory producto={productoBase} />

          {productosSimilares.length > 0 && <SimilarProducts productos={productosSimilares} />}
        </div>
      </main>
      <Footer />
    </>
  );
}
