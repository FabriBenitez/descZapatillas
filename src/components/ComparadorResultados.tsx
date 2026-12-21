"use client";

import { useSearchParams } from "next/navigation";
import { startTransition, useDeferredValue, useState, useEffect, useMemo } from "react";

import { FiltersSidebar } from "@/components/FiltersSidebar";
import { IconoCerrar } from "@/components/Header";
import { ProductList } from "@/components/ProductList";
import { SortSelect } from "@/components/SortSelect";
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
    etiquetas.push({ key: "categoria", label: filtros.categoria, resetVal: "" });
  }
  if (filtros.talle) {
    etiquetas.push({ key: "talle", label: `Talle ${filtros.talle}`, resetVal: "" });
  }
  if (filtros.marca) {
    etiquetas.push({ key: "marca", label: filtros.marca, resetVal: "" });
  }
  if (filtros.tienda) {
    etiquetas.push({ key: "tienda", label: filtros.tienda, resetVal: "" });
  }
  if (filtros.genero) {
    etiquetas.push({ key: "genero", label: filtros.genero, resetVal: "" });
  }
  if (filtros.descuentoMinimo) {
    etiquetas.push({ key: "descuentoMinimo", label: `${filtros.descuentoMinimo}% o más`, resetVal: "" });
  }
  if (filtros.precioMinimo) {
    etiquetas.push({ key: "precioMinimo", label: `Desde $${Number(filtros.precioMinimo).toLocaleString("es-AR")}`, resetVal: "" });
  }
  if (filtros.precioMaximo) {
    etiquetas.push({ key: "precioMaximo", label: `Hasta $${Number(filtros.precioMaximo).toLocaleString("es-AR")}`, resetVal: "" });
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

  const limpiarFiltros = () => setFiltros({ ...filtrosIniciales, soloStock: true });
  const cantidad = productosFiltrados.length.toLocaleString("es-AR");
  const sustantivo = filtros.categoria ? filtros.categoria.toLowerCase() : "zapatillas y botines";

  return (
    <section id="comparador" className="py-5 sm:py-8">
      <div className="contenedor grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        <div className="hidden lg:block">
          <FiltersSidebar
            filtros={filtros}
            opciones={opciones}
            totalResultados={productosFiltrados.length}
            estaActualizando={estaActualizando}
            alCambiarFiltro={actualizarFiltro}
            alLimpiarFiltros={limpiarFiltros}
            ordenSeleccionado={ordenSeleccionado}
            alCambiarOrden={cambiarOrden}
          />
        </div>

        <div className="min-w-0 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <h1 className="titulo-seccion truncate text-2xl text-tinta sm:text-[2rem]">
                {terminoDiferido ? `“${terminoDiferido}”` : "Todas las ofertas"}
              </h1>
              <p className="numeros mt-1 text-[0.9375rem] text-muted" aria-live="polite">
                {cargandoCatalogo ? "Cargando catálogo…" : `${cantidad} ${sustantivo} en oferta`}
              </p>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <SortSelect valor={ordenSeleccionado} alCambiar={cambiarOrden} ocultarEtiqueta />
              <SelectorVista vista={vistaResultados} alCambiar={setVistaResultados} />
            </div>
          </div>

          <div className="lg:hidden">
            <FiltersSidebar
              filtros={filtros}
              opciones={opciones}
              totalResultados={productosFiltrados.length}
              estaActualizando={estaActualizando}
              alCambiarFiltro={actualizarFiltro}
              alLimpiarFiltros={limpiarFiltros}
              ordenSeleccionado={ordenSeleccionado}
              alCambiarOrden={cambiarOrden}
            />
          </div>

          {resumenFiltros.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {resumenFiltros.map((filtro) => (
                <button
                  key={filtro.key}
                  type="button"
                  onClick={() => actualizarFiltro(filtro.key, filtro.resetVal)}
                  className="chip chip--activo h-8 min-h-8 gap-1.5 pl-3 pr-2 text-[0.8125rem]"
                  aria-label={`Quitar filtro ${filtro.label}`}
                >
                  <span>{filtro.label}</span>
                  <IconoCerrar className="h-3.5 w-3.5 opacity-70" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFiltros(filtrosIniciales)}
                className="h-8 px-2 text-[0.8125rem] font-semibold text-tinta underline decoration-linea-fuerte underline-offset-4 hover:decoration-tinta"
              >
                Quitar todos
              </button>
            </div>
          )}

          <ProductList
            key={`${terminoDiferido}-${productosFiltrados.length}-${ordenSeleccionado}`}
            productos={productosFiltrados}
            mensajeVacio="Probá con otra búsqueda, un rango de precio más amplio o sacando algún filtro."
            cantidadPrioritaria={4}
            vista={vistaResultados}
            cargando={cargandoCatalogo || estaActualizando}
            alLimpiarFiltros={resumenFiltros.length > 0 ? () => setFiltros(filtrosIniciales) : undefined}
          />
        </div>
      </div>
    </section>
  );
}

function SelectorVista({
  vista,
  alCambiar,
}: {
  vista: "grid" | "lista";
  alCambiar: (vista: "grid" | "lista") => void;
}) {
  const opciones = [
    {
      valor: "grid" as const,
      etiqueta: "Ver en grilla",
      icono: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    },
    { valor: "lista" as const, etiqueta: "Ver en lista", icono: "M4 6h16M4 12h16M4 18h16" },
  ];
  return (
    <div role="group" aria-label="Vista de resultados" className="flex h-11 rounded-[10px] border border-linea-fuerte bg-superficie p-1">
      {opciones.map((opcion) => (
        <button
          key={opcion.valor}
          type="button"
          onClick={() => alCambiar(opcion.valor)}
          aria-pressed={vista === opcion.valor}
          aria-label={opcion.etiqueta}
          title={opcion.etiqueta}
          className={`flex w-9 items-center justify-center rounded-md transition-colors ${
            vista === opcion.valor ? "bg-tinta text-white" : "text-muted hover:text-tinta"
          }`}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d={opcion.icono} />
          </svg>
        </button>
      ))}
    </div>
  );
}
