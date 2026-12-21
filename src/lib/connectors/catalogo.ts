/**
 * Recorrido completo de catálogos ("crawler") por tienda.
 *
 * En vez de buscar por palabras clave ("nike", "adidas"...) con un tope fijo de páginas,
 * recorre los listados oficiales de calzado y de ofertas de cada tienda hasta el final,
 * con reintentos ante errores/limitación de tráfico y un límite de concurrencia por tienda.
 * Devuelve productos normalizados + métricas para auditar la cobertura.
 */
import * as cheerio from "cheerio";

import {
  normalizarAdidas,
  normalizarDemandware,
  normalizarDigitalSport,
  normalizarGrimoldi,
  normalizarMagento,
  normalizarPuma,
  normalizarShopify,
  normalizarVtex,
  tiendasExternas,
  type AdidasResponse,
  type ConfiguracionTienda,
  type GrimoldiArticulo,
  type ShopifyProduct,
  type VtexProduct,
} from "@/lib/connectors/tiendas-externas";
import { esCalzadoPermitido } from "@/lib/formato";
import type { Producto } from "@/types/producto";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const TIMEOUT_MS = 25000;
const REINTENTOS = 4;
const CONCURRENCIA_POR_TIENDA = 3;
/** Tope de seguridad por listado para no entrar en bucles infinitos. */
const MAX_PAGINAS_POR_LISTADO = 400;

// =============================================
// Configuración de listados por tienda
// =============================================

export interface ConfigCatalogo {
  slug: string;
  nombre: string;
  baseUrl: string;
  plataforma: ConfiguracionTienda["plataforma"];
  /** Demandware */
  siteId?: string;
  locale?: string;
  pageSize?: number;
  /** Demandware: cgids a recorrer completos (categorías de calzado + sale) */
  cgids?: string[];
  /** Demandware: regla de orden por descuento, si la tienda la soporta */
  sruleDescuento?: string;
  /** Búsquedas de texto adicionales (todas las plataformas que lo soportan) */
  busquedas?: string[];
  /** Magento / DigitalSport / Puma / Shopify: URLs de listados a paginar completos */
  listados?: string[];
  /** La tienda bloquea las IPs de servidores (GitHub Actions): se scrapea desde una PC (npm run scrape:local) */
  requiereIpLocal?: boolean;
}

const DW = (
  slug: string,
  nombre: string,
  baseUrl: string,
  siteId: string,
  cgids: string[],
  extra: Partial<ConfigCatalogo> = {},
): ConfigCatalogo => ({
  slug,
  nombre,
  baseUrl,
  plataforma: "demandware",
  siteId,
  cgids,
  sruleDescuento: "product-discount",
  busquedas: ["zapatillas", "botines"],
  ...extra,
});

