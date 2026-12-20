import Link from "next/link";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="contenido" className="flex-1 py-16 sm:py-24">
        <div className="contenedor flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/mascota-triste.png" alt="" width={140} height={144} className="h-36 w-36 object-contain" />
          <h1 className="titulo-display mt-6 max-w-[18ch] text-4xl text-tinta">Esta página no existe</h1>
          <p className="mt-3 max-w-md text-base text-muted">
            Puede que el enlace esté mal escrito o que la página se haya movido.
          </p>
          <Link href="/" className="boton boton--primario mt-8 rounded-full px-6">
            Volver al inicio
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
