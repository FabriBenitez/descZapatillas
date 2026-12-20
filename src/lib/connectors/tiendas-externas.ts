import * as cheerio from "cheerio";

import { enriquecerProductosConTalles, extraerTallesMagento } from "@/lib/connectors/talles-detalle";
import { esZapatilla, normalizarTexto } from "@/lib/formato";
import type { Producto, TipoOferta } from "@/types/producto";

type PlataformaTienda =
  | "vtex"
  | "demandware"
  | "magento"
  | "digitalsport"
  | "shopify"
  | "grimoldi"
  | "adidas"
  | "puma";

export interface ConfiguracionTienda {
  slug: string;
  nombre: string;
  baseUrl: string;
  plataforma: PlataformaTienda;
  provincia?: string;
  siteId?: string;
  categoryId?: string;
  urlProductos?: string;
  /** Cantidad total de páginas a scrapear para esta tienda (override del default) */
  paginasTotales?: number;
}

interface VtexOffer {
  Price?: number;
  ListPrice?: number;
  AvailableQuantity?: number;
  IsAvailable?: boolean;
}

interface VtexSeller {
  commertialOffer?: VtexOffer;
}

interface VtexSku {
  itemId?: string;
  name?: string;
  Talle?: string[];
  Talles?: string[];
  Size?: string[];
  Calzado?: string[];
  variations?: string[];
  images?: { imageUrl?: string }[];
  sellers?: VtexSeller[];
  [key: string]: unknown;
}

export interface VtexProduct {
  productId?: string;
  productName?: string;
  brand?: string;
  categories?: string[];
  link?: string;
  items?: VtexSku[];
  Color?: string[];
  Genero?: string[];
  "Género"?: string[];
}

interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  compare_at_price: string | null;
  available: boolean;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  vendor?: string;
  product_type?: string;
  tags?: string[];
  variants?: ShopifyVariant[];
  images?: Array<{ src?: string }>;
}

export interface GrimoldiArticulo {
  idArticulo?: number;
  codigo?: string;
  nombre: string;
  descripcion?: string;
  precioActual?: number;
  precioAnterior?: number;
  porcentajeDescuento?: number;
  imagenUrl?: string;
  url?: string;
  atributoMarca?: string;
  atributoCategoria?: string;
  atributoColorWeb?: string;
  atributoGenero?: string;
}

interface AdidasProductItem {
  productId?: string;
  displayName?: string;
  price?: number;
  salePrice?: number;
  salePercentage?: string;
  image?: { src?: string };
  link?: string;
  availableSizes?: string[];
  color?: string;
  subTitle?: string;
}

export interface AdidasResponse {
  itemList?: {
    items?: AdidasProductItem[];
  };
}

interface GtmProduct {
  item_id?: string;
  item_name?: string;
  item_brand?: string;
  item_list_id?: string;
  item_list_name?: string;
  price?: number;
}

interface OpcionesBusqueda {
  query?: string;
  size?: number;
  pagina?: number;
  evitarTalles?: boolean;
}

const VTEX_PAGE_SIZE = 50;
const DEMANDWARE_PAGE_SIZE = 36;
const FETCH_TIMEOUT_MS = 15000;