export const CATALOGOS: ConfigCatalogo[] = [
  DW("moov", "Moov", "https://www.moov.com.ar", "Sites-Moov-Site", [
    "sale",
    "zapatillas",
    "hombre-calzado",
    "mujer-calzado",
    "categorias-infantil",
  ]),
  DW("dexter", "Dexter", "https://www.dexter.com.ar", "Sites-Dexter-Site", [
    "liquidacion",
    "zapatillas",
    "hombre-calzado",
    "mujer-calzado",
  ]),
  DW("stockcenter", "StockCenter", "https://www.stockcenter.com.ar", "Sites-StockCenter-Site", [
    "ofertas",
    "zapatillas",
    "hombre-calzado",
    "mujer-calzado",
  ]),
  DW(
    "newbalance",
    "New Balance",
    "https://www.newbalance.com.ar",
    "Sites-NewBalance-Site",
    ["zapatillas"],
    { locale: "es", pageSize: 48, sruleDescuento: undefined },
  ),
  {
    slug: "opensports",
    nombre: "OpenSports",
    baseUrl: "https://www.opensports.com.ar",
    plataforma: "magento",
    listados: [
      "https://www.opensports.com.ar/ofertas.html",
      "https://www.opensports.com.ar/zapatillas.html",
    ],
  },
  {
    slug: "tripstore",
    nombre: "Trip Store",
    baseUrl: "https://www.tripstore.com.ar",
    plataforma: "magento",
    listados: [
      "https://www.tripstore.com.ar/ofertas.html",
      "https://www.tripstore.com.ar/zapatillas.html",
    ],
  },
  {
    slug: "solodeportes",
    requiereIpLocal: true,
    nombre: "Solo Deportes",
    baseUrl: "https://www.solodeportes.com.ar",
    plataforma: "magento",
    listados: ["https://www.solodeportes.com.ar/ofertas/calzado.html"],
  },
  ...[
    ["grid", "Grid", "https://www.grid.com.ar"],
    ["tiendafuencarral", "Tienda Fuencarral", "https://www.tiendafuencarral.com.ar"],
    ["newsport", "New Sport", "https://www.newsport.com.ar"],
    ["chelsea", "Chelsea", "https://www.chelsea.com.ar"],
    ["sevensport", "Seven Sport", "https://www.sevensport.com.ar"],
    ["sportline", "SportLine", "https://www.sportline.com.ar"],
    ["sporting", "Sporting", "https://www.sporting.com.ar"],
    ["dashdeportes", "Dash Deportes", "https://www.dashdeportes.com.ar"],
    ["topper", "Topper", "https://www.topper.com.ar"],
    ["fila", "Fila", "https://tienda.fila.com.ar"],
    ["asics", "Asics", "https://www.asics.com.ar"],
    // Under Armour migró de Demandware a VTEX (las fichas ahora terminan en /p)
    ["underarmour", "Under Armour", "https://www.underarmour.com.ar"],
  ].map(
    ([slug, nombre, baseUrl]): ConfigCatalogo => ({
      slug,
      nombre,
      baseUrl,
      plataforma: "vtex",
      busquedas: ["zapatillas", "botines", "calzado"],
    }),
  ),
  {
    slug: "adidas",
    nombre: "Adidas",
    baseUrl: "https://www.adidas.com.ar",
    plataforma: "adidas",
    busquedas: ["zapatillas", "botines"],
  },
  {
    slug: "puma",
    nombre: "Puma",
    baseUrl: "https://ar.puma.com",
    plataforma: "puma",
    listados: ["https://ar.puma.com/calzado/zapatillas.html"],
  },
  {
    slug: "vans",
    nombre: "Vans",
    baseUrl: "https://www.vans.com.ar",
    plataforma: "grimoldi",
    busquedas: ["zapatillas"],
  },
  {
    slug: "reebok",
    nombre: "Reebok",
    baseUrl: "https://reebok.com.ar",
    plataforma: "shopify",
    listados: ["https://reebok.com.ar/collections/calzado/products.json"],
  },
  {
    slug: "dionysos",
    requiereIpLocal: true,
    nombre: "Dionysos",
    baseUrl: "https://www.digitalsport.com.ar",
    plataforma: "digitalsport",
    listados: ["https://www.digitalsport.com.ar/dionysos/prods/?category[1]=1"],
  },
];

// =============================================
// Métricas
// =============================================

export interface MetricasCatalogo {
  slug: string;
  nombre: string;
  requests: number;
  fallidas: number;
  reintentos: number;
  /** Fichas de producto vistas en crudo (antes de normalizar/filtrar) */
  fichasCrudas: number;
  /** Fichas crudas que la web muestra con descuento */
  fichasConDescuento: number;
  /** Productos normalizados (únicos) */
  productos: number;
  /** Productos normalizados con descuento >= 1% */
  conDescuento: number;
  /** Totales informados por la propia web por listado (cuando los expone) */
  totalesWeb: Record<string, number>;
  errores: string[];
  ms: number;
  /** Fichas con descuento que el normalizador descartó (sin imagen, sin precio, no calzado...) */
  descartadasConDescuento: number;
  muestraDescartadas: string[];
}

const idsCrudosConDescuento = new WeakMap<MetricasCatalogo, Map<string, string>>();
function registrarCrudo(m: MetricasCatalogo, id: string, etiqueta: string) {
  let mapa = idsCrudosConDescuento.get(m);
  if (!mapa) {
    mapa = new Map();
    idsCrudosConDescuento.set(m, mapa);
  }
  mapa.set(id, etiqueta);
}

