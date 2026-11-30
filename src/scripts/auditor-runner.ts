import { auditarCatalogoGlobal, TIENDAS_MONITOREADAS } from "../lib/auditoria/motor-auditor";

async function dormir(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseCliArgs() {
  const args = process.argv.slice(2);
  const params: Record<string, string | boolean> = {};

  for (const arg of args) {
    if (arg.startsWith("--")) {
      const [rawKey, val] = arg.slice(2).split("=");
      const key = rawKey.toLowerCase();
      params[key] = val !== undefined ? val : true;
    }
  }

  return {
    daemon: Boolean(params.daemon || params.continuo || params.loop),
    intervaloMinutos: typeof params.intervalo === "string" ? parseInt(params.intervalo, 10) : 30,
    tienda: typeof params.tienda === "string" ? params.tienda.toLowerCase() : undefined,
  };
}

async function ejecutarCicloAuditoria(tiendas?: string[]) {
  const inicio = Date.now();
  console.log(`\n======================================================`);
  console.log(`🔍 [${new Date().toLocaleTimeString("es-AR")}] INICIANDO CICLO DE AUDITORÍA`);
  console.log(`======================================================`);

  try {
    const reporte = await auditarCatalogoGlobal(tiendas);

    console.log(`\n📊 RESULTADOS DE LA AUDITORÍA:`);
    console.log(` - Tiendas auditadas: ${reporte.tiendasAuditadas}`);
    console.log(` - Cobertura de ofertas: ${reporte.coberturaGlobalPorcentaje}%`);
    console.log(` - Sincronía de stock: ${reporte.saludStockPorcentaje}%`);
    console.log(` - Precisión de precios: ${reporte.saludPreciosPorcentaje}%`);
    console.log(` - Modelos con descuento faltantes: ${reporte.totalModelosFaltantes}`);
    console.log(` - Quiebres de stock detectados: ${reporte.totalQuiebresStock}`);
    console.log(` - Diferencias de precio detectadas: ${reporte.totalDiscrepanciasPrecio}`);

    console.log(`\n📋 RESUMEN POR TIENDA:`);
    console.table(
      reporte.metricasPorTienda.map((m) => ({
        Tienda: m.nombre,
        Estado: m.estado.toUpperCase(),
        "En Catálogo": m.totalEnCatalogo,
        "En Tienda": m.totalEnTiendaSondeado,
        "Cobertura %": `${m.coberturaPorcentaje}%`,
        "Faltantes": m.modelosFaltantes,
        "Quiebres": m.quiebresDetectados,
        "Precios Dif": m.discrepanciasPrecio,
        "Latencia (ms)": m.latenciaMs,
      })),
    );

    if (reporte.discrepanciasRecientes.length > 0) {
      console.log(`\n⚠️ TOP 5 DISCREPANCIAS DETECTADAS:`);
      reporte.discrepanciasRecientes.slice(0, 5).forEach((d, idx) => {
        console.log(
          `  ${idx + 1}. [${d.tiendaNombre}] ${d.tipo.toUpperCase()}: "${d.productoNombre}" | Tienda: $${d.precioTienda ?? "—"} | Nuestro: $${d.precioNuestro ?? "—"}`,
        );
      });
    } else {
      console.log(`\n✅ 0 discrepancias encontradas. Catálogo sincronizado al 100%.`);
    }

    const duracion = ((Date.now() - inicio) / 1000).toFixed(1);
    console.log(`\n⏱️  Ciclo completado en ${duracion}s. Reporte guardado en src/data/reporte-auditoria.json`);
  } catch (err) {
    console.error("❌ Error durante el ciclo de auditoría:", err);
  }
}

async function main() {
  const args = parseCliArgs();
  const tiendas = args.tienda ? [args.tienda] : undefined;

  if (args.daemon) {
    const intervaloMs = args.intervaloMinutos * 60 * 1000;
    console.log(`\n🚀 AUDITOR 24/7 INICIADO EN MODO DAEMON`);
    console.log(`Intervalo de muestreo: cada ${args.intervaloMinutos} minutos.`);
    console.log(`Presiona Ctrl + C para detener.\n`);

    while (true) {
      await ejecutarCicloAuditoria(tiendas);
      console.log(`\n💤 Próxima auditoría en ${args.intervaloMinutos} minutos...`);
      await dormir(intervaloMs);
    }
  } else {
    await ejecutarCicloAuditoria(tiendas);
  }
}

main().catch((err) => {
  console.error("Error fatal en auditor-runner:", err);
  process.exit(1);
});
