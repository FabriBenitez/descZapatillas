import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-linea bg-superficie pb-24 pt-10 sm:pb-12 sm:pt-14">
      <div className="contenedor grid gap-10 md:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/mascota-default.png" alt="" width={40} height={41} className="h-10 w-10 object-contain" />
            <p className="titulo-seccion text-lg text-tinta" translate="no">
              Pisando Ofertas
            </p>
          </div>
          <p className="mt-3 text-[0.9375rem] text-muted">
            Juntamos las ofertas de zapatillas y botines de las tiendas oficiales de Argentina, con talles y precios
            actualizados todos los días.
          </p>
          <p className="mt-3 text-sm text-muted">
            Los precios y el stock los define cada tienda y pueden cambiar en cualquier momento.
          </p>
        </div>

        <nav aria-label="Navegación" className="text-[0.9375rem]">
          <p className="font-semibold text-tinta">Navegación</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li>
              <Link href="/" className="transition-colors hover:text-tinta">
                Inicio
              </Link>
            </li>
            <li>
              <Link href="/comparador" className="transition-colors hover:text-tinta">
                Todas las ofertas
              </Link>
            </li>
            <li>
              <Link href="/#ofertas" className="transition-colors hover:text-tinta">
                Descuentos de hoy
              </Link>
            </li>
          </ul>
        </nav>

        <div className="text-[0.9375rem]">
          <p className="font-semibold text-tinta">Contacto</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li>
              <a href="mailto:hola@pisandoofertas.com" className="break-all transition-colors hover:text-tinta">
                hola@pisandoofertas.com
              </a>
            </li>
            <li>Buenos Aires, Argentina</li>
          </ul>
        </div>
      </div>

      <div className="contenedor mt-10 border-t border-linea pt-6 text-sm text-muted">
        © {new Date().getFullYear()} Pisando Ofertas
      </div>
    </footer>
  );
}
