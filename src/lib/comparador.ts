import { filtrosIniciales, type FiltrosProductos, type OrdenProductos, type Producto } from "@/types/producto";
import { calcularMejorPrecioHistorico, inferirSubcategoria, normalizarCategoria, normalizarMarca, normalizarTexto, obtenerEquivalenciasTalle } from "@/lib/formato";

export interface OpcionesFiltros {
  marcas: string[];
  tiendas: string[];
  talles: string[];
  generos: string[];
  categorias: string[];
  subcategorias: string[];
  colores: string[];
  tiposOferta: string[];
}

function ordenarTexto(valores: string[]) {
  return [...valores].sort((valorA, valorB) =>
    valorA.localeCompare(valorB, "es"),
  );
}

function normalizarBusquedaConAlias(valor: string) {
  return normalizarTexto(valor)
    .replace(/\bdesxter\b/g, "dexter")
    .replace(/\bdexterr\b/g, "dexter")
    .replace(/\bninos\b/g, "nino")
    .replace(/\bninas\b/g, "nina")
    // Normalizar comas decimales (ej: 43,5 -> 43.5)
    .replace(/(\d+),(\d+)/g, "$1.$2")
    // Eliminar palabras de relleno en búsquedas comunes
    .replace(/\b(talle|talles|numero|numeros|size|sizes|oferta|ofertas|en|de|para|con)\b/g, " ");
}

function ordenarTalles(valores: string[]) {
  return [...valores].sort((a, b) => {
    const numA = parseFloat(a);
    const numB = parseFloat(b);
    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB;
    }
    return a.localeCompare(b, "es");
  });
}

export function obtenerOpcionesFiltros(productos: Producto[]): OpcionesFiltros {
  return {
    marcas: ordenarTexto(
      Array.from(
        new Set(
          productos
            .map((producto) => normalizarMarca(producto.brand || "", producto.name))
            .filter((val): val is string => !!val && val !== "Sin Marca"),
        ),
      ),
    ),
    tiendas: ordenarTexto(
      Array.from(
        new Set(
          productos
            .map((producto) => producto.storeName)
            .filter((tienda): tienda is string => !!tienda),
        ),
      ),
    ),
    talles: ordenarTalles(
      Array.from(
        new Set(
          productos.flatMap((producto) => producto.sizes ?? [producto.size ?? ""]),
        ),
      )
        .filter(Boolean)
        .filter((t) => {
          const num = parseFloat(t);
          return !isNaN(num) && num >= 15 && num <= 52;
        }),
    ),
    generos: ordenarTexto(
      Array.from(new Set(productos.map((producto) => producto.gender).filter((val): val is string => !!val))),
    ),
    categorias: ordenarTexto(
      Array.from(
        new Set(
          productos
            .map((producto) => producto.category)
            .filter((cat): cat is string => !!cat),
        ),
      ),
    ),
    colores: ordenarTexto(
      Array.from(new Set(productos.map((producto) => producto.color).filter(Boolean))),
    ),
    subcategorias: ordenarTexto(
      Array.from(
        new Set(
          productos
            .map((producto) => (producto as { subcategory?: string | null }).subcategory)
            .filter((s): s is string => !!s),
        ),
      ),
    ),
    tiposOferta: ordenarTexto(
      Array.from(
        new Set(
          productos.flatMap((producto) =>
            producto.offerType ? [producto.offerType] : [],
          ),
        ),
      ),
    ),
  };
}

export function hayFiltrosActivos(filtros: FiltrosProductos) {
  return JSON.stringify(filtros) !== JSON.stringify(filtrosIniciales);
}

function coincideUltimaActualizacion(
  producto: Producto,
  ultimaActualizacion: string,
) {
  if (!ultimaActualizacion) {
    return true;
  }

  const horasLimite = {
    "24h": 24,
    "72h": 72,
    "168h": 168,
  }[ultimaActualizacion];

  if (!horasLimite) {
    return true;
  }

  const diferenciaHoras =
    (Date.now() - new Date(producto.updatedAt).getTime()) / (1000 * 60 * 60);

  return diferenciaHoras <= horasLimite;
}

