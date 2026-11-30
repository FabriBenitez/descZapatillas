import fs from "node:fs/promises";
import path from "node:path";
import {
  obtenerTiendaExterna,
  tiendasExternas,
  obtenerOfertasTiendaExterna,
  type ConfiguracionTienda,
} from "@/lib/connectors/tiendas-externas";
import { obtenerOfertasDexter } from "@/lib/connectors/dexter";
import { obtenerOfertasMoov } from "@/lib/connectors/moov";
import { obtenerOfertasGrid } from "@/lib/connectors/grid";
import { obtenerTallesDesdeDetalle } from "@/lib/connectors/talles-detalle";
import { normalizarTexto, esCalzadoPermitido } from "@/lib/formato";
import type { Producto } from "@/types/producto";
import type {
  Discrepancia,
  EstadoAuditoriaTienda,
  MetricasTiendaAuditoria,
  ReporteAuditoriaGlobal,
} from "@/types/auditoria";

// Todas las tiendas monitoreables
export const TIENDAS_MONITOREADAS: { slug: string; nombre: string; baseUrl: string }[] = [
  { slug: "dexter", nombre: "Dexter", baseUrl: "https://www.dexter.com.ar" },
  { slug: "moov", nombre: "Moov", baseUrl: "https://www.moov.com.ar" },
  { slug: "stockcenter", nombre: "StockCenter", baseUrl: "https://www.stockcenter.com.ar" },
  { slug: "solodeportes", nombre: "Solo Deportes", baseUrl: "https://www.solodeportes.com.ar" },
  { slug: "opensports", nombre: "OpenSports", baseUrl: "https://www.opensports.com.ar" },
  { slug: "sportline", nombre: "SportLine", baseUrl: "https://www.sportline.com.ar" },
  { slug: "newsport", nombre: "New Sport", baseUrl: "https://www.newsport.com.ar" },
  { slug: "sevensport", nombre: "Seven Sport", baseUrl: "https://www.sevensport.com.ar" },
  { slug: "sporting", nombre: "Sporting", baseUrl: "https://www.sporting.com.ar" },
  { slug: "dashdeportes", nombre: "Dash Deportes", baseUrl: "https://www.dashdeportes.com.ar" },
  { slug: "tripstore", nombre: "Trip Store", baseUrl: "https://www.tripstore.com.ar" },
  { slug: "tiendafuencarral", nombre: "Tienda Fuencarral", baseUrl: "https://www.tiendafuencarral.com.ar" },
  { slug: "grid", nombre: "Grid", baseUrl: "https://www.grid.com.ar" },
  { slug: "topper", nombre: "Topper", baseUrl: "https://www.topper.com.ar" },
  { slug: "adidas", nombre: "Adidas", baseUrl: "https://www.adidas.com.ar" },
  { slug: "puma", nombre: "Puma", baseUrl: "https://ar.puma.com" },
  { slug: "newbalance", nombre: "New Balance", baseUrl: "https://www.newbalance.com.ar" },
  { slug: "vans", nombre: "Vans", baseUrl: "https://www.vans.com.ar" },
  { slug: "chelsea", nombre: "Chelsea", baseUrl: "https://www.chelsea.com.ar" },
  { slug: "asics", nombre: "Asics", baseUrl: "https://www.asics.com.ar" },
  { slug: "dionysos", nombre: "Dionysos", baseUrl: "https://www.digitalsport.com.ar" },
  { slug: "fila", nombre: "Fila", baseUrl: "https://tienda.fila.com.ar" },
  { slug: "underarmour", nombre: "Under Armour", baseUrl: "https://www.underarmour.com.ar" },
  { slug: "reebok", nombre: "Reebok", baseUrl: "https://reebok.com.ar" },
];

async function cargarCatalogoLocal(): Promise<Producto[]> {
  try {
    const dbPath = path.join(process.cwd(), "src", "data", "productos-db.json");
    const raw = await fs.readFile(dbPath, "utf-8");
    const productos: Producto[] = JSON.parse(raw);
    return Array.isArray(productos) ? productos : [];
  } catch {
    return [];
  }
}

