"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

const categoriasRapidas = [
  { label: "50% o más", href: "/comparador?descuento=50" },
  { label: "Zapatillas", href: "/comparador?categoria=Zapatillas" },
  { label: "Botines", href: "/comparador?categoria=Botines" },
  { label: "Nike", href: "/comparador?marca=Nike" },
  { label: "Adidas", href: "/comparador?marca=Adidas" },
  { label: "Puma", href: "/comparador?marca=Puma" },
  { label: "New Balance", href: "/comparador?marca=New+Balance" },
];

interface HeaderProps {
  terminoBusqueda?: string;
  alCambiarBusqueda?: (valor: string) => void;
  alEnviarBusqueda?: () => void;
  ocultarBuscador?: boolean;
}

export function Header({
  terminoBusqueda = "",
  alCambiarBusqueda,
  alEnviarBusqueda,
  ocultarBuscador = false,
}: HeaderProps) {
  const router = useRouter();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [terminoLocal, setTerminoLocal] = useState(terminoBusqueda);
  const valorBusqueda = alCambiarBusqueda ? terminoBusqueda : terminoLocal;

  function navegarAlComparador(valor: string) {
    const parametros = new URLSearchParams();

    if (valor.trim()) {
      parametros.set("q", valor.trim());
    }

    if (typeof window !== "undefined") {
      sessionStorage.removeItem("comparadorState");
    }

    router.push(`/comparador${parametros.toString() ? `?${parametros}` : ""}`);
  }

  function enviarBusqueda(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (alEnviarBusqueda) {
      alEnviarBusqueda();
    } else {
      navegarAlComparador(valorBusqueda);
    }

    setMenuAbierto(false);
  }

  function limpiarBusqueda() {
    if (alCambiarBusqueda) {
      alCambiarBusqueda("");
    } else {
      setTerminoLocal("");
      if (typeof window !== "undefined" && window.location.pathname === "/comparador") {
        window.dispatchEvent(new CustomEvent("nuevaBusqueda", { detail: "" }));
      }
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-linea bg-superficie/95 backdrop-blur-md supports-[backdrop-filter]:bg-superficie/85">
      <div className="contenedor flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="flex min-w-0 shrink-0 items-center gap-2"
          onClick={() => setMenuAbierto(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/mascota-default.png"
            alt=""
            width={40}
            height={41}
            className="h-10 w-10 object-contain"
          />
          <span className="titulo-seccion text-[1.0625rem] leading-none text-tinta" translate="no">
            Pisando Ofertas
          </span>
        </Link>

        {!ocultarBuscador && (
          <form
            role="search"
            className="hidden max-w-md flex-1 md:flex"
            onSubmit={enviarBusqueda}
          >
            <label htmlFor="busqueda-header" className="sr-only">
              Buscar zapatillas
            </label>
            <div className="relative w-full">
              <IconoLupa className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="busqueda-header"
                type="search"
                name="q"
                autoComplete="off"
                value={valorBusqueda}
                onChange={(evento) => {
                  if (alCambiarBusqueda) {
                    alCambiarBusqueda(evento.target.value);
                  } else {
                    setTerminoLocal(evento.target.value);
                  }
                }}
                placeholder="Buscá modelo o marca…"
                className="campo h-10 min-h-10 rounded-full bg-papel pl-9 pr-9 text-[0.9375rem]"
              />
              {valorBusqueda && (
                <button
                  type="button"
                  onClick={limpiarBusqueda}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-hundido hover:text-tinta"
                >
                  <IconoCerrar className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>
        )}

        <div className="flex items-center gap-1">
          <Link
            href="/comparador"
            className="hidden h-10 items-center rounded-full px-4 text-[0.9375rem] font-semibold text-tinta transition-colors hover:bg-hundido sm:inline-flex"
          >
            Catálogo
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-tinta transition-colors hover:bg-hundido md:hidden"
            onClick={() => setMenuAbierto(!menuAbierto)}
            aria-expanded={menuAbierto}
            aria-controls="menu-mobile"
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={menuAbierto ? "M6 18L18 6M6 6l12 12" : "M4 7h16M4 12h16M4 17h16"}
              />
            </svg>
          </button>
        </div>
      </div>

      {menuAbierto && (
        <div id="menu-mobile" className="border-t border-linea bg-superficie md:hidden">
          <div className="contenedor space-y-4 py-4">
            {!ocultarBuscador && (
              <form role="search" onSubmit={enviarBusqueda} className="relative">
                <label htmlFor="busqueda-menu" className="sr-only">
                  Buscar zapatillas
                </label>
                <IconoLupa className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="busqueda-menu"
                  type="search"
                  name="q"
                  autoComplete="off"
                  value={valorBusqueda}
                  onChange={(e) =>
                    alCambiarBusqueda ? alCambiarBusqueda(e.target.value) : setTerminoLocal(e.target.value)
                  }
                  placeholder="Buscá modelo, marca o talle…"
                  className="campo rounded-full bg-papel pl-9"
                />
              </form>
            )}

            <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-2">
              <Link
                href="/comparador"
                onClick={() => setMenuAbierto(false)}
                className="chip chip--activo"
              >
                Ver todo el catálogo
              </Link>
              {categoriasRapidas.map((cat) => (
                <Link
                  key={cat.label}
                  href={cat.href}
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      sessionStorage.removeItem("comparadorState");
                    }
                    setMenuAbierto(false);
                  }}
                  className="chip"
                >
                  {cat.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}

export function IconoLupa({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function IconoCerrar({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25} aria-hidden="true">
      <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
