/**
 * Ofertas de tiendas que bloquean a GitHub Actions (Solo Deportes, Dionysos).
 * `npm run scrape:local` las trae desde una PC y las guarda en src/data/ofertas-locales.json;
 * el scraper diario las suma a su corrida mientras sean recientes.
 */
import fs from "node:fs/promises";
import path from "node:path";

import type { Producto } from "@/types/producto";

export const RUTA_OFERTAS_LOCALES = path.join(process.cwd(), "src", "data", "ofertas-locales.json");
/** Pasado este tiempo, las ofertas locales se ignoran (para no mostrar ofertas vencidas). */
export const VIGENCIA_OFERTAS_LOCALES_MS = 48 * 60 * 60 * 1000;

export interface ArchivoOfertasLocales {
  generadoEn: string;
  /** Tiendas recorridas sin errores graves (sólo sus productos cuentan como "procesados") */
  tiendasCompletas: string[];
  productos: Producto[];
}

export async function leerOfertasLocales(): Promise<ArchivoOfertasLocales | null> {
  try {
    const datos = JSON.parse(await fs.readFile(RUTA_OFERTAS_LOCALES, "utf-8")) as ArchivoOfertasLocales;
    if (!datos?.generadoEn || !Array.isArray(datos.productos)) return null;
    if (Date.now() - new Date(datos.generadoEn).getTime() > VIGENCIA_OFERTAS_LOCALES_MS) return null;
    return datos;
  } catch {
    return null;
  }
}