/**
 * Sondea productos frescos con descuento directamente de la tienda en vivo
 */
async function sondearTiendaEnVivo(
  slug: string,
  paginas = 1,
): Promise<{ productos: Producto[]; error?: string; latenciaMs: number }> {
  const inicio = performance.now();
  try {
    let prods: Producto[] = [];

    if (slug === "dexter") {
      // Demandware usa el fast-path JSON de Product-Variation
      prods = await obtenerOfertasDexter({ start: 0, size: 36, query: "zapatillas", evitarTalles: false });
    } else if (slug === "moov") {
      prods = await obtenerOfertasMoov({ start: 0, size: 36, query: "zapatillas", evitarTalles: false });
    } else if (slug === "grid") {
      prods = await obtenerOfertasGrid({ from: 0, size: 36, query: "zapatillas" });
    } else {
      const cfg = obtenerTiendaExterna(slug);
      if (!cfg) throw new Error(`Tienda '${slug}' no configurada`);
      // Evitamos PDPs secundarios lentos porque las tiendas ya incluyen talles en su card/API
      prods = await obtenerOfertasTiendaExterna(cfg, { pagina: 0, query: "zapatillas", evitarTalles: true });
    }

    const fin = performance.now();
    const filtrados = prods.filter((p) => p.discount >= 1 && esCalzadoPermitido(p.name, p.category));
    return { productos: filtrados, latenciaMs: Math.round(fin - inicio) };
  } catch (err: unknown) {
    const fin = performance.now();
    const errMsg = err instanceof Error ? err.message : String(err);
    return { productos: [], error: errMsg, latenciaMs: Math.round(fin - inicio) };
  }
}