export function filtrarProductos(
  productos: Producto[],
  terminoBusqueda: string,
  filtros: FiltrosProductos,
) {
  const terminoConAlias = normalizarBusquedaConAlias(terminoBusqueda);
  const palabrasBusqueda = terminoConAlias
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p.replace(/[^a-z0-9.]/g, "").trim())
    .filter(Boolean);

  const parsearMonto = (valor: string | number | undefined) => {
    if (!valor) return 0;
    const stringLimpio = String(valor).replace(/[^0-9.,]/g, "");
    const conPunto = stringLimpio.replace(/\./g, "").replace(/,/g, ".");
    return Number(conPunto) || 0;
  };

  const precioMinimo = parsearMonto(filtros.precioMinimo);
  const precioMaximo = parsearMonto(filtros.precioMaximo);
  
  // Los descuentos están guardados como enteros (ej. 30 = 30% de descuento)
  const descuentoMinimo = Number(filtros.descuentoMinimo || 0);

  return productos.filter((producto) => {
    // 1. Búsqueda por texto (nombre, marca, tienda, género, categoría, color y talles)
    if (palabrasBusqueda.length > 0) {
      const tallesTexto = (producto.sizes || []).flatMap((s) => [
        String(s),
        String(s).replace(".", ","),
        `talle ${s}`,
      ]).join(" ");

      const textoProductoNormalizado = normalizarTexto([
        producto.name,
        producto.brand,
        producto.storeName,
        producto.storeSlug,
        producto.gender,
        producto.category,
        producto.color,
        tallesTexto
      ].join(" "));

      const coincideTodo = palabrasBusqueda.every((palabra) =>
        textoProductoNormalizado.includes(palabra)
      );

      if (!coincideTodo) {
        return false;
      }
    }

    // 2. Filtro de Marca
    if (filtros.marca) {
      const marcaFiltroNorm = normalizarTexto(filtros.marca);
      const marcaCanonProd = normalizarTexto(normalizarMarca(producto.brand || "", producto.name));
      const marcaRawProd = normalizarTexto(producto.brand || "");
      const coincideMarca = marcaCanonProd === marcaFiltroNorm || marcaRawProd === marcaFiltroNorm || marcaCanonProd.startsWith(marcaFiltroNorm) || marcaRawProd.startsWith(marcaFiltroNorm);
      if (!coincideMarca) {
        return false;
      }
      // brand check done
      if (false) {
        return false;
      }
    }

    // 3. Filtro de Tienda
    if (filtros.tienda) {
      const tiendaFiltroNorm = normalizarTexto(filtros.tienda);
      const tiendaNombreNorm = normalizarTexto(producto.storeName || "");
      const tiendaSlugNorm = normalizarTexto(producto.storeSlug || "");
      if (tiendaNombreNorm !== tiendaFiltroNorm && tiendaSlugNorm !== tiendaFiltroNorm) {
        return false;
      }
    }

    // 4. Filtro de Rango de Precio
    if (precioMinimo && producto.price < precioMinimo) {
      return false;
    }

    if (precioMaximo && producto.price > precioMaximo) {
      return false;
    }

    // 5. Filtro por Talle (100% estricto sobre talles reales disponibles)
    if (filtros.talle) {
      const tallesDisponibles = (producto.sizes?.length ? producto.sizes : (producto.size ? [producto.size] : []))
        .map((t) => String(t).trim().replace(",", "."));
      if (tallesDisponibles.length === 0) {
        return false;
      }
      const talleBuscado = String(filtros.talle).trim().replace(",", ".");
      const talleEquivalentes = obtenerEquivalenciasTalle(talleBuscado);

      const coincideTalle = tallesDisponibles.some((talle) => talleEquivalentes.includes(talle));
      if (!coincideTalle) {
        return false;
      }
    }

    // 6. Filtro por Género (Hombre y Mujer incluyen calzados Unisex)
    if (filtros.genero) {
      const prodGender = (producto.gender || "").replace("Ninos", "Niños");
      if (filtros.genero === "Hombre") {
        if (prodGender !== "Hombre" && prodGender !== "Unisex") return false;
      } else if (filtros.genero === "Mujer") {
        if (prodGender !== "Mujer" && prodGender !== "Unisex") return false;
      } else if (filtros.genero === "Niños") {
        if (prodGender !== "Niños" && prodGender !== "Ninos" && prodGender !== "Niñas") return false;
      } else {
        if (prodGender !== filtros.genero) return false;
      }
    }

    // 7. Filtro de Categoría
    if (filtros.categoria) {
      const catFiltro = normalizarTexto(filtros.categoria);
      const catGuardada = producto.category;
      const catEfectiva = catGuardada ?? normalizarCategoria(producto.category, producto.name) ?? "";
      const catProd = normalizarTexto(catEfectiva);
      if (!catProd.includes(catFiltro)) return false;
    }

    if ((filtros as { subcategoria?: string }).subcategoria) {
      const subFiltro = normalizarTexto((filtros as { subcategoria?: string }).subcategoria ?? "");
      const subGuardada = (producto as { subcategory?: string | null }).subcategory;
      const subProd = normalizarTexto(subGuardada ?? inferirSubcategoria(producto.name, producto.category) ?? "");
      if (!subProd.includes(subFiltro)) return false;
    }

    // 8. Descuento Mínimo
    if (descuentoMinimo && producto.discount < descuentoMinimo) {
      return false;
    }

    // 9. Excluir obligatoriamente cualquier producto que no tenga talles disponibles
    const tallesDisponibles =
      Array.isArray(producto.sizes) && producto.sizes.length > 0
        ? producto.sizes
        : producto.size
          ? [producto.size]
          : [];
    if (tallesDisponibles.length === 0) {
      return false;
    }

    const estaDisponible = producto.available ?? true;
    if (filtros.soloStock && !estaDisponible) {
      return false;
    }

    if (filtros.tipoOferta && producto.offerType !== filtros.tipoOferta) {
      return false;
    }

    if (filtros.envioGratis && !producto.freeShipping) {
      return false;
    }

    return coincideUltimaActualizacion(producto, filtros.ultimaActualizacion);
  });
}

