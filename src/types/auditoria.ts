export type EstadoAuditoriaTienda =
  | "optimo"
  | "advertencia"
  | "critico"
  | "bloqueado"
  | "pendiente";

export type TipoDiscrepancia =
  | "modelo_faltante"
  | "quiebre_stock"
  | "precio_desactualizado"
  | "talles_divergentes"
  | "descuento_inexistente";

export interface Discrepancia {
  id: string;
  tipo: TipoDiscrepancia;
  tiendaSlug: string;
  tiendaNombre: string;
  productoNombre: string;
  productoUrl: string;
  nuestroId?: string;
  precioTienda?: number;
  precioNuestro?: number;
  descuentoTienda?: number;
  descuentoNuestro?: number;
  tallesTienda?: string[];
  tallesNuestro?: string[];
  estadoTienda: "disponible" | "agotado" | "inexistente";
  estadoNuestro: "disponible" | "agotado" | "inexistente";
  severidad: "alta" | "media" | "baja";
  timestamp: string;
}

export interface MetricasTiendaAuditoria {
  slug: string;
  nombre: string;
  baseUrl: string;
  estado: EstadoAuditoriaTienda;
  totalEnTiendaSondeado: number;
  totalEnCatalogo: number;
  coberturaPorcentaje: number;
  coincidenciaPreciosPorcentaje: number;
  coincidenciaStockPorcentaje: number;
  modelosFaltantes: number;
  quiebresDetectados: number;
  discrepanciasPrecio: number;
  tallesDesactualizados: number;
  latenciaMs: number;
  ultimaAuditoria: string;
  error?: string;
}

export interface ReporteAuditoriaGlobal {
  id: string;
  timestamp: string;
  tiendasAuditadas: number;
  estadoGeneral: EstadoAuditoriaTienda;
  totalProductosCatalogo: number;
  totalSondeadosTiendas: number;
  coberturaGlobalPorcentaje: number;
  saludStockPorcentaje: number;
  saludPreciosPorcentaje: number;
  totalModelosFaltantes: number;
  totalQuiebresStock: number;
  totalDiscrepanciasPrecio: number;
  metricasPorTienda: MetricasTiendaAuditoria[];
  discrepanciasRecientes: Discrepancia[];
}
