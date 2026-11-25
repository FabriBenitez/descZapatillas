import fs from "node:fs/promises";
import path from "node:path";
import { obtenerProductosSinHistorial } from "../lib/productos";

async function main() {
  const t0 = performance.now();
  const productos = await obtenerProductosSinHistorial();

  // Podar propiedades redundantes o no usadas en la grilla del comparador para reducir drásticamente el peso del JSON en conexiones móviles
  const catalogoCompacto = productos.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    storeName: p.storeName,
    price: p.price,
    listPrice: p.listPrice,
    discount: p.discount,
    imageUrl: p.imageUrl,
    productUrl: p.productUrl,
    sizes: p.sizes,
    gender: p.gender,
    color: p.color,
    freeShipping: p.freeShipping,
    updatedAt: p.updatedAt,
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
