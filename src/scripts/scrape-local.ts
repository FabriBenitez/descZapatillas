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
import { esCalzadoPermitido } from "../lib/formato";
import { RUTA_OFERTAS_LOCALES, type ArchivoOfertasLocales } from "../lib/ofertas-locales";

const push = process.argv.includes("--push");

async function main() {
  const resultado: ArchivoOfertasLocales = { generadoEn: new Date().toISOString(), tiendasCompletas: [], productos: [] };

  for (const cfg of catalogosLocales()) {
    console.log(`→ ${cfg.nombre}...`);
    const { productos, metricas: m } = await recorrerCatalogo(cfg);
    const ofertas = productos.filter((p) => p.discount >= 1 && p.discount <= 100 && esCalzadoPermitido(p.name, p.category));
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
