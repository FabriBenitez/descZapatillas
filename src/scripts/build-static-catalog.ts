import fs from "node:fs/promises";
import path from "node:path";
import { obtenerProductosSinHistorial } from "../lib/productos";
import { esCalzadoPermitido } from "../lib/formato";

async function main() {
  const t0 = performance.now();
  const productos = await obtenerProductosSinHistorial();

  // Filtrar de raíz cualquier producto sin talles verificados o que no sea calzado permitido
  const productosValidos = productos.filter(
    (p) =>
      Array.isArray(p.sizes) &&
      p.sizes.length > 0 &&
      esCalzadoPermitido(p.name, p.category),
  );

  // Podar propiedades redundantes o no usadas en la grilla del comparador para reducir drásticamente el peso del JSON en conexiones móviles
  const catalogoCompacto = productosValidos.map((p) => ({
    id: p.id,
    storeSlug: p.storeSlug || "",
    storeName: p.storeName || "",
    name: p.name,
    normalizedName: p.normalizedName || "",
    brand: p.brand,
    category: p.category,
    subcategory: p.subcategory ?? null,
    gender: p.gender || "Unisex",
    color: p.color || "",
    size: p.size ?? p.sizes?.[0] ?? "",
    sizes: p.sizes ?? (p.size ? [p.size] : []),
    price: p.price,
    listPrice: p.listPrice,
    discount: p.discount,
    imageUrl: p.imageUrl,
    productUrl: p.productUrl,
    province: p.province || "Nacional",
    available: p.available ?? true,
    updatedAt: p.updatedAt,
    freeShipping: p.freeShipping ?? false,
    offerType: p.offerType,
  }));

  const publicDir = path.join(process.cwd(), "public");
  await fs.mkdir(publicDir, { recursive: true });
  const outPath = path.join(publicDir, "productos-comparador.json");
  const jsonStr = JSON.stringify(catalogoCompacto);
  await fs.writeFile(outPath, jsonStr, "utf-8");

  const t1 = performance.now();
  const mb = (Buffer.byteLength(jsonStr, "utf-8") / 1024 / 1024).toFixed(2);
  console.log(
    `✅ Catálogo estático generado en public/productos-comparador.json: ${catalogoCompacto.length} productos (${mb} MB) en ${(t1 - t0).toFixed(0)} ms`,
  );
}

main().catch((err) => {
  console.error("❌ Error generando catálogo estático:", err);
  process.exit(1);
});
