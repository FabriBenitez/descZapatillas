/**
 * Auditoría de cobertura: compara lo que muestra cada web (recorrido exhaustivo de sus
 * listados oficiales de calzado y ofertas) contra lo que hoy tiene productos-db.json
 * y contra el recorrido normal del nuevo crawler.
 *
 * Uso: npx tsx src/scripts/auditar-cobertura.ts [--tienda=moov] [--sin-modo-normal] [--desde=2026-12-20T00:00:00Z]
 */
import fs from "node:fs/promises";
import path from "node:path";

import { catalogosActivos, recorrerCatalogo } from "../lib/connectors/catalogo";
import { esCalzadoPermitido } from "../lib/formato";
import type { Producto } from "../types/producto";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }),
);

const esOferta = (p: Producto) => p.discount >= 1 && p.discount <= 100 && esCalzadoPermitido(p.name, p.category);

async function main() {
  const dbPath = path.join(process.cwd(), "src", "data", "productos-db.json");
  const db = JSON.parse(await fs.readFile(dbPath, "utf-8")) as Producto[];
  const dbPorTienda = new Map<string, Set<string>>();
  // --desde=ISO: sólo cuenta productos confirmados por el scraper desde esa fecha (mide una corrida puntual)
  const desde = typeof args.desde === "string" ? new Date(args.desde).getTime() : 0;
  for (const p of db) {
    if (desde && new Date(p.updatedAt).getTime() < desde) continue;
    if (!dbPorTienda.has(p.storeSlug)) dbPorTienda.set(p.storeSlug, new Set());
    dbPorTienda.get(p.storeSlug)!.add(p.id);
  }

  // --referencia=archivo.json: base vieja para explicar diferencias (¿la oferta terminó o el bot la pierde?)
  const referencia = typeof args.referencia === "string" ? (JSON.parse(await fs.readFile(args.referencia, "utf-8")) as Producto[]) : null;
  const refPorTienda = new Map<string, Producto[]>();
  for (const p of referencia ?? []) {
    if (!refPorTienda.has(p.storeSlug)) refPorTienda.set(p.storeSlug, []);
    refPorTienda.get(p.storeSlug)!.push(p);
  }

  const catalogos = catalogosActivos(typeof args.tienda === "string" ? args.tienda : undefined);
  const filas: Record<string, unknown>[] = [];
  const detalle: Record<string, unknown> = {};

  await Promise.all(
    catalogos.map(async (cfg) => {
      const verdad = await recorrerCatalogo(cfg, { exhaustivo: true });
      const normal = args["sin-modo-normal"] ? verdad : await recorrerCatalogo(cfg);
      const ofertasWeb = new Map(verdad.productos.filter(esOferta).map((p) => [p.id, p]));
      const ofertasNuevo = new Set(normal.productos.filter(esOferta).map((p) => p.id));
      const enDb = dbPorTienda.get(cfg.slug) ?? new Set<string>();
      const dbCubre = [...ofertasWeb.keys()].filter((id) => enDb.has(id));
      const nuevoCubre = [...ofertasWeb.keys()].filter((id) => ofertasNuevo.has(id));
      const faltanEnDb = [...ofertasWeb.values()].filter((p) => !enDb.has(p.id));
      const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : null);

      filas.push({
        tienda: cfg.slug,
        ofertasWeb: ofertasWeb.size,
        botActual: dbCubre.length,
        "botActual%": pct(dbCubre.length, ofertasWeb.size),
        botNuevo: nuevoCubre.length,
        "botNuevo%": pct(nuevoCubre.length, ofertasWeb.size),
        nuevoExtra: ofertasNuevo.size - nuevoCubre.length,
        reqVerdad: verdad.metricas.requests,
        reqNuevo: normal.metricas.requests,
        fallidas: verdad.metricas.fallidas + normal.metricas.fallidas,
        descartadas: verdad.metricas.descartadasConDescuento,
      });
      if (referencia) {
        const todos = new Map(verdad.productos.map((p) => [p.id, p]));
        const ref = refPorTienda.get(cfg.slug) ?? [];
        const f = filas[filas.length - 1];
        f.ref = ref.length;
        f.refSigueOferta = ref.filter((p) => ofertasWeb.has(p.id)).length;
        f.refSinDescuento = ref.filter((p) => todos.has(p.id) && !ofertasWeb.has(p.id)).length;
        const noEncontrado = ref.filter((p) => !todos.has(p.id));
        f.refNoEncontrado = noEncontrado.length;
        detalle[`${cfg.slug}:ref`] = noEncontrado.slice(0, 12).map((p) => `${p.id} | ${p.name} | ${p.productUrl}`);
      }
      detalle[cfg.slug] = {
        metricasVerdad: verdad.metricas,
        metricasNuevo: normal.metricas,
        muestraFaltanEnDb: faltanEnDb.slice(0, 15).map((p) => `${p.id} | ${p.name} | ${p.discount}% | ${p.category}`),
        enDbTotal: enDb.size,
      };
    }),
  );

  filas.sort((a, b) => String(a.tienda).localeCompare(String(b.tienda)));
  const tot = filas.reduce(
    (acc, f) => ({ web: acc.web + Number(f.ofertasWeb), actual: acc.actual + Number(f.botActual), nuevo: acc.nuevo + Number(f.botNuevo) }),
    { web: 0, actual: 0, nuevo: 0 },
  );
  console.table(filas);
  console.log(`TOTAL ofertas en webs: ${tot.web} | bot actual: ${tot.actual} (${((tot.actual / tot.web) * 100).toFixed(1)}%) | bot nuevo: ${tot.nuevo} (${((tot.nuevo / tot.web) * 100).toFixed(1)}%)`);
  await fs.mkdir("reporte-auditoria", { recursive: true });
  await fs.writeFile("reporte-auditoria/cobertura.json", JSON.stringify({ filas, tot, detalle }, null, 2));
  console.log("@@JSON@@" + JSON.stringify({ filas, tot, detalle }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
