import Link from "next/link";

import { EMAIL_CONTACTO } from "@/lib/contacto";

export function Footer() {
  return (
    <footer className="grano border-t-2 border-tinta bg-petroleo-oscuro pb-24 pt-12 text-white sm:pb-12 sm:pt-16">
      <div className="contenedor grid gap-10 md:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/mascota-default.png" alt="" width={40} height={41} className="mascota-sticker h-12 w-12 -rotate-6 object-contain" />
            <p className="titulo-display text-3xl text-white" translate="no">
              Pisando Ofertas
            </p>
          </div>
          <p className="mt-3 text-[0.9375rem] text-white/75">
            Juntamos las ofertas de zapatillas y botines de las tiendas oficiales de Argentina, con talles y precios
            actualizados todos los días.
          </p>
          <p className="mt-3 text-sm text-white/75">
            Los precios y el stock los define cada tienda y pueden cambiar en cualquier momento.
          </p>
        </div>

        <nav aria-label="Navegación" className="text-[0.9375rem]">
          <p className="font-semibold text-white">Navegación</p>
          <ul className="mt-2 space-y-1 text-white/75">
            <li>
              <Link href="/" className="inline-block py-1 transition-colors hover:text-coral">
                Inicio
              </Link>
            </li>
            <li>
              <Link href="/comparador" className="inline-block py-1 transition-colors hover:text-coral">
                Todas las ofertas
              </Link>
            </li>
            <li>
              <Link href="/#ofertas" className="inline-block py-1 transition-colors hover:text-coral">
                Descuentos de hoy
              </Link>
            </li>
            <li>
              <Link href="/privacidad" className="inline-block py-1 transition-colors hover:text-coral">
                Política de privacidad
              </Link>
            </li>
          </ul>
        </nav>

        <div className="text-[0.9375rem]">
          <p className="font-semibold text-white">Contacto</p>
          <ul className="mt-2 space-y-1 text-white/75">
            <li>
              <a href={`mailto:${EMAIL_CONTACTO}`} className="inline-block break-all py-1 transition-colors hover:text-coral">
                {EMAIL_CONTACTO}
              </a>
            </li>
            <li>Buenos Aires, Argentina</li>
          </ul>
        </div>
      </div>

      <div className="contenedor mt-10 border-t border-white/20 pt-6 text-sm text-white/75">
        © {new Date().getFullYear()} Pisando Ofertas
      </div>
    </footer>
  );
}