export const tiendasExternas: ConfiguracionTienda[] = [
  {
    slug: "stockcenter",
    nombre: "StockCenter",
    baseUrl: "https://www.stockcenter.com.ar",
    plataforma: "demandware",
    siteId: "Sites-StockCenter-Site",
  },
  {
    slug: "solodeportes",
    nombre: "Solo Deportes",
    baseUrl: "https://www.solodeportes.com.ar",
    plataforma: "magento",
    urlProductos:
      "https://www.solodeportes.com.ar/ofertas/calzado.html",
    paginasTotales: 70,
  },
  {
    slug: "opensports",
    nombre: "OpenSports",
    baseUrl: "https://www.opensports.com.ar",
    plataforma: "magento",
    urlProductos: "https://www.opensports.com.ar/ofertas.html",
    paginasTotales: 50,
  },
  {
    slug: "tiendafuencarral",
    nombre: "Tienda Fuencarral",
    baseUrl: "https://www.tiendafuencarral.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "tripstore",
    nombre: "Trip Store",
    baseUrl: "https://www.tripstore.com.ar",
    plataforma: "magento",
    urlProductos: "https://www.tripstore.com.ar/ofertas.html",
    paginasTotales: 30,
  },
  {
    slug: "dionysos",
    nombre: "Dionysos",
    baseUrl: "https://www.digitalsport.com.ar",
    plataforma: "digitalsport",
    urlProductos: "https://www.digitalsport.com.ar/dionysos/prods/?category[1]=1",
    paginasTotales: 10,
  },
  {
    slug: "reebok",
    nombre: "Reebok",
    baseUrl: "https://reebok.com.ar",
    plataforma: "shopify",
    urlProductos: "https://reebok.com.ar/collections/calzado/products.json",
    paginasTotales: 5,
  },
  {
    slug: "asics",
    nombre: "Asics",
    baseUrl: "https://www.asics.com.ar",
    plataforma: "vtex",
    paginasTotales: 20,
  },
  {
    slug: "underarmour",
    nombre: "Under Armour",
    baseUrl: "https://www.underarmour.com.ar",
    plataforma: "demandware",
    siteId: "Sites-UnderArmour-Site",
    paginasTotales: 20,
  },
  {
    slug: "vans",
    nombre: "Vans",
    baseUrl: "https://www.vans.com.ar",
    plataforma: "grimoldi",
    paginasTotales: 20,
  },
  {
    slug: "fila",
    nombre: "Fila",
    baseUrl: "https://tienda.fila.com.ar",
    plataforma: "vtex",
    paginasTotales: 20,
  },
  {
    slug: "newbalance",
    nombre: "New Balance",
    baseUrl: "https://www.newbalance.com.ar",
    plataforma: "demandware",
    siteId: "Sites-NewBalance-Site",
    paginasTotales: 20,
  },
  {
    slug: "topper",
    nombre: "Topper",
    baseUrl: "https://www.topper.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "adidas",
    nombre: "Adidas",
    baseUrl: "https://www.adidas.com.ar",
    plataforma: "adidas",
    paginasTotales: 25,
  },
  {
    slug: "puma",
    nombre: "Puma",
    baseUrl: "https://ar.puma.com",
    plataforma: "puma",
    urlProductos: "https://ar.puma.com/calzado/zapatillas.html",
    paginasTotales: 20,
  },
  {
    slug: "newsport",
    nombre: "New Sport",
    baseUrl: "https://www.newsport.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "chelsea",
    nombre: "Chelsea",
    baseUrl: "https://www.chelsea.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "sevensport",
    nombre: "Seven Sport",
    baseUrl: "https://www.sevensport.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "sportline",
    nombre: "SportLine",
    baseUrl: "https://www.sportline.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "sporting",
    nombre: "Sporting",
    baseUrl: "https://www.sporting.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
  {
    slug: "dashdeportes",
    nombre: "Dash Deportes",
    baseUrl: "https://www.dashdeportes.com.ar",
    plataforma: "vtex",
    paginasTotales: 30,
  },
];

function limpiarTexto(valor: string | undefined) {
  return (valor ?? "").replace(/\s+/g, " ").trim();
}

function leerNumero(valor: unknown) {
  if (typeof valor === "number" && Number.isFinite(valor)) {
    return valor;
  }

  if (typeof valor !== "string") {
    return 0;
  }

  const limpio = valor.replace(/[^\d,.-]/g, "");
  const normalizado = /^\d+\.\d{1,2}$/.test(limpio)
    ? limpio
    : limpio.replace(/\./g, "").replace(",", ".");
  const numero = Number(normalizado);

  return Number.isFinite(numero) ? numero : 0;
}

function leerDescuento(valor: string | undefined) {
  const descuento = Number((valor ?? "").replace(/[^\d]/g, ""));

  return Number.isFinite(descuento) ? descuento : 0;
}


function calcularDescuento(precio: number, precioLista: number) {
  if (!precioLista || precioLista <= precio) {
    return 0;
  }

  return Math.round(((precioLista - precio) / precioLista) * 100);
}

function inferirTipoOferta(descuento: number): TipoOferta {
  if (descuento >= 50) {
    return "liquidacion";
  }

  if (descuento >= 30) {
    return "outlet";
  }

  return "temporada";
}

function inferirGenero(textoBase: string) {
  const texto = normalizarTexto(textoBase);

  if (texto.includes("mujer")) {
    return "Mujer";
  }

  if (texto.includes("hombre")) {
    return "Hombre";
  }

  if (texto.includes("nino") || texto.includes("kids")) {
    return "Ninos";
  }

  return "Unisex";
}

function absolutizarUrl(baseUrl: string, url: string | undefined) {
  if (!url) {
    return "";
  }

  if (url.startsWith("http")) {
    return url;
  }

  return `${baseUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

function crearProductoBase(
  tienda: ConfiguracionTienda,
  datos: Omit<
    Producto,
    "storeSlug" | "storeName" | "province" | "updatedAt" | "priceHistory"
  >,
): Producto {
  const fechaActualizacion = new Date().toISOString();

  return {
    ...datos,
    storeSlug: tienda.slug,
    storeName: tienda.nombre,
    province: tienda.provincia ?? "Buenos Aires",
    updatedAt: fechaActualizacion,
    priceHistory: [
      {
        fecha: fechaActualizacion,
        precio: datos.price,
        precioAnterior: datos.listPrice,
        descuento: datos.discount,
      },
    ],
  };
}

function tieneStockVtex(oferta: VtexOffer | undefined) {
  return Boolean(oferta?.IsAvailable) || leerNumero(oferta?.AvailableQuantity) > 0;
}

function obtenerOfertaSkuVtex(item: VtexSku): VtexOffer | undefined {
  if (!item.sellers || item.sellers.length === 0) {
    return undefined;
  }
  // Priorizar el seller que tenga stock y mejor descuento
  const conStock = item.sellers.find((s) => tieneStockVtex(s.commertialOffer));
  return (conStock ?? item.sellers[0])?.commertialOffer;
}

function obtenerTallesDisponiblesVtex(items: VtexSku[] = []) {
  const talles = new Set<string>();

  items.forEach((item) => {
    const oferta = obtenerOfertaSkuVtex(item);

    if (!tieneStockVtex(oferta)) {
      return;
    }

    const candidatos = [
      ...(item.Talle ?? []),
      ...(item.Talles ?? []),
      ...(item.Size ?? []),
      ...(item.Calzado ?? []),
    ];

    if (candidatos.length > 0) {
      candidatos.forEach((talle) => {
        const talleLimpio = limpiarTexto(String(talle));
        if (talleLimpio) {
          talles.add(talleLimpio);
        }
      });
    } else if (item.name) {
      // Fallback: extraer talle numérico del nombre del SKU (ej: "39", "40.5", "Talle 41")
      const match = item.name.match(/\b(2\d|3\d|4\d(?:[.,]5)?)\b/);
      if (match) {
        talles.add(match[1].replace(",", "."));
      }
    }
  });

  return Array.from(talles);
}

function elegirSkuVtex(items: VtexSku[] = []) {
  return items
    .map((sku) => {
      const oferta = obtenerOfertaSkuVtex(sku);
      const precio = leerNumero(oferta?.Price);

      return oferta && precio ? { sku, oferta } : null;
    })
    .filter((item): item is { sku: VtexSku; oferta: VtexOffer } =>
      Boolean(item),
    )
    .sort((a, b) => {
      const aDisponible =
        tieneStockVtex(a.oferta);
      const bDisponible =
        tieneStockVtex(b.oferta);

      if (aDisponible !== bDisponible) {
        return aDisponible ? -1 : 1;
      }

      return (
        calcularDescuento(leerNumero(b.oferta.Price), leerNumero(b.oferta.ListPrice)) -
        calcularDescuento(leerNumero(a.oferta.Price), leerNumero(a.oferta.ListPrice))
      );
    })[0];
}

function obtenerCategoriaVtex(producto: VtexProduct) {
  const catRaw = producto.categories?.join(" ") ?? "";
  const catNorm = normalizarTexto(catRaw);
  if (catNorm.includes("botin") || catNorm.includes("futbol") || catNorm.includes("futsal")) {
    return "Botines";
  }
  if (catNorm.includes("zapatilla") || catNorm.includes("sneaker") || catNorm.includes("running") || catNorm.includes("training") || catNorm.includes("calzado")) {
    return "Zapatillas";
  }
  return limpiarTexto(producto.categories?.[0]?.replace(/\//g, " ")) || "";
}

export function normalizarVtex(tienda: ConfiguracionTienda, productos: VtexProduct[]) {
  return productos.flatMap((producto): Producto[] => {
    const idBase = limpiarTexto(producto.productId);
    const nombre = limpiarTexto(producto.productName);
    const skuConOferta = elegirSkuVtex(producto.items);

    if (!idBase || !nombre || !skuConOferta) {
      return [];
    }

    const { sku, oferta } = skuConOferta;
    const precio = leerNumero(oferta.Price);
    const precioLista = leerNumero(oferta.ListPrice) || precio;
    const descuento = calcularDescuento(precio, precioLista);
    const imagen = sku.images?.find((image) => image.imageUrl)?.imageUrl;
    const talles = obtenerTallesDisponiblesVtex(producto.items);
    const category = obtenerCategoriaVtex(producto);

    if (!precio || !imagen || !producto.link || !esZapatilla(nombre, category)) {
      return [];
    }

    return [
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: limpiarTexto(producto.brand),
        category: category,
        gender: producto["Género"]?.[0] || producto.Genero?.[0] || inferirGenero(nombre),
        color: limpiarTexto(producto.Color?.[0]),
        size: talles[0],
        sizes: talles,
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: imagen,
        productUrl: producto.link,
        available: talles.length > 0 || tieneStockVtex(oferta),
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    ];
  });
}

function leerGtmProducto(valor: string | undefined): GtmProduct | null {
  if (!valor) {
    return null;
  }

  try {
    const datos = JSON.parse(valor) as unknown;

    if (!Array.isArray(datos) || !datos[0] || typeof datos[0] !== "object") {
      return null;
    }

    return datos[0] as GtmProduct;
  } catch {
    return null;
  }
}

export function normalizarDemandware(tienda: ConfiguracionTienda, html: string) {
  const $ = cheerio.load(html);
  const productos = new Map<string, Producto>();

  $(".product[data-pid]").each((_, elemento) => {
    const producto = $(elemento);
    const idBase = limpiarTexto(producto.attr("data-pid"));
    const gtm = leerGtmProducto(producto.find("input.productGtmData").attr("value"));
    const nombre =
      limpiarTexto(producto.find(".pdp-link .link").first().text()) ||
      limpiarTexto(gtm?.item_name);
    const id = idBase || limpiarTexto(gtm?.item_id);

    if (!id || !nombre) {
      return;
    }

    const enlace = producto.find(".pdp-link .link").first().attr("href");
    const imagen =
      producto.find("img.tile-image").first().attr("src") ||
      producto.find("img.tile-image").first().attr("data-src") ||
      producto.find("img.primary-image").first().attr("src") ||
      producto.find("img.primary-image").first().attr("data-src") ||
      producto.find("img.product-image").first().attr("src") ||
      producto.find("picture source").first().attr("srcset")?.split(" ")[0] ||
      producto.find("img").first().attr("src") ||
      producto.find("img").first().attr("data-src");
    const precio =
      leerNumero(producto.find(".sales .value").first().attr("content")) ||
      leerNumero(producto.find(".sales").first().text()) ||
      leerNumero(gtm?.price);
    const precioLista =
      leerNumero(producto.find(".strike-through .value").first().attr("content")) ||
      precio;
    const descuento =
      leerDescuento(producto.find(".discount-percentage").first().text()) ||
      leerDescuento(producto.find("fieldset legend").first().text()) ||
      calcularDescuento(precio, precioLista);

    const categoria = limpiarTexto(gtm?.item_list_name) || "Zapatillas";

    if (!precio || !imagen || !enlace || !esZapatilla(nombre, categoria)) {
      return;
    }

    productos.set(
      id,
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${id}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: limpiarTexto(gtm?.item_brand) || tienda.nombre || nombre.split(" ")[1] || "",
        category: categoria,
        gender: inferirGenero(`${gtm?.item_list_id ?? ""} ${nombre}`),
        color: "",
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: absolutizarUrl(tienda.baseUrl, imagen),
        productUrl: absolutizarUrl(tienda.baseUrl, enlace),
        available: producto.find(".out-of-stock").length === 0,
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    );
  });

  return Array.from(productos.values());
}

export function normalizarMagento(tienda: ConfiguracionTienda, html: string) {
  const $ = cheerio.load(html);
  const productos = new Map<string, Producto>();

  $("li.product-item").each((_, elemento) => {
    const producto = $(elemento);
    const contenedor = producto.find(".product-item-info").first();
    const idBase =
      limpiarTexto(contenedor.attr("id")?.replace("product-item-info_", "")) ||
      limpiarTexto(
        producto.find("[data-product-id]").first().attr("data-product-id"),
      );
    const nombre = limpiarTexto(producto.find(".product-item-link").first().text());
    const enlace = producto.find(".product-item-link").first().attr("href");
    const imagen =
      producto.find("img.product-image-photo").first().attr("src") ||
      producto.find("img.product-image-photo").first().attr("data-src");
    const precio =
      leerNumero(
        producto
          .find('[data-price-type="finalPrice"]')
          .first()
          .attr("data-price-amount"),
      ) || leerNumero(producto.find(".special-price .price").first().text());
    const precioLista =
      leerNumero(
        producto
          .find('[data-price-type="oldPrice"]')
          .first()
          .attr("data-price-amount"),
      ) ||
      leerNumero(producto.find(".old-price .price").first().text()) ||
      precio;
    const marca =
      limpiarTexto(producto.find(".listing-brands img.brand").first().attr("alt")) ||
      limpiarTexto(producto.find("img.brand").first().attr("alt")) ||
      nombre.split(" ")[1] ||
      "";

    const nombreLower = nombre.toLowerCase();
    const categoriaDetectada = nombreLower.includes("botin") || nombreLower.includes("botín")
      ? "Botines"
      : "Zapatillas";

    if (!idBase || !nombre || !precio || !imagen || !enlace || !esZapatilla(nombre, categoriaDetectada)) {
      return;
    }

    const descuento = calcularDescuento(precio, precioLista);
    const tallesCard = extraerTallesMagento($.html(elemento));

    productos.set(
      idBase,
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: marca,
        category: categoriaDetectada,
        size: tallesCard[0],
        sizes: tallesCard.length > 0 ? tallesCard : undefined,
        gender: inferirGenero(nombre),
        color: "",
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: absolutizarUrl(tienda.baseUrl, imagen),
        productUrl: absolutizarUrl(tienda.baseUrl, enlace),
        available: true,
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    );
  });

  return Array.from(productos.values());
}

export function normalizarDigitalSport(tienda: ConfiguracionTienda, html: string) {
  const $ = cheerio.load(html);
  const productos = new Map<string, Producto>();

  $("a.product[productid]").each((_, elemento) => {
    const producto = $(elemento);
    const idBase = limpiarTexto(producto.attr("productid"));
    const nombre =
      limpiarTexto(producto.attr("data-title")) ||
      limpiarTexto(producto.find("h3").first().text());
    const precio = leerNumero(producto.attr("data-price"));
    const imagen =
      producto.find("img.img").first().attr("data-src") ||
      producto.find("img.img").first().attr("src");
    const enlace = producto.attr("href");
    const marca =
      limpiarTexto(producto.attr("data-brand")) ||
      limpiarTexto(producto.find(".brand").first().text());
    const textoCard = producto.text();
    const tagsText = producto.find(".tag, .tag_container").text();
    let precioLista =
      leerNumero(textoCard.match(/antes\s*\$?\s*([\d.,]+)/i)?.[1]) || precio;
    const descuento =
      leerDescuento(textoCard.match(/-\s*(\d+)%/)?.[1]) ||
      leerDescuento(tagsText.match(/(\d+)%\s*off/i)?.[1]) ||
      leerDescuento(textoCard.match(/(\d+)%\s*off/i)?.[1]) ||
      calcularDescuento(precio, precioLista);

    if (descuento > 0 && precioLista <= precio) {
      precioLista = Math.round(precio / (1 - descuento / 100));
    }

    const categoryReal =
      limpiarTexto(producto.attr("data-category")) || "Zapatillas";

    if (!idBase || !nombre || !esZapatilla(nombre, categoryReal) || !precio || !imagen || !enlace) {
      return;
    }

    productos.set(
      idBase,
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: marca,
        category: "Zapatillas",
        gender: inferirGenero(nombre),
        color: "",
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: absolutizarUrl(tienda.baseUrl, imagen),
        productUrl: absolutizarUrl(tienda.baseUrl, enlace),
        available: true,
        freeShipping: /envio gratis/i.test(textoCard),
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    );
  });

  return Array.from(productos.values());
}

export function normalizarShopify(tienda: ConfiguracionTienda, productos: ShopifyProduct[]) {
  return productos.flatMap((producto): Producto[] => {
    const idBase = String(producto.id);
    const nombre = limpiarTexto(producto.title);
    const category = limpiarTexto(producto.product_type) || "Zapatillas";

    if (!idBase || !nombre || !esZapatilla(nombre, category)) {
      return [];
    }

    const availableVariants = producto.variants?.filter((v) => v.available) || [];
    const mainVariant = availableVariants[0] || producto.variants?.[0];
    const precio = leerNumero(mainVariant?.price);
    let precioLista = leerNumero(mainVariant?.compare_at_price) || precio;
    let descuento = calcularDescuento(precio, precioLista);

    // Si compare_at_price es igual al precio, buscar porcentaje de descuento en los tags
    if (descuento === 0 && producto.tags) {
      for (const tag of producto.tags) {
        const match = tag.match(/(\d+)\s*(?:off|%)/i);
        if (match) {
          const pct = parseInt(match[1], 10);
          if (pct >= 5 && pct <= 90) {
            descuento = pct;
            precioLista = Math.round(precio / (1 - pct / 100));
            break;
          }
        }
      }
    }

    const imagen = producto.images?.[0]?.src;
    const enlace = `/products/${producto.handle}`;

    if (!precio || !imagen) {
      return [];
    }

    const talles = Array.from(
      new Set(
        availableVariants
          .map((v) => {
            const parts = v.title.split("/");
            return limpiarTexto(parts[parts.length - 1]);
          })
          .filter(Boolean),
      ),
    );

    return [
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: limpiarTexto(producto.vendor) || tienda.nombre,
        category: category,
        gender: inferirGenero(`${producto.tags?.join(" ") ?? ""} ${nombre}`),
        color: "",
        size: talles[0],
        sizes: talles.length > 0 ? talles : undefined,
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: imagen,
        productUrl: absolutizarUrl(tienda.baseUrl, enlace),
        available: availableVariants.length > 0,
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    ];
  });
}

export function normalizarGrimoldi(tienda: ConfiguracionTienda, articulos: GrimoldiArticulo[]) {
  return articulos.flatMap((articulo): Producto[] => {
    const idBase = String(articulo.idArticulo || articulo.codigo?.replace(/\s+/g, "_") || "");
    const nombreArticulo = limpiarTexto(articulo.nombre);
    const marca = limpiarTexto(articulo.atributoMarca) || tienda.nombre;
    const nombre = nombreArticulo.toLowerCase().startsWith(marca.toLowerCase())
      ? nombreArticulo
      : `${marca} ${nombreArticulo}`;
    const categoria = limpiarTexto(articulo.atributoCategoria) || "Zapatillas";

    if (!idBase || !nombreArticulo || !esZapatilla(nombre, categoria)) {
      return [];
    }

    const precio = leerNumero(articulo.precioActual);
    const precioLista = leerNumero(articulo.precioAnterior) || precio;
    const descuento =
      leerDescuento(String(articulo.porcentajeDescuento)) ||
      calcularDescuento(precio, precioLista);
    const imagen = articulo.imagenUrl;
    const enlace = articulo.url;

    if (!precio || !imagen || !enlace) {
      return [];
    }

    return [
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: marca,
        category: categoria,
        gender: inferirGenero(`${articulo.atributoGenero ?? ""} ${nombre}`),
        color: limpiarTexto(articulo.atributoColorWeb),
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: absolutizarUrl(tienda.baseUrl, imagen),
        productUrl: absolutizarUrl(tienda.baseUrl, enlace),
        available: true,
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    ];
  });
}

export function normalizarAdidas(tienda: ConfiguracionTienda, items: AdidasProductItem[]) {
  return items.flatMap((item): Producto[] => {
    const idBase = limpiarTexto(item.productId);
    const nombre = limpiarTexto(item.displayName);
    const category = "Zapatillas";

    if (!idBase || !nombre || !esZapatilla(nombre, category)) {
      return [];
    }

    const precio = leerNumero(item.salePrice) || leerNumero(item.price);
    const precioLista = leerNumero(item.price) || precio;
    const descuento =
      leerDescuento(item.salePercentage) ||
      calcularDescuento(precio, precioLista);
    const imagen = item.image?.src;
    const enlace = item.link;

    if (!precio || !imagen || !enlace) {
      return [];
    }

    const talles = (item.availableSizes || [])
      .filter((s) => s && s !== "hidden")
      .map((s) => s.split("(")[0].trim());

    return [
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: "Adidas",
        category,
        gender: inferirGenero(`${item.subTitle ?? ""} ${nombre}`),
        color: limpiarTexto(item.color),
        size: talles[0],
        sizes: talles.length > 0 ? talles : undefined,
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: imagen,
        productUrl: absolutizarUrl(tienda.baseUrl, enlace),
        available: true,
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    ];
  });
}

export function normalizarPuma(tienda: ConfiguracionTienda, html: string) {
  const $ = cheerio.load(html);
  const productos = new Map<string, Producto>();

  $("a.product-tile, a[class*='product-tile']").each((_, elemento) => {
    const tile = $(elemento);
    const href = tile.attr("href");
    const idMatch = href?.match(/\/(\d+)\.html/);
    const idBase = idMatch ? idMatch[1] : undefined;

    if (!idBase || !href) {
      return;
    }

    const imagen =
      tile.find("img").first().attr("src") ||
      tile.find("img").first().attr("data-src") ||
      tile.find("picture source").first().attr("srcset")?.split(" ")[0] ||
      tile.find("source").first().attr("srcset")?.split(" ")[0];

    let nombre =
      limpiarTexto(tile.find("h3").first().text()) ||
      limpiarTexto(tile.find("[class*='title'], [class*='name']").first().text());

    if (!nombre) {
      const textoCompleto = tile.text();
      const matchZapa = textoCompleto.match(/Zapatillas[^\$]+/i);
      nombre = matchZapa ? matchZapa[0].trim() : "";
    }

    nombre = nombre.split("$")[0].replace(/\.[a-zA-Z0-9_-]+\{[^}]*\}/g, "").trim();

    // Validar que sea calzado ANTES de transformar el nombre
    if (!nombre || !esZapatilla(nombre, "Zapatillas")) {
      return;
    }

    if (!nombre.toLowerCase().startsWith("zapatilla") && !nombre.toLowerCase().startsWith("puma")) {
      nombre = `Zapatillas Puma ${nombre}`;
    }

    const textoCard = tile.text();
    const pctMatch = textoCard.match(/-\s*(\d+)%/);
    const matchesPrecios = textoCard.match(/\$\s*[\d.,]+/g) || [];
    const preciosNumericos = matchesPrecios
      .map((p) => leerNumero(p))
      .filter((n) => n > 1000);

    const precio = preciosNumericos[preciosNumericos.length - 1] || 0;
    let precioLista = preciosNumericos[0] || precio;
    let descuento = calcularDescuento(precio, precioLista);

    if (pctMatch) {
      const pct = parseInt(pctMatch[1], 10);
      if (pct > 0) {
        descuento = pct;
        if (precioLista <= precio) {
          precioLista = Math.round(precio / (1 - pct / 100));
        }
      }
    }

    if (!precio || !imagen) {
      return;
    }

    productos.set(
      idBase,
      crearProductoBase(tienda, {
        id: `${tienda.slug}-${idBase}`,
        name: nombre,
        normalizedName: normalizarTexto(nombre),
        brand: "Puma",
        category: "Zapatillas",
        gender: inferirGenero(nombre),
        color: "",
        price: precio,
        listPrice: precioLista,
        discount: descuento,
        imageUrl: imagen,
        productUrl: absolutizarUrl(tienda.baseUrl, href),
        available: true,
        freeShipping: false,
        offerType: inferirTipoOferta(descuento),
        historicalBestPrice: precio,
      }),
    );
  });

  return Array.from(productos.values());
}

function construirUrlTienda(
  tienda: ConfiguracionTienda,
  { query = "zapatillas", size, pagina = 0 }: OpcionesBusqueda = {},
) {
  const queryNorm = (query || "").trim().toLowerCase();
  const esBusquedaGeneral = !queryNorm || ["zapatillas", "calzado", "sale", "outlet", "ofertas", "descuentos", "liquidación", "liquidacion"].includes(queryNorm);
  const esBusquedaEspecifica = !esBusquedaGeneral;

  // Respetar límite total de páginas configuradas para la tienda
  if (tienda.paginasTotales && pagina >= tienda.paginasTotales) {
    return null;
  }

  if (tienda.plataforma === "vtex") {
    const pageSize = size ?? VTEX_PAGE_SIZE;
    const from = pagina * pageSize;
    // VTEX limita _from a máximo 2500
    if (from >= 2500) {
      return null;
    }

    const parametros = new URLSearchParams({
      _from: String(from),
      _to: String(Math.min(from + pageSize - 1, 2499)),
      O: "OrderByBestDiscountDESC",
    });

    return `${tienda.baseUrl}/api/catalog_system/pub/products/search?ft=${encodeURIComponent(query)}&${parametros}`;
  }

  if (tienda.plataforma === "adidas") {
    const start = pagina * 48;
    return `${tienda.baseUrl}/api/search/taxonomy?sitePath=ar&query=${encodeURIComponent(query)}&start=${start}`;
  }

  if (tienda.plataforma === "puma") {
    const page = pagina + 1;
    if (!esBusquedaEspecifica && tienda.urlProductos) {
      const sep = tienda.urlProductos.includes("?") ? "&" : "?";
      return `${tienda.urlProductos}${sep}page=${page}`;
    }
    return `${tienda.baseUrl}/calzado/zapatillas.html?page=${page}`;
  }

  if (tienda.plataforma === "shopify") {
    const page = pagina + 1;
    if (!esBusquedaEspecifica && tienda.urlProductos) {
      const sep = tienda.urlProductos.includes("?") ? "&" : "?";
      return `${tienda.urlProductos}${sep}limit=250&page=${page}`;
    }
    return `${tienda.baseUrl}/products.json?limit=250&page=${page}`;
  }

  if (tienda.plataforma === "grimoldi") {
    return `${tienda.baseUrl}/Product/Results`;
  }

  if (tienda.plataforma === "magento") {
    if (!esBusquedaEspecifica && tienda.urlProductos) {
      // Agregar paginación a la URL de productos (ej: ofertas/calzado.html?p=2)
      const separator = tienda.urlProductos.includes("?") ? "&" : "?";
      return pagina > 0
        ? `${tienda.urlProductos}${separator}p=${pagina + 1}`
        : tienda.urlProductos;
    }
    const params = new URLSearchParams({
      q: query,
    });
    if (pagina > 0) {
      params.set("p", String(pagina + 1));
    }
    return `${tienda.baseUrl}/catalogsearch/result/?${params}`;
  }

  if (tienda.plataforma === "digitalsport") {
    const page = pagina + 1;
    if (!esBusquedaEspecifica && tienda.urlProductos) {
      const sep = tienda.urlProductos.includes("?") ? "&" : "?";
      return `${tienda.urlProductos}${sep}page=${page}`;
    }
    const params = new URLSearchParams({
      q: query,
      page: String(page),
    });
    let path = "/search/";
    if (tienda.slug === "dionysos") {
      path = "/dionysos/search/";
    } else if (tienda.slug === "blast") {
      path = "/blast/search/";
    }
    return `${tienda.baseUrl}${path}?${params}`;
  }

  // Demandware
  const pageSize = size ?? DEMANDWARE_PAGE_SIZE;
  const qFinal = tienda.slug === "underarmour" && query === "zapatillas" ? "outlet" : query;
  const parametros = new URLSearchParams({
    q: qFinal,
    srule: "product-discount",
    start: String(pagina * pageSize),
    sz: String(pageSize),
  });

  if (tienda.categoryId) {
    parametros.set("cgid", tienda.categoryId);
  }

  return `${tienda.baseUrl}/on/demandware.store/${tienda.siteId}/default/Search-UpdateGrid?${parametros}`;
}

export function obtenerTiendaExterna(slug: string) {
  return tiendasExternas.find((tienda) => tienda.slug === slug) ?? null;
}

export async function obtenerOfertasTiendaExterna(
  tienda: ConfiguracionTienda,
  opciones: OpcionesBusqueda = {},
) {
  const url = construirUrlTienda(tienda, opciones);
  if (!url) {
    return [];
  }

  if (tienda.plataforma === "grimoldi") {
    const pageSize = opciones.size ?? 50;
    const skip = (opciones.pagina ?? 0) * pageSize;
    const body = new URLSearchParams({
      query: opciones.query ?? "zapatillas",
      take: String(pageSize),
      skip: String(skip),
    });

    const respuesta = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
      },
      body: body.toString(),
      next: {
        revalidate: 60 * 60,
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!respuesta.ok) {
      throw new Error(
        `${tienda.nombre} respondio ${respuesta.status} al consultar ofertas`,
      );
    }

    const data = (await respuesta.json()) as { articulos?: GrimoldiArticulo[] };
    return normalizarGrimoldi(tienda, data.articulos ?? []);
  }

  const respuesta = await fetch(url, {
    headers: {
      Accept:
        tienda.plataforma === "vtex" ||
        tienda.plataforma === "shopify" ||
        tienda.plataforma === "adidas"
          ? "application/json"
          : "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    },
    next: {
      revalidate: 60 * 60,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!respuesta.ok) {
    throw new Error(
      `${tienda.nombre} respondio ${respuesta.status} al consultar ofertas`,
    );
  }

  if (tienda.plataforma === "vtex") {
    const productos = (await respuesta.json()) as VtexProduct[];

    return normalizarVtex(tienda, productos);
  }

  if (tienda.plataforma === "adidas") {
    const data = (await respuesta.json()) as AdidasResponse;

    return normalizarAdidas(tienda, data.itemList?.items ?? []);
  }

  if (tienda.plataforma === "shopify") {
    const data = (await respuesta.json()) as { products?: ShopifyProduct[] };

    return normalizarShopify(tienda, data.products ?? []);
  }

  const html = await respuesta.text();

  if (tienda.plataforma === "puma") {
    return normalizarPuma(tienda, html);
  }

  if (tienda.plataforma === "magento") {
    return enriquecerProductosConTalles(
      normalizarMagento(tienda, html),
      "magento",
      opciones.evitarTalles ? 0 : 10
    );
  }

  if (tienda.plataforma === "digitalsport") {
    return enriquecerProductosConTalles(
      normalizarDigitalSport(tienda, html),
      "digitalsport",
      opciones.evitarTalles ? 0 : 10
    );
  }

  return enriquecerProductosConTalles(
    normalizarDemandware(tienda, html),
    "demandware",
    opciones.evitarTalles ? 0 : 10
  );
}

export async function obtenerTodasLasOfertasTiendasExternas({
  paginas = 1,
  query = "zapatillas",
  evitarTalles = false,
  slugTienda,
}: {
  paginas?: number;
  query?: string;
  evitarTalles?: boolean;
  slugTienda?: string;
} = {}) {
  const productos = new Map<string, Producto>();

  const tiendasAProcesar = tiendasExternas.filter((tienda) => {
    if (slugTienda && tienda.slug !== slugTienda) {
      return false;
    }
    return true;
  });

  // Procesar tiendas en paralelo de a grupos de 6
  const BATCH_TIENDAS = 6;
  for (let i = 0; i < tiendasAProcesar.length; i += BATCH_TIENDAS) {
    const batch = tiendasAProcesar.slice(i, i + BATCH_TIENDAS);

    await Promise.all(
      batch.map(async (tienda) => {
        const esBusquedaGeneral = query === "zapatillas" || query === "calzado";
        const paginasTienda = esBusquedaGeneral ? (tienda.paginasTotales ?? paginas) : Math.min(tienda.paginasTotales ?? paginas, Math.max(paginas, 8));
        const chunkSize = 5;

        for (let p = 0; p < paginasTienda; p += chunkSize) {
          const chunkPromesas = Array.from(
            { length: Math.min(chunkSize, paginasTienda - p) },
            (_, offset) =>
              obtenerOfertasTiendaExterna(tienda, {
                pagina: p + offset,
                query,
                evitarTalles,
              }),
          );

          const chunkResultados = await Promise.allSettled(chunkPromesas);
          let itemsEnChunk = 0;

          chunkResultados.forEach((res) => {
            if (res.status === "fulfilled") {
              itemsEnChunk += res.value.length;
              res.value.forEach((prod) => productos.set(prod.id, prod));
            }
          });

          // Early stopping: si no vinieron productos en este lote de páginas, no seguir consultando
          if (itemsEnChunk === 0) {
            break;
          }
        }
      }),
    );
  }

  return Array.from(productos.values());
}
