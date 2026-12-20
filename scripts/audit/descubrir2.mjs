import * as cheerio from "cheerio";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
async function get(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "es-AR,es;q=0.9" }, signal: AbortSignal.timeout(25000) });
    return { status: r.status, body: await r.text(), url: r.url, headers: Object.fromEntries(r.headers) };
  } catch (e) { return { status: 0, body: "", error: String(e) }; }
}
const out = {};
const DW = {
  moov: ["https://www.moov.com.ar", ["/sale", "/zapatillas", "/hombre/calzado", "/mujer/calzado", "/categorias/infantil"]],
  dexter: ["https://www.dexter.com.ar", ["/sale", "/zapatillas", "/hombre/calzado", "/mujer/calzado", "/categorias"]],
  stockcenter: ["https://www.stockcenter.com.ar", ["/ofertas", "/zapatillas", "/hombre/calzado", "/mujer/calzado"]],
  newbalance: ["https://www.newbalance.com.ar", ["/zapatillas-2/", "/hombre/zapatillas/ver-todo/", "/sale/", "/outlet/"]],
};
for (const [slug, [base, paths]] of Object.entries(DW)) {
  out[slug] = {};
  await Promise.all(paths.map(async (p) => {
    const r = await get(base + p);
    const $ = cheerio.load(r.body);
    out[slug][p] = {
      status: r.status, finalUrl: r.url,
      count: $(".search-result-count, .result-count").first().text().replace(/\s+/g, " ").trim().slice(0, 80),
      tiles: $(".product[data-pid]").length,
      tilesConStrike: $(".product[data-pid]").filter((_, el) => $(el).find(".strike-through").length > 0).length,
      showMore: $(".show-more button.more, button.more").attr("data-url") || null,
      refinementCats: $("[data-refinement-value], .refinement-category a, .refinements a").map((_, a) => $(a).attr("href") || $(a).attr("data-href")).get().filter(Boolean).filter(h=>/cgid|calzado|zapat|botin/i.test(h)).slice(0, 25),
      sortOptions: $("select[name=sort-order] option").map((_, o) => $(o).attr("value")).get().slice(0, 8),
    };
  }));
}
// Magento
for (const [slug, base, paths] of [
  ["opensports", "https://www.opensports.com.ar", ["/ofertas.html", "/calzado.html", "/ofertas/calzado.html", "/zapatillas.html"]],
  ["tripstore", "https://www.tripstore.com.ar", ["/ofertas.html", "/calzado.html", "/ofertas/calzado.html", "/zapatillas.html"]],
  ["solodeportes", "https://www.solodeportes.com.ar", ["/", "/ofertas/calzado.html", "/ofertas.html"]],
]) {
  out[slug] = {};
  for (const p of paths) {
    const r = await get(base + p);
    const $ = cheerio.load(r.body);
    out[slug][p] = {
      status: r.status, finalUrl: r.url, amount: $(".toolbar-amount").first().text().replace(/\s+/g, " ").trim(),
      items: $("li.product-item").length,
      filtros: $(".filter-options-item").map((_, f) => $(f).find(".filter-options-title").text().trim() + ": " + $(f).find("a").map((_, a) => $(a).text().replace(/\s+/g, " ").trim() + "=" + ($(a).attr("href") || "").replace(base, "")).get().slice(0, 12).join(" | ")).get().slice(0, 6),
      bodyHead: r.status !== 200 ? r.body.slice(0, 400) : undefined,
      server: r.headers?.server, cf: r.headers?.["cf-ray"] ? "cloudflare" : undefined,
    };
  }
}
console.log("@@JSON@@" + JSON.stringify(out));
