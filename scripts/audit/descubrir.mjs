// Diagnóstico de cobertura: qué expone cada tienda (totales, categorías de calzado/sale) desde la IP de GitHub Actions.
import * as cheerio from "cheerio";
import fs from "node:fs/promises";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const out = {};

async function get(url, accept = "text/html") {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: accept, "Accept-Language": "es-AR,es;q=0.9" }, signal: AbortSignal.timeout(20000), redirect: "follow" });
    const body = await r.text();
    return { status: r.status, ms: Date.now() - t0, body, headers: Object.fromEntries(r.headers), url: r.url };
  } catch (e) {
    return { status: 0, ms: Date.now() - t0, body: "", error: String(e) };
  }
}

const VTEX = {
  grid: "https://www.grid.com.ar", tiendafuencarral: "https://www.tiendafuencarral.com.ar", fila: "https://tienda.fila.com.ar",
  topper: "https://www.topper.com.ar", newsport: "https://www.newsport.com.ar", chelsea: "https://www.chelsea.com.ar",
  sevensport: "https://www.sevensport.com.ar", sportline: "https://www.sportline.com.ar", sporting: "https://www.sporting.com.ar",
  dashdeportes: "https://www.dashdeportes.com.ar", asics: "https://www.asics.com.ar",
};
const DW = {
  moov: ["https://www.moov.com.ar", "Sites-Moov-Site"], dexter: ["https://www.dexter.com.ar", "Sites-Dexter-Site"],
  stockcenter: ["https://www.stockcenter.com.ar", "Sites-StockCenter-Site"], newbalance: ["https://www.newbalance.com.ar", "Sites-NewBalance-Site"],
  underarmour: ["https://www.underarmour.com.ar", "Sites-UnderArmour-Site"],
};
const MAGENTO = {
  solodeportes: "https://www.solodeportes.com.ar/ofertas/calzado.html", opensports: "https://www.opensports.com.ar/ofertas.html",
  tripstore: "https://www.tripstore.com.ar/ofertas.html",
};

function flattenTree(nodes, path = [], acc = []) {
  for (const n of nodes || []) {
    const p = [...path, n.name];
    acc.push({ id: n.id, name: p.join(" > "), url: n.url, hasChildren: (n.children || []).length > 0 });
    flattenTree(n.children, p, acc);
  }
  return acc;
}

async function vtex(slug, base) {
  const res = { };
  const tree = await get(`${base}/api/catalog_system/pub/category/tree/3`, "application/json");
  res.treeStatus = tree.status;
  let cats = [];
  try { cats = flattenTree(JSON.parse(tree.body)); } catch {}
  res.calzadoCats = cats.filter((c) => /calzado|zapatilla|botin|botín|footwear|sneaker/i.test(c.name)).slice(0, 40);
  for (const q of ["zapatillas", "botines", "calzado"]) {
    const r = await get(`${base}/api/catalog_system/pub/products/search?ft=${q}&_from=0&_to=0`, "application/json");
    res[`ft_${q}`] = { status: r.status, resources: r.headers?.resources };
  }
  // total de la primera categoría raíz de calzado
  const roots = res.calzadoCats.filter((c) => c.name.split(" > ").length === 1);
  res.rootTotals = [];
  for (const c of roots.length ? roots : res.calzadoCats.slice(0, 3)) {
    const r = await get(`${base}/api/catalog_system/pub/products/search?fq=C:/${c.id}/&_from=0&_to=0`, "application/json");
    res.rootTotals.push({ cat: c.name, id: c.id, status: r.status, resources: r.headers?.resources });
  }
  return res;
}

async function demandware(slug, [base, site]) {
  const res = {};
  const home = await get(base);
  res.homeStatus = home.status;
  const $ = cheerio.load(home.body);
  const links = new Set();
  $("a[href]").each((_, a) => {
    const h = $(a).attr("href");
    if (h && /calzado|zapatilla|botin|sale|outlet|oferta|liquid|hot/i.test(h)) links.add(h.split("?")[0]);
  });
  res.links = [...links].slice(0, 60);
  for (const [name, url] of [
    ["q_zapatillas", `${base}/on/demandware.store/${site}/default/Search-Show?q=zapatillas`],
    ["q_botines", `${base}/on/demandware.store/${site}/default/Search-Show?q=botines`],
    ["grid_q_zap", `${base}/on/demandware.store/${site}/default/Search-UpdateGrid?q=zapatillas&srule=product-discount&start=0&sz=36`],
  ]) {
    const r = await get(url);
    const c = cheerio.load(r.body);
    res[name] = {
      status: r.status, ms: r.ms, finalUrl: r.url,
      tiles: c(".product[data-pid]").length,
      countText: c(".search-result-count, .result-count, [data-total-count], .results-count").first().text().replace(/\s+/g, " ").trim().slice(0, 120),
      totalAttr: c("[data-total-count]").attr("data-total-count") || null,
      tilesNoImg: c(".product[data-pid]").filter((_, el) => !c(el).find("img").first().attr("src")).length,
      gridFooter: c(".grid-footer, .show-more").first().html()?.slice(0, 300) || null,
    };
  }
  return res;
}

async function magento(slug, url) {
  const res = {};
  const r = await get(url);
  const $ = cheerio.load(r.body);
  res.status = r.status;
  res.items = $("li.product-item").length;
  res.amount = $(".toolbar-amount").first().text().replace(/\s+/g, " ").trim();
  res.limiter = $("select#limiter option").map((_, o) => $(o).attr("value")).get();
  res.pages = $(".pages .item a").map((_, a) => $(a).attr("href")).get().slice(-3);
  const r2 = await get(url + (url.includes("?") ? "&" : "?") + "product_list_limit=96");
  res.limit96Items = cheerio.load(r2.body)("li.product-item").length;
  return res;
}

const tasks = [
  ...Object.entries(VTEX).map(([s, b]) => vtex(s, b).then((r) => (out[s] = { plataforma: "vtex", ...r }))),
  ...Object.entries(DW).map(([s, b]) => demandware(s, b).then((r) => (out[s] = { plataforma: "demandware", ...r }))),
  ...Object.entries(MAGENTO).map(([s, b]) => magento(s, b).then((r) => (out[s] = { plataforma: "magento", ...r }))),
];
// otras
tasks.push(get("https://www.adidas.com.ar/api/search/taxonomy?sitePath=ar&query=zapatillas&start=0", "application/json").then((r) => {
  let j = {}; try { j = JSON.parse(r.body); } catch {}
  out.adidas = { status: r.status, count: j?.itemList?.count, viewSize: j?.itemList?.viewSize, keys: Object.keys(j?.itemList || {}), sample: r.body.slice(0, 200) };
}));
tasks.push(get("https://ar.puma.com/calzado/zapatillas.html?page=1").then((r) => {
  const $ = cheerio.load(r.body);
  out.puma = { status: r.status, len: r.body.length, nextData: r.body.includes("__NEXT_DATA__"), title: $("title").text() };
}));
tasks.push(get("https://www.vans.com.ar").then((r) => (out.vans = { status: r.status, len: r.body.length })));
tasks.push(get("https://reebok.com.ar/collections/calzado/products.json?limit=250&page=1", "application/json").then((r) => {
  let n = null; try { n = JSON.parse(r.body).products.length; } catch {}
  out.reebok = { status: r.status, products: n };
}));

await Promise.all(tasks);
await fs.mkdir("reporte-auditoria", { recursive: true });
await fs.writeFile("reporte-auditoria/descubrir.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
