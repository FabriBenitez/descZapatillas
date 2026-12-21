// Diagnóstico temporal: abre la ficha de productos de noviembre que hoy no aparecen en los listados.
import fs from "node:fs";
const r = JSON.parse(fs.readFileSync("reporte-auditoria/cobertura.json", "utf-8"));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const out: Record<string, unknown[]> = {};
await Promise.all(Object.entries(r.detalle).filter(([k]) => k.endsWith(":ref") && !k.startsWith("solodeportes") && !k.startsWith("dionysos")).map(async ([k, lista]) => {
  out[k] = [];
  for (const linea of (lista as string[]).slice(0, 8)) {
    const url = linea.split(" | ").pop()!;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(20000), redirect: "follow" });
      const b = (await res.text()).toLowerCase();
      out[k].push({ s: res.status, final: res.url === url ? "=" : res.url.slice(0, 80), agotado: /sin stock|agotado|no disponible|out of stock|outofstock|sin unidades/.test(b), instock: /"instock"|schema.org\/instock/.test(b), n: linea.split(" | ")[1] });
    } catch (e) { out[k].push(String(e)); }
  }
}));
console.log("@@PDP@@" + JSON.stringify(out));
