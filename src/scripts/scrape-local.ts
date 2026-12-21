/**
 * Scraper para correr desde una PC (no desde GitHub Actions): recorre las tiendas que
 * bloquean las IPs de servidores y guarda sus ofertas en src/data/ofertas-locales.json.
 *
 * Uso:  npm run scrape:local            -> sólo genera el archivo
 *       npm run scrape:local -- --push  -> además hace commit y push de ese archivo
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";

import { catalogosLocales, recorrerCatalogo } from "../lib/connectors/catalogo";
import { enriquecerProductosConTalles, type PlataformaDetalleTalles } from "../lib/connectors/talles-detalle";
import { esCalzadoPermitido } from "../lib/formato";
import { RUTA_OFERTAS_LOCALES, type ArchivoOfertasLocales } from "../lib/ofertas-locales";
import type { Producto } from "../types/producto";

// La web sólo muestra productos con talles. Estas tiendas no traen talles en el listado,
// así que se buscan en la ficha de cada producto (desde esta PC, porque a GitHub lo bloquean).
const PLATAFORMA_TALLES: Record<string, PlataformaDetalleTalles> = {
  solodeportes: "magento",
  dionysos: "digitalsport",
};

/** Talles ya conocidos (de corridas anteriores o de la base) para no volver a abrir cada ficha todos los días. */
async function tallesConocidos() {
  const mapa = new Map<string, string[]>();
  for (const ruta of ["src/data/productos-db.json", RUTA_OFERTAS_LOCALES]) {
    try {
      const datos = JSON.parse(await fs.readFile(ruta, "utf-8")) as Producto[] | ArchivoOfertasLocales;
      const lista = Array.isArray(datos) ? datos : datos.productos;
      for (const p of lista ?? []) if (p.sizes?.length) mapa.set(p.id, p.sizes);
    } catch {
      // sin archivo previo
    }
  }
  return mapa;
}

const push = process.argv.includes("--push");

async function main() {
  const resultado: ArchivoOfertasLocales = { generadoEn: new Date().toISOString(), tiendasCompletas: [], productos: [] };
  const conocidos = await tallesConocidos();

  for (const cfg of catalogosLocales()) {
    console.log(`→ ${cfg.nombre}...`);
    const { productos, metricas: m } = await recorrerCatalogo(cfg);
    let ofertas = productos
      .filter((p) => p.discount >= 1 && p.discount <= 100 && esCalzadoPermitido(p.name, p.category))
      .map((p) => {
        const sizes = p.sizes?.length ? p.sizes : conocidos.get(p.id);
        return sizes?.length ? { ...p, sizes, size: sizes[0] } : p;
      });
    const plataforma = PLATAFORMA_TALLES[cfg.slug];
    const sinTalles = ofertas.filter((p) => !p.sizes?.length);
    if (plataforma && sinTalles.length > 0) {
      console.log(`  buscando talles de ${sinTalles.length} productos nuevos...`);
      const enriquecidos = new Map(
        (await enriquecerProductosConTalles(sinTalles, plataforma, sinTalles.length)).map((p) => [p.id, p]),
      );
      ofertas = ofertas.map((p) => enriquecidos.get(p.id) ?? p);
    }
    console.log(`  ${ofertas.filter((p) => p.sizes?.length).length} con talles`);
    console.log(`  ${ofertas.length} ofertas | ${m.requests} requests, ${m.fallidas} fallidas`);
    if (m.errores.length) console.log(`  ⚠️ ${m.errores.slice(0, 3).join(" | ")}`);
    // Si la mayoría de las páginas fallaron no la damos por completa (así no se borran productos por error)
    if (ofertas.length > 0 && m.fallidas <= Math.max(2, m.requests * 0.1)) resultado.tiendasCompletas.push(cfg.slug);
    resultado.productos.push(...ofertas);
  }

  if (resultado.productos.length === 0) {
    console.error("❌ No se obtuvo ninguna oferta (¿la tienda también bloquea esta red?). No se escribe el archivo.");
    process.exit(1);
  }

  await fs.writeFile(RUTA_OFERTAS_LOCALES, JSON.stringify(resultado, null, 2), "utf-8");
  console.log(`💾 ${resultado.productos.length} ofertas guardadas en ${RUTA_OFERTAS_LOCALES}`);

  if (push) {
    const git = (...args: string[]) => execFileSync("git", args, { stdio: "inherit" });
    git("pull", "--rebase", "--autostash", "origin", "main");
    git("add", RUTA_OFERTAS_LOCALES);
    try {
      git("commit", "-m", "Ofertas locales: Solo Deportes y Dionysos");
    } catch {
      console.log("Sin cambios para commitear.");
      return;
    }
    git("push", "origin", "HEAD:main");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
