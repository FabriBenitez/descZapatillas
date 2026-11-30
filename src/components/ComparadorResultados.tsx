"use client";

import { useSearchParams } from "next/navigation";
import { startTransition, useDeferredValue, useState, useEffect, useMemo } from "react";

import { FiltersSidebar } from "@/components/FiltersSidebar";
import { ProductList } from "@/components/ProductList";
import {
  filtrarProductos,
  obtenerOpcionesFiltros,
  ordenarProductos,
} from "@/lib/comparador";
import {
  filtrosIniciales,
  type FiltrosProductos,
  type OrdenProductos,
  type Producto,
} from "@/types/producto";

interface ComparadorResultadosProps {
  productos?: Producto[];
  busquedaInicial?: string;
}

// Caché en memoria del navegador para no volver a descargar el catálogo al navegar entre páginas
let cacheCatalogoCliente: Producto[] | null = null;
let promesaCatalogoCliente: Promise<Producto[]> | null = null;

function cargarCatalogoEstatico(): Promise<Producto[]> {
  if (cacheCatalogoCliente) {
    return Promise.resolve(cacheCatalogoCliente);
  }
  if (!promesaCatalogoCliente) {
    promesaCatalogoCliente = fetch("/productos-comparador.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Producto[]>;
      })
      .then((data) => {
        cacheCatalogoCliente = Array.isArray(data) ? data : [];
        return cacheCatalogoCliente;
      })
      .catch((err) => {
        console.error("Error cargando catálogo estático:", err);
        promesaCatalogoCliente = null;
        return [];
      });
  }
  return promesaCatalogoCliente;
}

interface EtiquetaFiltroActivo {
  key: keyof FiltrosProductos;
  label: string;
  resetVal: string | boolean;
}

function construirResumenFiltros(filtros: FiltrosProductos): EtiquetaFiltroActivo[] {
  const etiquetas: EtiquetaFiltroActivo[] = [];

  if (filtros.categoria) {
    etiquetas.push({ key: "categoria", label: `Categoría: ${filtros.categoria}`, resetVal: "" });
  }
  if (filtros.talle) {
    etiquetas.push({ key: "talle", label: `Talle: ${filtros.talle}`, resetVal: "" });
  }
  if (filtros.marca) {
    etiquetas.push({ key: "marca", label: `Marca: ${filtros.marca}`, resetVal: "" });
  }
  if (filtros.tienda) {
    etiquetas.push({ key: "tienda", label: `Tienda: ${filtros.tienda}`, resetVal: "" });
  }
  if (filtros.genero) {
    etiquetas.push({ key: "genero", label: `Género: ${filtros.genero}`, resetVal: "" });
  }
  if (filtros.descuentoMinimo) {
    etiquetas.push({ key: "descuentoMinimo", label: `Desde ${filtros.descuentoMinimo}% OFF`, resetVal: "" });
  }
  if (filtros.precioMinimo) {
    etiquetas.push({ key: "precioMinimo", label: `Mín: $${filtros.precioMinimo}`, resetVal: "" });
  }
  if (filtros.precioMaximo) {
    etiquetas.push({ key: "precioMaximo", label: `Máx: $${filtros.precioMaximo}`, resetVal: "" });
  }
  if (filtros.envioGratis) {
    etiquetas.push({ key: "envioGratis", label: "Envío gratis", resetVal: false });
  }

  return etiquetas;
}