function nuevaMetrica(cfg: ConfigCatalogo): MetricasCatalogo {
  return {
    slug: cfg.slug,
    nombre: cfg.nombre,
    requests: 0,
    fallidas: 0,
    reintentos: 0,
    fichasCrudas: 0,
    fichasConDescuento: 0,
    productos: 0,
    conDescuento: 0,
    totalesWeb: {},
    errores: [],
    ms: 0,
    descartadasConDescuento: 0,
    muestraDescartadas: [],
  };
}

// =============================================
// HTTP con reintentos y limitador de concurrencia
// =============================================

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class Limitador {
  private activos = 0;
  private cola: (() => void)[] = [];
  constructor(private max: number) {}
  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.activos >= this.max) {
      await new Promise<void>((resolve) => this.cola.push(resolve));
    }
    this.activos++;
    try {
      return await fn();
    } finally {
      this.activos--;
      this.cola.shift()?.();
    }
  }
}

interface Respuesta {
  status: number;
  body: string;
  headers: Headers;
}

async function pedir(
  url: string,
  m: MetricasCatalogo,
  lim: Limitador,
  init: RequestInit & { accept?: string } = {},
): Promise<Respuesta | null> {
  for (let intento = 0; intento <= REINTENTOS; intento++) {
    if (intento > 0) {
      m.reintentos++;
      await esperar(1000 * 2 ** (intento - 1) + Math.random() * 500);
    }
    try {
      const r = await lim.run(async () => {
        m.requests++;
        const res = await fetch(url, {
          ...init,
          headers: {
            "User-Agent": UA,
            Accept: init.accept ?? "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
            ...(init.headers as Record<string, string> | undefined),
          },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        return { status: res.status, body: await res.text(), headers: res.headers };
      });
      // 202 = desafío anti-bot (AWS WAF), 429 = rate limit, 5xx = error transitorio
      if (r.status === 429 || r.status === 202 || r.status >= 500) {
        if (intento === REINTENTOS) {
          m.fallidas++;
          m.errores.push(`${r.status} ${url}`);
          return null;
        }
        continue;
      }
      if (r.status >= 400) {
        m.fallidas++;
        m.errores.push(`${r.status} ${url}`);
        return null;
      }
      return r;
    } catch (error) {
      if (intento === REINTENTOS) {
        m.fallidas++;
        m.errores.push(`${error instanceof Error ? error.message : error} ${url}`);
        return null;
      }
    }
  }
  return null;
}

/** Recorre páginas en tandas paralelas hasta que una tanda no trae nada nuevo. */
async function paginar(
  obtenerPagina: (pagina: number) => Promise<{ ids: string[]; seguir?: boolean } | null>,
  { paralelo = CONCURRENCIA_POR_TIENDA, maxPaginas = MAX_PAGINAS_POR_LISTADO, totalPaginas }: { paralelo?: number; maxPaginas?: number; totalPaginas?: number } = {},
) {
  const vistos = new Set<string>();
  const limite = Math.min(totalPaginas ?? maxPaginas, maxPaginas);
  let tandasCaidas = 0;
  for (let p = 0; p < limite; p += paralelo) {
    const tanda = await Promise.all(
      Array.from({ length: Math.min(paralelo, limite - p) }, (_, i) => obtenerPagina(p + i)),
    );
    let nuevos = 0;
    let algunaFallo = false;
    let cortar = false;
    // Si la tienda nos bloquea (todas las páginas de dos tandas seguidas fallan), abandonamos el listado.
    tandasCaidas = tanda.every((res) => res === null) ? tandasCaidas + 1 : 0;
    if (tandasCaidas >= 2) break;
    for (const res of tanda) {
      if (!res) {
        algunaFallo = true;
        continue;
      }
      for (const id of res.ids) {
        if (!vistos.has(id)) {
          vistos.add(id);
          nuevos++;
        }
      }
      if (res.seguir === false) cortar = true;
    }
    // Sólo cortamos si la tanda respondió bien y no aportó nada (fin del listado).
    // Si hubo páginas fallidas seguimos: una página caída no debe cortar el recorrido.
    if (totalPaginas === undefined && nuevos === 0 && !algunaFallo) break;
    if (cortar) break;
  }
}

// =============================================
// Demandware / Salesforce Commerce Cloud
// =============================================

const RE_CGID_GENERICO = /^(sale|ofertas|liquidacion|outlet|hot-sale)$/i;

function tieneDescuentoDw($: cheerio.CheerioAPI, el: Parameters<cheerio.CheerioAPI>[0]) {
  return $(el).find(".strike-through").length > 0;
}

async function crawlDemandware(cfg: ConfigCatalogo, m: MetricasCatalogo, lim: Limitador, exhaustivo: boolean) {
  const productos = new Map<string, Producto>();
  const sz = cfg.pageSize ?? 36;
  const tienda = cfg as unknown as ConfiguracionTienda;
  const fichasVistas = new Set<string>();

  const listados: { clave: string; params: Record<string, string>; ordenadoPorDescuento: boolean; generico?: boolean }[] = [];
  for (const cgid of cfg.cgids ?? []) {
    listados.push({
      clave: `cgid=${cgid}`,
      params: { cgid, ...(cfg.sruleDescuento ? { srule: cfg.sruleDescuento } : {}) },
      ordenadoPorDescuento: !exhaustivo && Boolean(cfg.sruleDescuento),
      // Los listados de ofertas mezclan ropa y accesorios: ahí el normalizador asume
      // categoría "Zapatillas" por defecto, así que exigimos que el nombre sea de calzado.
      generico: RE_CGID_GENERICO.test(cgid),
    });
  }
  for (const q of cfg.busquedas ?? []) {
    listados.push({ clave: `q=${q}`, params: { q, ...(cfg.sruleDescuento ? { srule: cfg.sruleDescuento } : {}) }, ordenadoPorDescuento: !exhaustivo && Boolean(cfg.sruleDescuento) });
  }

  await Promise.all(
    listados.map(async ({ params, ordenadoPorDescuento, generico }) => {
      let paginasSinDescuento = 0;
      await paginar(async (pagina) => {
        const qs = new URLSearchParams({ ...params, start: String(pagina * sz), sz: String(sz) });
        const url = `${cfg.baseUrl}/on/demandware.store/${cfg.siteId}/${cfg.locale ?? "default"}/Search-UpdateGrid?${qs}`;
        const r = await pedir(url, m, lim);
        if (!r) return null;
        const $ = cheerio.load(r.body);
        const ids: string[] = [];
        let conDesc = 0;
        $(".product[data-pid]").each((_, el) => {
          const pid = $(el).attr("data-pid") ?? "";
          ids.push(pid);
          const desc = tieneDescuentoDw($, el);
          if (desc) conDesc++;
          if (!fichasVistas.has(pid)) {
            fichasVistas.add(pid);
            m.fichasCrudas++;
            if (desc) {
              m.fichasConDescuento++;
              registrarCrudo(m, `${cfg.slug}-${pid}`, $(el).find(".pdp-link .link").first().text().trim());
            }
          }
        });
        for (const p of normalizarDemandware(tienda, r.body)) {
          if (generico && !productos.has(p.id) && !esCalzadoPermitido(p.name, null)) continue;
          productos.set(p.id, p);
        }
        // Si el listado está ordenado por descuento, cortamos tras 2 páginas seguidas sin ofertas.
        if (ordenadoPorDescuento && ids.length > 0) {
          paginasSinDescuento = conDesc === 0 ? paginasSinDescuento + 1 : 0;
        }
        return { ids, seguir: !(ordenadoPorDescuento && paginasSinDescuento >= 2) };
      });
    }),
  );
  return productos;
}

// =============================================
// VTEX
// =============================================

interface NodoVtex {
  id: number;
  name: string;
  children?: NodoVtex[];
}

const RE_CALZADO_CAT = /\b(calzado|calzados|zapatilla|zapatillas|botin|botines|footwear|sneakers?)\b/i;
const RE_CAT_EXCLUIDA = /\b(accesorio|accesorios|indumentaria|ropa)\b/i;

/** Devuelve los paths `/id/id/` de las categorías raíz de calzado (sin repetir descendientes). */
function categoriasCalzadoVtex(nodos: NodoVtex[], path: number[] = [], nombres: string[] = [], acc: string[] = []) {
  for (const n of nodos ?? []) {
    const p = [...path, n.id];
    const ns = [...nombres, n.name];
    const excluida = ns.some((x) => RE_CAT_EXCLUIDA.test(x));
    if (!excluida && RE_CALZADO_CAT.test(n.name)) {
      acc.push(`/${p.join("/")}/`);
      continue; // incluye todos sus descendientes
    }
    categoriasCalzadoVtex(n.children ?? [], p, ns, acc);
  }
  return acc;
}

function tieneDescuentoVtex(prod: VtexProduct) {
  return (prod.items ?? []).some((it) =>
    (it.sellers ?? []).some((s) => {
      const o = s.commertialOffer;
      return Boolean(o && o.Price && o.ListPrice && o.ListPrice > o.Price);
    }),
  );
}

async function crawlVtex(cfg: ConfigCatalogo, m: MetricasCatalogo, lim: Limitador, exhaustivo: boolean) {
  const productos = new Map<string, Producto>();
  const tienda = cfg as unknown as ConfiguracionTienda;
  const fichasVistas = new Set<string>();
  const PAGE = 50;

  const filtros: { clave: string; qs: string }[] = [];
  const arbol = await pedir(`${cfg.baseUrl}/api/catalog_system/pub/category/tree/4`, m, lim, { accept: "application/json" });
  if (arbol) {
    try {
      for (const path of categoriasCalzadoVtex(JSON.parse(arbol.body) as NodoVtex[])) {
        filtros.push({ clave: `C:${path}`, qs: `fq=${encodeURIComponent(`C:${path}`)}` });
      }
    } catch {
      m.errores.push("arbol de categorias invalido");
    }
  }
  for (const q of cfg.busquedas ?? []) filtros.push({ clave: `ft=${q}`, qs: `ft=${encodeURIComponent(q)}` });

  await Promise.all(
    filtros.map(async ({ clave, qs }) => {
      let paginasSinDescuento = 0;
      // Ordenamos por mejor descuento: las ofertas vienen primero, así los 2500 resultados
      // máximos de la API alcanzan aunque la categoría tenga más productos.
      await paginar(
        async (pagina) => {
          const from = pagina * PAGE;
          if (from >= 2500) return { ids: [], seguir: false };
          const url = `${cfg.baseUrl}/api/catalog_system/pub/products/search?${qs}&_from=${from}&_to=${Math.min(from + PAGE - 1, 2499)}&O=OrderByBestDiscountDESC`;
          const r = await pedir(url, m, lim, { accept: "application/json" });
          if (!r) return null;
          const total = Number(r.headers.get("resources")?.split("/")[1]);
          if (pagina === 0 && Number.isFinite(total)) m.totalesWeb[clave] = total;
          let lista: VtexProduct[] = [];
          try {
            lista = JSON.parse(r.body) as VtexProduct[];
          } catch {
            return null;
          }
          let conDesc = 0;
          for (const prod of lista) {
            const d = tieneDescuentoVtex(prod);
            if (d) conDesc++;
            const id = String(prod.productId);
            if (!fichasVistas.has(id)) {
              fichasVistas.add(id);
              m.fichasCrudas++;
              if (d) {
                m.fichasConDescuento++;
                registrarCrudo(m, `${cfg.slug}-${id}`, `${prod.productName ?? ""} | ${(prod.categories ?? [])[0] ?? ""}`);
              }
            }
          }
          for (const p of normalizarVtex(tienda, lista)) productos.set(p.id, p);
          if (lista.length > 0) paginasSinDescuento = conDesc === 0 ? paginasSinDescuento + 1 : 0;
          return {
            ids: lista.map((p) => String(p.productId)),
            seguir: lista.length === PAGE && (exhaustivo || paginasSinDescuento < 2) && (!Number.isFinite(total) || from + PAGE < total),
          };
        },
      );
    }),
  );
  return productos;
}

// =============================================
// Magento
// =============================================

async function crawlMagento(cfg: ConfigCatalogo, m: MetricasCatalogo, lim: Limitador) {
  const productos = new Map<string, Producto>();
  const tienda = cfg as unknown as ConfiguracionTienda;
  const fichasVistas = new Set<string>();

  await Promise.all(
    (cfg.listados ?? []).map(async (base) => {
      // Página 1 = URL limpia (igual que un navegador); el resto con ?p=N.
      const urlPagina = (p: number) => (p === 0 ? base : `${base}${base.includes("?") ? "&" : "?"}p=${p + 1}`);
      const procesar = (html: string) => {
        const $ = cheerio.load(html);
        const ids: string[] = [];
        $("li.product-item").each((_, el) => {
          const id =
            $(el).find(".product-item-info").first().attr("id")?.replace("product-item-info_", "") ||
            $(el).find("[data-product-id]").first().attr("data-product-id") ||
            "";
          ids.push(id);
          const desc = $(el).find('[data-price-type="oldPrice"], .old-price').length > 0;
          if (id && !fichasVistas.has(id)) {
            fichasVistas.add(id);
            m.fichasCrudas++;
            if (desc) {
              m.fichasConDescuento++;
              registrarCrudo(m, `${cfg.slug}-${id}`, $(el).find(".product-item-link").first().text().trim());
            }
          }
        });
        for (const p of normalizarMagento(tienda, html)) productos.set(p.id, p);
        const total = Number($(".toolbar-amount").first().text().match(/de\s+([\d.]+)/)?.[1]?.replace(/\./g, ""));
        const porPagina = ids.length;
        return { ids, total, porPagina };
      };

      const primera = await pedir(urlPagina(0), m, lim);
      if (!primera) return;
      const { total, porPagina } = procesar(primera.body);
      if (Number.isFinite(total)) m.totalesWeb[base] = total;
      const totalPaginas = Number.isFinite(total) && porPagina > 0 ? Math.ceil(total / porPagina) : undefined;
      await paginar(
        async (p) => {
          if (p === 0) return { ids: [] , seguir: true };
          const r = await pedir(urlPagina(p), m, lim);
          if (!r) return null;
          return { ids: procesar(r.body).ids };
        },
        { totalPaginas },
      );
    }),
  );
  return productos;
}

// =============================================
// Otras plataformas (Adidas, Puma, Grimoldi/Vans, Shopify, DigitalSport)
// =============================================

async function crawlOtras(cfg: ConfigCatalogo, m: MetricasCatalogo, lim: Limitador) {
  const productos = new Map<string, Producto>();
  const tienda = cfg as unknown as ConfiguracionTienda;
  const agregar = (lista: Producto[]) => {
    for (const p of lista) {
      if (!productos.has(p.id)) {
        m.fichasCrudas++;
        if (p.discount > 0) m.fichasConDescuento++;
      }
      productos.set(p.id, p);
    }
    return lista.map((p) => p.id);
  };

  if (cfg.plataforma === "adidas") {
    for (const q of cfg.busquedas ?? []) {
      let total: number | undefined;
      await paginar(async (p) => {
        if (total !== undefined && p * 48 >= total) return { ids: [], seguir: false };
        const r = await pedir(`${cfg.baseUrl}/api/search/taxonomy?sitePath=ar&query=${encodeURIComponent(q)}&start=${p * 48}`, m, lim, { accept: "application/json" });
        if (!r) return null;
        try {
          const data = JSON.parse(r.body) as AdidasResponse & { itemList?: { count?: number } };
          total = data.itemList?.count ?? total;
          if (p === 0 && total) m.totalesWeb[`q=${q}`] = total;
          return { ids: agregar(normalizarAdidas(tienda, data.itemList?.items ?? [])) };
        } catch {
          return null;
        }
      });
    }
  } else if (cfg.plataforma === "grimoldi") {
    for (const q of cfg.busquedas ?? []) {
      await paginar(async (p) => {
        const body = new URLSearchParams({ query: q, take: "50", skip: String(p * 50) });
        const r = await pedir(`${cfg.baseUrl}/Product/Results`, m, lim, {
          method: "POST",
          body: body.toString(),
          accept: "application/json",
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest" },
        });
        if (!r) return null;
        try {
          const data = JSON.parse(r.body) as { articulos?: GrimoldiArticulo[] };
          return { ids: agregar(normalizarGrimoldi(tienda, data.articulos ?? [])), seguir: (data.articulos ?? []).length > 0 };
        } catch {
          return null;
        }
      });
    }
  } else {
    for (const base of cfg.listados ?? []) {
      const sep = base.includes("?") ? "&" : "?";
      await paginar(async (p) => {
        const url =
          cfg.plataforma === "shopify" ? `${base}${sep}limit=250&page=${p + 1}` : `${base}${sep}page=${p + 1}`;
        const r = await pedir(url, m, lim, { accept: cfg.plataforma === "shopify" ? "application/json" : undefined });
        if (!r) return null;
        if (cfg.plataforma === "shopify") {
          try {
            const data = JSON.parse(r.body) as { products?: ShopifyProduct[] };
            return { ids: agregar(normalizarShopify(tienda, data.products ?? [])), seguir: (data.products ?? []).length > 0 };
          } catch {
            return null;
          }
        }
        const lista = cfg.plataforma === "puma" ? normalizarPuma(tienda, r.body) : normalizarDigitalSport(tienda, r.body);
        return { ids: agregar(lista) };
      });
    }
  }
  return productos;
}

// =============================================
// API pública
// =============================================

/**
 * @param exhaustivo si es true no corta al dejar de ver ofertas en listados ordenados por descuento
 *   (lo usa la auditoría para medir la verdad completa).
 */
export async function recorrerCatalogo(cfg: ConfigCatalogo, { exhaustivo = false }: { exhaustivo?: boolean } = {}) {
  const m = nuevaMetrica(cfg);
  const lim = new Limitador(CONCURRENCIA_POR_TIENDA);
  const t0 = Date.now();
  let productos: Map<string, Producto>;
  try {
    if (cfg.plataforma === "demandware") productos = await crawlDemandware(cfg, m, lim, exhaustivo);
    else if (cfg.plataforma === "vtex") productos = await crawlVtex(cfg, m, lim, exhaustivo);
    else if (cfg.plataforma === "magento") productos = await crawlMagento(cfg, m, lim);
    else productos = await crawlOtras(cfg, m, lim);
  } catch (error) {
    m.errores.push(`fatal: ${error instanceof Error ? error.message : error}`);
    productos = new Map();
  }
  const lista = Array.from(productos.values());
  m.productos = lista.length;
  m.conDescuento = lista.filter((p) => p.discount >= 1).length;
  for (const [id, etiqueta] of idsCrudosConDescuento.get(m) ?? []) {
    if (!productos.has(id)) {
      m.descartadasConDescuento++;
      if (m.muestraDescartadas.length < 15) m.muestraDescartadas.push(`${id} ${etiqueta}`);
    }
  }
  m.ms = Date.now() - t0;
  m.errores = m.errores.slice(0, 20);
  return { productos: lista, metricas: m };
}

export function catalogosActivos(slug?: string, { excluirLocales = false }: { excluirLocales?: boolean } = {}) {
  return CATALOGOS.filter((c) => (!slug || c.slug === slug) && !(excluirLocales && c.requiereIpLocal && !slug));
}

export function catalogosLocales() {
  return CATALOGOS.filter((c) => c.requiereIpLocal);
}

/** Tiendas configuradas en tiendas-externas que aún no tienen recorrido de catálogo. */
export function tiendasSinCatalogo() {
  const conCatalogo = new Set(CATALOGOS.map((c) => c.slug));
  return tiendasExternas.filter((t) => !conCatalogo.has(t.slug)).map((t) => t.slug);
}