export async function auditarTienda(
  slug: string,
  catalogo?: Producto[],
): Promise<{ metricas: MetricasTiendaAuditoria; discrepancias: Discrepancia[] }> {
  const infoTienda = TIENDAS_MONITOREADAS.find((t) => t.slug === slug) ?? {
    slug,
    nombre: slug.toUpperCase(),
    baseUrl: `https://www.${slug}.com.ar`,
  };

  const db = catalogo ?? (await cargarCatalogoLocal());
  const nuestrosDeLaTienda = db.filter((p) => p.storeSlug?.toLowerCase() === slug.toLowerCase());

  // Índices locales para búsqueda rápida O(1)
  const mapaPorId = new Map<string, Producto>();
  const mapaPorUrl = new Map<string, Producto>();
  const mapaPorNombreNorm = new Map<string, Producto>();

  for (const p of nuestrosDeLaTienda) {
    mapaPorId.set(p.id, p);
    if (p.productUrl) mapaPorUrl.set(p.productUrl.split("?")[0], p);
    mapaPorNombreNorm.set(normalizarTexto(p.name), p);
  }

  // Sondeo en vivo de la tienda
  const sondeo = await sondearTiendaEnVivo(slug, 2);
  const ahora = new Date().toISOString();
  const discrepancias: Discrepancia[] = [];

  if (sondeo.error) {
    const esBloqueo = sondeo.error.includes("403") || sondeo.error.includes("WAF") || sondeo.error.includes("Cloudflare");
    return {
      metricas: {
        slug,
        nombre: infoTienda.nombre,
        baseUrl: infoTienda.baseUrl,
        estado: esBloqueo ? "bloqueado" : "critico",
        totalEnTiendaSondeado: 0,
        totalEnCatalogo: nuestrosDeLaTienda.length,
        coberturaPorcentaje: 0,
        coincidenciaPreciosPorcentaje: 0,
        coincidenciaStockPorcentaje: 0,
        modelosFaltantes: 0,
        quiebresDetectados: 0,
        discrepanciasPrecio: 0,
        tallesDesactualizados: 0,
        latenciaMs: sondeo.latenciaMs,
        ultimaAuditoria: ahora,
        error: sondeo.error,
      },
      discrepancias: [],
    };
  }

  const productosVivos = sondeo.productos;
  let coincidentes = 0;
  let preciosExactos = 0;
  let stockExacto = 0;
  let modelosFaltantes = 0;
  let discrepanciasPrecio = 0;
  let tallesDesactualizados = 0;
  let quiebresDetectados = 0;

  // 1. Auditar productos que la tienda TIENE EN VIVO contra nuestro catálogo
  for (const vivo of productosVivos) {
    const urlLimpia = (vivo.productUrl || "").split("?")[0];
    const nombreNorm = normalizarTexto(vivo.name);

    // Buscar match
    const enNuestro =
      mapaPorId.get(vivo.id) ||
      mapaPorUrl.get(urlLimpia) ||
      mapaPorNombreNorm.get(nombreNorm);

    if (!enNuestro) {
      // MODELO FALTANTE: La tienda lo tiene con descuento y no está en nuestro catálogo
      modelosFaltantes++;
      discrepancias.push({
        id: `faltante-${slug}-${vivo.id || Math.random().toString(36).slice(2, 8)}`,
        tipo: "modelo_faltante",
        tiendaSlug: slug,
        tiendaNombre: infoTienda.nombre,
        productoNombre: vivo.name,
        productoUrl: vivo.productUrl,
        precioTienda: vivo.price,
        descuentoTienda: vivo.discount,
        tallesTienda: vivo.sizes ?? (vivo.size ? [vivo.size] : []),
        estadoTienda: "disponible",
        estadoNuestro: "inexistente",
        severidad: vivo.discount >= 40 ? "alta" : "media",
        timestamp: ahora,
      });
    } else {
      coincidentes++;

      // Verificar Precio
      const difPrecio = Math.abs(vivo.price - enNuestro.price);
      if (difPrecio > 150) {
        discrepanciasPrecio++;
        discrepancias.push({
          id: `precio-${enNuestro.id}`,
          tipo: "precio_desactualizado",
          tiendaSlug: slug,
          tiendaNombre: infoTienda.nombre,
          productoNombre: enNuestro.name,
          productoUrl: enNuestro.productUrl,
          nuestroId: enNuestro.id,
          precioTienda: vivo.price,
          precioNuestro: enNuestro.price,
          descuentoTienda: vivo.discount,
          descuentoNuestro: enNuestro.discount,
          estadoTienda: "disponible",
          estadoNuestro: "disponible",
          severidad: difPrecio > 10000 ? "alta" : "media",
          timestamp: ahora,
        });
      } else {
        preciosExactos++;
      }

      // Verificar Talles / Quiebre
      const tallesVivos = vivo.sizes ?? (vivo.size ? [vivo.size] : []);
      const nuestrosTalles = enNuestro.sizes ?? (enNuestro.size ? [enNuestro.size] : []);

      if (tallesVivos.length === 0 && nuestrosTalles.length > 0) {
        // Quiebre en tienda pero nuestro catálogo lo daba con talles
        quiebresDetectados++;
        discrepancias.push({
          id: `quiebre-${enNuestro.id}`,
          tipo: "quiebre_stock",
          tiendaSlug: slug,
          tiendaNombre: infoTienda.nombre,
          productoNombre: enNuestro.name,
          productoUrl: enNuestro.productUrl,
          nuestroId: enNuestro.id,
          precioTienda: vivo.price,
          precioNuestro: enNuestro.price,
          tallesTienda: [],
          tallesNuestro: nuestrosTalles,
          estadoTienda: "agotado",
          estadoNuestro: "disponible",
          severidad: "alta",
          timestamp: ahora,
        });
      } else if (
        tallesVivos.length > 0 &&
        JSON.stringify(tallesVivos.sort()) !== JSON.stringify(nuestrosTalles.sort())
      ) {
        tallesDesactualizados++;
        discrepancias.push({
          id: `talles-${enNuestro.id}`,
          tipo: "talles_divergentes",
          tiendaSlug: slug,
          tiendaNombre: infoTienda.nombre,
          productoNombre: enNuestro.name,
          productoUrl: enNuestro.productUrl,
          nuestroId: enNuestro.id,
          tallesTienda: tallesVivos,
          tallesNuestro: nuestrosTalles,
          estadoTienda: "disponible",
          estadoNuestro: "disponible",
          severidad: "baja",
          timestamp: ahora,
        });
      } else {
        stockExacto++;
      }
    }
  }

  // 2. Muestreo de verificación inversa solo para Demandware (que tiene endpoint JSON instantáneo de 150ms)
  if (["dexter", "moov", "stockcenter"].includes(slug)) {
    const muestraInversa = nuestrosDeLaTienda
      .slice()
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);

    for (const prodMuestra of muestraInversa) {
      if (!prodMuestra.productUrl) continue;
      try {
        const tallesReales = await obtenerTallesDesdeDetalle(prodMuestra.productUrl, "demandware");
        if (tallesReales.length === 0 && (prodMuestra.sizes?.length ?? 0) > 0) {
          quiebresDetectados++;
          discrepancias.push({
            id: `quiebre-rev-${prodMuestra.id}`,
            tipo: "quiebre_stock",
            tiendaSlug: slug,
            tiendaNombre: infoTienda.nombre,
            productoNombre: prodMuestra.name,
            productoUrl: prodMuestra.productUrl,
            nuestroId: prodMuestra.id,
            precioNuestro: prodMuestra.price,
            tallesTienda: [],
            tallesNuestro: prodMuestra.sizes,
            estadoTienda: "agotado",
            estadoNuestro: "disponible",
            severidad: "alta",
            timestamp: ahora,
          });
        }
      } catch {
        // Ignorar timeout puntual
      }
    }
  }

  const totalSondeado = productosVivos.length;
  const coberturaPorcentaje =
    totalSondeado > 0 ? Math.round((coincidentes / totalSondeado) * 100) : 100;
  const coincidenciaPreciosPorcentaje =
    coincidentes > 0 ? Math.round((preciosExactos / coincidentes) * 100) : 100;
  const coincidenciaStockPorcentaje =
    coincidentes > 0 ? Math.round((stockExacto / coincidentes) * 100) : 100;

  // Determinar estado de salud
  let estado: EstadoAuditoriaTienda = "optimo";
  if (coberturaPorcentaje < 70 || quiebresDetectados > 5) {
    estado = "critico";
  } else if (coberturaPorcentaje < 90 || discrepanciasPrecio > 3 || tallesDesactualizados > 6) {
    estado = "advertencia";
  }

  return {
    metricas: {
      slug,
      nombre: infoTienda.nombre,
      baseUrl: infoTienda.baseUrl,
      estado,
      totalEnTiendaSondeado: totalSondeado,
      totalEnCatalogo: nuestrosDeLaTienda.length,
      coberturaPorcentaje,
      coincidenciaPreciosPorcentaje,
      coincidenciaStockPorcentaje,
      modelosFaltantes,
      quiebresDetectados,
      discrepanciasPrecio,
      tallesDesactualizados,
      latenciaMs: sondeo.latenciaMs,
      ultimaAuditoria: ahora,
    },
    discrepancias,
  };
}

