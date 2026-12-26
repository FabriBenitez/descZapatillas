import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { EMAIL_CONTACTO } from "@/lib/contacto";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Qué datos se registran cuando usás Pisando Ofertas, para qué se usan, quién los recibe y cómo ejercer tus derechos.",
  alternates: {
    canonical: "/privacidad",
  },
};

const claseEnlace = "font-medium text-petroleo underline underline-offset-2";

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="titulo-seccion text-2xl text-tinta">{titulo}</h2>
      <div className="mt-3 space-y-3 text-base leading-relaxed text-tinta">{children}</div>
    </section>
  );
}

export default function PrivacidadPage() {
  return (
    <>
      <Header />
      <main id="contenido" className="flex-1 py-12 sm:py-16">
        <article className="contenedor">
          <div className="max-w-[68ch]">
            <h1 className="titulo-display text-4xl text-tinta sm:text-5xl">Política de privacidad</h1>
            <p className="mt-4 text-sm text-muted">Última actualización: 26 de diciembre de 2026</p>

            <Seccion titulo="Lo más importante">
              <p>
                Para usar Pisando Ofertas no hace falta crear una cuenta ni dejar tu nombre, correo o teléfono. No
                vendemos nada en esta web: cuando elegís una oferta, la compra se hace en la tienda.
              </p>
              <p>
                Sí usamos servicios que miden cómo se usa la web. Acá te contamos cuáles son y qué pueden registrar.
              </p>
            </Seccion>

            <Seccion titulo="Qué datos se registran">
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Uso de la web:</strong> páginas que visitás, clics, desplazamiento y recorrido dentro del
                  sitio, que se pueden ver como mapas de calor o como la repetición de una visita.
                </li>
                <li>
                  <strong>Datos técnicos:</strong> dirección IP, ubicación aproximada, tipo de dispositivo, navegador y
                  página desde la que llegaste.
                </li>
                <li>
                  <strong>Tu talle preferido:</strong> si filtrás por talle, queda guardado en tu navegador para la
                  próxima visita. No lo guardamos en nuestros servidores y se borra al quitar el filtro o al limpiar los
                  datos del navegador.
                </li>
                <li>
                  <strong>Si nos escribís:</strong> tu dirección de correo y lo que nos cuentes, sólo para responderte.
                </li>
              </ul>
            </Seccion>

            <Seccion titulo="Para qué se usan y quién los recibe">
              <p>
                Los usamos para entender qué funciona, corregir errores y mejorar la web. Los reciben y procesan estos
                servicios, que pueden guardar los datos fuera de Argentina y usar cookies o tecnologías similares:
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Hotjar y Contentsquare:</strong> mapas de calor y análisis de las visitas.
                </li>
                <li>
                  <strong>Vercel:</strong> aloja la web y mide la cantidad de visitas.
                </li>
                {process.env.NEXT_PUBLIC_GA_ID && (
                  <li>
                    <strong>Google Analytics:</strong> estadísticas de visitas.
                  </li>
                )}
              </ul>
              <p>
                Las fotos de los productos se cargan desde las webs de las tiendas, que por eso pueden recibir tu
                dirección IP. Cuando entrás a una oferta, le avisamos a la tienda que llegaste desde Pisando Ofertas, y
                desde ahí se aplica la política de privacidad de esa tienda.
              </p>
            </Seccion>

            <Seccion titulo="Cómo evitar la medición">
              <p>
                Dar estos datos es opcional. Podés bloquear o borrar las cookies desde tu navegador, o usar un bloqueador
                de rastreadores, y la web va a seguir funcionando.
              </p>
            </Seccion>

            <Seccion titulo="Tus derechos">
              <p>
                El responsable de los datos es Pisando Ofertas, de Buenos Aires, Argentina. Podés pedirnos acceder a tus
                datos personales, corregirlos o eliminarlos escribiendo a{" "}
                <a href={`mailto:${EMAIL_CONTACTO}`} className={claseEnlace}>
                  {EMAIL_CONTACTO}
                </a>
                .
              </p>
              <p>
                El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en
                forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al
                efecto, conforme lo establecido en el artículo 14, inciso 3 de la Ley N° 25.326.
              </p>
              <p>
                LA AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326,
                tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en
                sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.
              </p>
            </Seccion>

            <Seccion titulo="Cambios">
              <p>Si cambia algo de esta política, vamos a actualizar esta página y su fecha.</p>
            </Seccion>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
