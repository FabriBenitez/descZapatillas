import { NextResponse } from "next/server";
import {
  auditarCatalogoGlobal,
  auditarTienda,
  leerUltimoReporteAuditoria,
  TIENDAS_MONITOREADAS,
} from "@/lib/auditoria/motor-auditor";

export const maxDuration = 60; // Hasta 60s en Vercel Pro o local
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    let reporte = await leerUltimoReporteAuditoria();

    // Si aún no hay reporte guardado, ejecutar un sondeo inicial rápido de las tiendas principales
    if (!reporte) {
      const tiendasPrincipales = ["dexter", "moov", "solodeportes", "opensports", "sportline", "newsport"];
      reporte = await auditarCatalogoGlobal(tiendasPrincipales);
    }

    return NextResponse.json(reporte);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Error obteniendo reporte de auditoría", detalle: errorMsg },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const tiendaSlug = body.tienda ? String(body.tienda).toLowerCase() : null;

    if (tiendaSlug && tiendaSlug !== "todas") {
      const resultado = await auditarTienda(tiendaSlug);
      return NextResponse.json({
        tipo: "individual",
        tienda: tiendaSlug,
        metricas: resultado.metricas,
        discrepancias: resultado.discrepancias,
      });
    }

    // Auditar lote
    const tiendasParam = Array.isArray(body.tiendas) ? body.tiendas : undefined;
    const nuevoReporte = await auditarCatalogoGlobal(tiendasParam);
    return NextResponse.json({
      tipo: "global",
      reporte: nuevoReporte,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Error ejecutando auditoría", detalle: errorMsg },
      { status: 500 },
    );
  }
}