export function ordenarProductos(
  productos: Producto[],
  ordenSeleccionado: OrdenProductos,
) {
  const productosOrdenados = [...productos];

  if (ordenSeleccionado === "recientes") {
    const timestamps = new Map<string, number>();
    for (const p of productosOrdenados) {
      timestamps.set(p.id, Date.parse(p.updatedAt) || 0);
    }
    productosOrdenados.sort(
      (productoA, productoB) =>
        (timestamps.get(productoB.id) ?? 0) - (timestamps.get(productoA.id) ?? 0),
    );
    return productosOrdenados;
  }

  productosOrdenados.sort((productoA, productoB) => {
    switch (ordenSeleccionado) {
      case "precio-asc":
        return productoA.price - productoB.price;
      case "precio-desc":
        return productoB.price - productoA.price;
      case "descuento-desc":
        return productoB.discount - productoA.discount;
      case "descuento-asc":
      default:
        return productoA.discount - productoB.discount;
    }
  });

  return productosOrdenados;
}

export function obtenerProductosDestacados(productos: Producto[], cantidad = 4) {
  return ordenarProductos(productos, "descuento-desc").slice(0, cantidad);
}

export function calcularProductosSimilares(
  productoBase: Producto,
  productos: Producto[],
  cantidad = 4,
) {
  const nombreBase =
    productoBase?.normalizedName ||
    (productoBase?.name ? normalizarTexto(productoBase.name) : "");
  const palabrasBase = new Set(nombreBase.split(" ").filter(Boolean));

  return productos
    .filter((producto) => producto.id !== productoBase.id)
    .map((producto) => {
      let puntaje = 0;

      if (producto.brand === productoBase.brand) {
        puntaje += 4;
      }

      if (producto.category === productoBase.category) {
        puntaje += 3;
      }

      if (producto.storeName === productoBase.storeName) {
        puntaje += 1;
      }

      if (Math.abs(producto.price - productoBase.price) <= 35000) {
        puntaje += 2;
      }

      if (producto.gender === productoBase.gender) {
        puntaje += 1;
      }

      if (palabrasBase.size > 0) {
        const nombreCandidato =
          producto.normalizedName ||
          (producto.name ? normalizarTexto(producto.name) : "");
        let coincidencias = 0;
        for (const palabra of nombreCandidato.split(" ")) {
          if (palabrasBase.has(palabra)) {
            coincidencias++;
            if (coincidencias >= 3) break;
          }
        }
        puntaje += coincidencias;
      }

      return { producto, puntaje };
    })
    .sort((productoA, productoB) => productoB.puntaje - productoA.puntaje)
    .slice(0, cantidad)
    .map((resultado) => resultado.producto);
}

const PALABRAS_RUIDO_MODELO = new Set([
  "zapatillas",
  "zapatilla",
  "botines",
  "botin",
  "running",
  "hombre",
  "mujer",
  "unisex",
  "deportivas",
  "urbanas",
  "calzado",
  "moda",
  "lifestyle",
  "nino",
  "nina",
  "kids",
  "infantil",
  "joven",
  "de",
  "para",
  "con",
  "en",
]);

function extraerTokensModelo(nombre: string, marca: string): Set<string> {
  const limpio = normalizarTexto(nombre);
  const marcaLimpia = normalizarTexto(marca);
  const tokens = limpio
    .split(" ")
    .filter(
      (w) =>
        w.length >= 2 &&
        !PALABRAS_RUIDO_MODELO.has(w) &&
        !marcaLimpia.split(" ").includes(w),
    );
  return new Set(tokens);
}

export function obtenerMismoModeloEnOtrasTiendas(
  productoBase: Producto,
  productos: Producto[],
): Producto[] {
  if (!productoBase?.name || !productoBase?.brand) return [];

  const tokensBase = extraerTokensModelo(productoBase.name, productoBase.brand);
  if (tokensBase.size < 2) return [];

  const marcaBaseNorm = normalizarMarca(productoBase.brand, productoBase.name);

  const candidatos = productos.filter((p) => {
    if (p.id === productoBase.id) return false;
    if (p.storeName === productoBase.storeName) return false;
    if (normalizarMarca(p.brand || "", p.name) !== marcaBaseNorm) return false;

    const pTokens = extraerTokensModelo(p.name, p.brand);
    let coincidencia = 0;
    for (const token of tokensBase) {
      if (pTokens.has(token)) coincidencia++;
    }

    return (
      coincidencia >= Math.min(tokensBase.size, Math.max(2, tokensBase.size - 1))
    );
  });

  // Agrupar por tienda para quedarnos con el mejor precio de cada tienda competidora
  const mejorPorTienda = new Map<string, Producto>();
  for (const c of candidatos) {
    const actual = mejorPorTienda.get(c.storeName);
    if (!actual || c.price < actual.price) {
      mejorPorTienda.set(c.storeName, c);
    }
  }

  // Ordenar por precio ascendente (el más barato primero)
  return Array.from(mejorPorTienda.values()).sort((a, b) => a.price - b.price);
}