/**
 * Ejecuta una auditoría global de todas o varias tiendas en paralelo controlado
 */
export async function auditarCatalogoGlobal(
  tiendasAProcesar?: string[],
): Promise<ReporteAuditoriaGlobal> {
  const inicio = Date.now();
  const catalogo = await cargarCatalogoLocal();
  const slugs = tiendasAProcesar && tiendasAProcesar.length > 0
    ? tiendasAProcesar
    : TIENDAS_MONITOREADAS.map((t) => t.slug);

  const metricasPorTienda: MetricasTiendaAuditoria[] = [];
  const todasLasDiscrepancias: Discrepancia[] = [];

  // Lotes concurrentes de a 3 tiendas para no saturar CPU ni red
  const LOTE = 3;
  for (let i = 0; i < slugs.length; i += LOTE) {
    const chunk = slugs.slice(i, i + LOTE);
    const resultados = await Promise.allSettled(
      chunk.map((slug) => auditarTienda(slug, catalogo)),
    );

    for (const r of resultados) {
      if (r.status === "fulfilled") {
        metricasPorTienda.push(r.value.metricas);
        todasLasDiscrepancias.push(...r.value.discrepancias);
      }
    }
  }

  // Ordenar discrepancias por severidad (alta primero) y fecha
  todasLasDiscrepancias.sort((a, b) => {
    const orden = { alta: 0, media: 1, baja: 2 };
    return (orden[a.severidad] ?? 1) - (orden[b.severidad] ?? 1);
  });

  const totalSondeados = metricasPorTienda.reduce((acc, m) => acc + m.totalEnTiendaSondeado, 0);
  const totalModelosFaltantes = metricasPorTienda.reduce((acc, m) => acc + m.modelosFaltantes, 0);
  const totalQuiebres = metricasPorTienda.reduce((acc, m) => acc + m.quiebresDetectados, 0);
  const totalDiscPrecios = metricasPorTienda.reduce((acc, m) => acc + m.discrepanciasPrecio, 0);

  const tiendasConSondeo = metricasPorTienda.filter((m) => m.totalEnTiendaSondeado > 0);
  const promCobertura = tiendasConSondeo.length > 0
    ? Math.round(tiendasConSondeo.reduce((acc, m) => acc + m.coberturaPorcentaje, 0) / tiendasConSondeo.length)
    : 100;
  const promPrecios = tiendasConSondeo.length > 0
    ? Math.round(tiendasConSondeo.reduce((acc, m) => acc + m.coincidenciaPreciosPorcentaje, 0) / tiendasConSondeo.length)
    : 100;
  const promStock = tiendasConSondeo.length > 0
    ? Math.round(tiendasConSondeo.reduce((acc, m) => acc + m.coincidenciaStockPorcentaje, 0) / tiendasConSondeo.length)
    : 100;

  let estadoGeneral: EstadoAuditoriaTienda = "optimo";
  if (promCobertura < 80 || totalQuiebres > 15) {
    estadoGeneral = "critico";
  } else if (promCobertura < 92 || totalDiscPrecios > 10) {
    estadoGeneral = "advertencia";
  }

  const reporte: ReporteAuditoriaGlobal = {
    id: `auditoria-${Date.now()}`,
    timestamp: new Date().toISOString(),
    tiendasAuditadas: metricasPorTienda.length,
    estadoGeneral,
    totalProductosCatalogo: catalogo.length,
    totalSondeadosTiendas: totalSondeados,
    coberturaGlobalPorcentaje: promCobertura,
    saludStockPorcentaje: promStock,
    saludPreciosPorcentaje: promPrecios,
    totalModelosFaltantes,
    totalQuiebresStock: totalQuiebres,
    totalDiscrepanciasPrecio: totalDiscPrecios,
    metricasPorTienda,
    discrepanciasRecientes: todasLasDiscrepancias.slice(0, 150),
  };

  // Guardar copia local y estática del reporte
  try {
    const reportPath = path.join(process.cwd(), "src", "data", "reporte-auditoria.json");
    const publicReportPath = path.join(process.cwd(), "public", "reporte-auditoria.json");
    const jsonStr = JSON.stringify(reporte, null, 2);
    await fs.writeFile(reportPath, jsonStr, "utf-8");
    await fs.writeFile(publicReportPath, jsonStr, "utf-8");
  } catch (err) {
    console.error("Error guardando reporte de auditoría:", err);
  }

  return reporte;
}

export async function leerUltimoReporteAuditoria(): Promise<ReporteAuditoriaGlobal | null> {
  try {
    const reportPath = path.join(process.cwd(), "src", "data", "reporte-auditoria.json");
    const raw = await fs.readFile(reportPath, "utf-8");
    return JSON.parse(raw) as ReporteAuditoriaGlobal;
  } catch {
    return null;
  }
}
