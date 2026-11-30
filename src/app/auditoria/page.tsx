import type { Metadata } from "next";
import { AuditoriaDashboard } from "@/components/auditoria/AuditoriaDashboard";
import { leerUltimoReporteAuditoria, auditarCatalogoGlobal } from "@/lib/auditoria/motor-auditor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Auditor 24/7 de Stock y Precios | Pisando Ofertas",
  description:
    "Panel de control y auditoría en tiempo real para verificar el stock, precios y modelos con descuento de cada tienda frente a nuestro catálogo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AuditoriaPage() {
  let reporteInicial = await leerUltimoReporteAuditoria();

  // Si no existe reporte previo, inicializar con las tiendas principales
  if (!reporteInicial) {
    try {
      const tiendasPrincipales = [
        "dexter",
        "moov",
        "stockcenter",
        "solodeportes",
        "opensports",
        "sportline",
        "newsport",
      ];
      reporteInicial = await auditarCatalogoGlobal(tiendasPrincipales);
    } catch (err) {
      console.error("Error generando auditoría inicial:", err);
    }
  }

  return <AuditoriaDashboard reporteInicial={reporteInicial} />;
}