export function ComparadorResultados({
  productos: productosProp,
  busquedaInicial = "",
}: ComparadorResultadosProps) {
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") ?? busquedaInicial;
  const [productos, setProductos] = useState<Producto[]>(
    () => productosProp ?? cacheCatalogoCliente ?? [],
  );
  const [cargandoCatalogo, setCargandoCatalogo] = useState<boolean>(
    () => !productosProp && !cacheCatalogoCliente,
  );
  const [terminoBusqueda, setTerminoBusqueda] = useState(qParam);
  const [ordenSeleccionado, setOrdenSeleccionado] =
    useState<OrdenProductos>("descuento-desc");
  const [vistaResultados, setVistaResultados] = useState<"grid" | "lista">(
    "grid",
  );
  const [filtros, setFiltros] = useState<FiltrosProductos>(filtrosIniciales);
  const [estaActualizando, setEstaActualizando] = useState(false);

  useEffect(() => {
    if (productosProp && productosProp.length > 0) {
      cacheCatalogoCliente = productosProp;
      setProductos(productosProp);
      setCargandoCatalogo(false);
      return;
    }
    if (cacheCatalogoCliente) {
      setProductos(cacheCatalogoCliente);
      setCargandoCatalogo(false);
      return;
    }
    let cancelado = false;
    setCargandoCatalogo(true);
    cargarCatalogoEstatico().then((datos) => {
      if (!cancelado) {
        setProductos(datos);
        setCargandoCatalogo(false);
      }
    });
    return () => {
      cancelado = true;
    };
  }, [productosProp]);

  useEffect(() => {
    setTerminoBusqueda(qParam);
  }, [qParam]);

  // Restaurar estado o aplicar parámetros directos desde la URL (?talle=41, ?marca=Nike, ?categoria=Botines, ?descuento=50)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTalle = params.get("talle");
    const urlMarca = params.get("marca");
    const urlCategoria = params.get("categoria");
    const urlDescuento = params.get("descuento");
    const urlTienda = params.get("tienda");
    const urlGenero = params.get("genero");

    const tieneFiltrosUrl = Boolean(
      urlTalle || urlMarca || urlCategoria || urlDescuento || urlTienda || urlGenero,
    );

    if (tieneFiltrosUrl) {
      setFiltros({
        ...filtrosIniciales,
        talle: urlTalle ?? "",
        marca: urlMarca ?? "",
        categoria: urlCategoria ?? "",
        descuentoMinimo: urlDescuento ?? "",
        tienda: urlTienda ?? "",
        genero: urlGenero ?? "",
      });
    } else {
      let tallePreferido = "";
      try {
        tallePreferido = localStorage.getItem("pisando_talle_preferido") || "";
      } catch {}

      const savedState = sessionStorage.getItem("comparadorState");
      if (savedState) {
        try {
          const parsed = JSON.parse(savedState);
          const VERSION_ACTUAL = "v9";
          if (parsed._version !== VERSION_ACTUAL) {
            sessionStorage.removeItem("comparadorState");
          } else {
            if (parsed.ordenSeleccionado) setOrdenSeleccionado(parsed.ordenSeleccionado);
            if (parsed.filtros) {
              setFiltros({
                ...filtrosIniciales,
                ...parsed.filtros,
                talle: parsed.filtros.talle || tallePreferido || "",
              });
            }
            if (parsed.vistaResultados) setVistaResultados(parsed.vistaResultados);
          }
        } catch (e) {
          console.error("Error restaurando estado", e);
          sessionStorage.removeItem("comparadorState");
        }
      } else if (tallePreferido) {
        setFiltros((prev) => ({ ...prev, talle: tallePreferido }));
      }
    }

    const handleNuevaBusqueda = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      setTerminoBusqueda(customEvent.detail);
      setFiltros(filtrosIniciales);
    };
    window.addEventListener("nuevaBusqueda", handleNuevaBusqueda);
    return () => window.removeEventListener("nuevaBusqueda", handleNuevaBusqueda);
  }, [busquedaInicial]);

  useEffect(() => {
    const stateToSave = {
      _version: "v9",
      terminoBusqueda,
      ordenSeleccionado,
      filtros,
      vistaResultados
    };
    sessionStorage.setItem("comparadorState", JSON.stringify(stateToSave));
  }, [terminoBusqueda, ordenSeleccionado, filtros, vistaResultados]);

  const terminoDiferido = useDeferredValue(terminoBusqueda);
  const opciones = useMemo(() => obtenerOpcionesFiltros(productos), [productos]);
  const resumenFiltros = construirResumenFiltros(filtros);

  const productosFiltrados = useMemo(
    () =>
      ordenarProductos(
        filtrarProductos(productos, terminoDiferido, filtros),
        ordenSeleccionado,
      ),
    [productos, terminoDiferido, filtros, ordenSeleccionado],
  );

  function actualizarFiltro(
    nombre: keyof FiltrosProductos,
    valor: string | boolean,
  ) {
    if (nombre === "talle") {
      try {
        if (valor) {
          localStorage.setItem("pisando_talle_preferido", String(valor));
        } else {
          localStorage.removeItem("pisando_talle_preferido");
        }
      } catch {}
    }

    setEstaActualizando(true);
    startTransition(() => {
      setFiltros((estadoActual) => ({
        ...estadoActual,
        [nombre]: valor,
      }));
      setEstaActualizando(false);
    });
  }

  function cambiarOrden(valor: OrdenProductos) {
    setEstaActualizando(true);
    startTransition(() => {
      setOrdenSeleccionado(valor);
      setEstaActualizando(false);
    });
  }

  return (
    <section id="comparador" className="comparador py-3 sm:py-8">
      <div className="contenedor grid gap-3 sm:gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="hidden lg:block">
          <FiltersSidebar
            filtros={filtros}
            opciones={opciones}
            totalResultados={productosFiltrados.length}
            estaActualizando={estaActualizando}
            alCambiarFiltro={actualizarFiltro}
            alLimpiarFiltros={() => setFiltros({ ...filtrosIniciales, soloStock: true })}
            ordenSeleccionado={ordenSeleccionado}
            alCambiarOrden={cambiarOrden}
          />
        </div>

        <div className="comparador__contenido space-y-3 sm:space-y-5">
          {/* Cabecera compacta con toggle Grilla/Lista integrado */}
          <div className="border border-black/10 bg-white px-4 py-3 sm:p-5 text-[#111] shadow-xs relative overflow-hidden flex items-center justify-between gap-3 rounded-2xl">
            <div className="relative z-10 min-w-0">
              <h1 className="text-base sm:text-2xl font-black uppercase tracking-tight text-[#111] leading-tight truncate">
                {terminoDiferido ? `Resultados: "${terminoDiferido}"` : "Catálogo de Ofertas"}
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-black/55 mt-0.5">
                {productosFiltrados.length} {filtros.categoria ? filtros.categoria.toLowerCase() : "zapatillas y botines"} encontrados
              </p>
            </div>

            <div className="relative z-10 flex bg-[#f5f7f6] border border-black/10 rounded-xl p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setVistaResultados("grid")}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold transition-all ${vistaResultados === "grid" ? "bg-white text-[#111] shadow-xs" : "text-black/50 hover:text-black"}`}
                title="Vista Grilla"
                aria-label="Vista Grilla"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setVistaResultados("lista")}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold transition-all ${vistaResultados === "lista" ? "bg-white text-[#111] shadow-xs" : "text-black/50 hover:text-black"}`}
                title="Vista Lista"
                aria-label="Vista Lista"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>

          {/* Barra de filtros mobile + Drawer */}
          <div className="lg:hidden">
            <FiltersSidebar
              filtros={filtros}
              opciones={opciones}
              totalResultados={productosFiltrados.length}
              estaActualizando={estaActualizando}
              alCambiarFiltro={actualizarFiltro}
              alLimpiarFiltros={() => setFiltros({ ...filtrosIniciales, soloStock: true })}
              ordenSeleccionado={ordenSeleccionado}
              alCambiarOrden={cambiarOrden}
            />
          </div>

          {/* Chips interactivos de filtros activos (tocá cualquiera para quitarlo) */}
          {resumenFiltros.length > 0 && (
            <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center bg-white border-2 border-[#111] p-2.5 sm:p-3.5 rounded-[8px] shadow-[3px_3px_0px_#111]">
              <div className="flex flex-wrap gap-1.5">
                {resumenFiltros.map((filtro, idx) => {
                  const colors = ["bg-[#E6F0FA]", "bg-[#FFF0EB]", "bg-[#EBF7F0]", "bg-[#FAF5FF]", "bg-[#FEF9C3]"];
                  const color = colors[idx % colors.length];
                  return (
                    <button
                      key={filtro.key}
                      type="button"
                      onClick={() => actualizarFiltro(filtro.key, filtro.resetVal)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 border-[#111] ${color} text-[10px] font-black text-[#111] shadow-[1px_1px_0px_#111] hover:bg-[#FF4500] hover:text-white transition-colors`}
                      title="Quitar filtro"
                    >
                      <span>{filtro.label}</span>
                      <span className="text-[9px] leading-none">✕</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setFiltros(filtrosIniciales)}
                className="text-[10px] font-black uppercase tracking-widest text-[#FF4500] hover:underline ml-auto px-1"
              >
                Limpiar todo
              </button>
            </div>
          )}

          <ProductList
            key={`${terminoDiferido}-${productosFiltrados.length}-${ordenSeleccionado}`}
            productos={productosFiltrados}
            mensajeVacio="Probá cambiando la búsqueda, ampliando el rango de precio o quitando algún filtro puntual."
            cantidadPrioritaria={4}
            vista={vistaResultados}
            cargando={cargandoCatalogo || estaActualizando}
          />
        </div>
      </div>
    </section>
  );
}
