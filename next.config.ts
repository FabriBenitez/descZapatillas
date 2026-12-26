import type { NextConfig } from "next";

const esDesarrollo = process.env.NODE_ENV === "development";

// Lista de lo único que el navegador puede cargar en la web. Si se suma un servicio
// externo (métricas, chat, publicidad), hay que agregar su dominio acá o no va a funcionar.
const politicaDeContenido = [
  "default-src 'self'",
  // 'unsafe-inline' es necesario: las páginas son estáticas y Next.js inserta scripts en el HTML
  `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ""} https://*.contentsquare.net https://app.contentsquare.com https://*.hotjar.com https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline' https://app.contentsquare.com https://*.hotjar.com",
  // Las fotos vienen de muchas tiendas y cambian seguido, así que se acepta cualquier origen HTTPS
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://*.hotjar.com https://*.contentsquare.net",
  `connect-src 'self'${esDesarrollo ? " ws:" : ""} https://*.contentsquare.net https://*.contentsquare.com https://*.hotjar.com https://*.hotjar.io wss://*.hotjar.com https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com`,
  "frame-src https://*.hotjar.com https://www.googletagmanager.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "www.moov.com.ar",
      },
      {
        protocol: "https",
        hostname: "essential.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "www.dexter.com.ar",
      },
      {
        protocol: "https",
        hostname: "www.stockcenter.com.ar",
      },
      {
        protocol: "https",
        hostname: "www.opensports.com.ar",
      },
      {
        protocol: "https",
        hostname: "www-cdn.solodeportes.com.ar",
      },
      {
        protocol: "https",
        hostname: "www.digitalsport.com.ar",
      },
      {
        protocol: "https",
        hostname: "sportline.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "sevensportio.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "newsport.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "dashdeportes.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "sporting.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "megasports.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "chelseaio.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "sportotalar.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "www.grid.com.ar",
      },
      {
        protocol: "https",
        hostname: "images.nike.com",
      },
      {
        protocol: "https",
        hostname: "assets.adidas.com",
      },
      {
        protocol: "https",
        hostname: "images.puma.com",
      },
      {
        protocol: "https",
        hostname: "nb.scene7.com",
      },
      {
        protocol: "https",
        hostname: "images.converse.com",
      },
      {
        protocol: "https",
        hostname: "images.asics.com",
      },
      {
        protocol: "https",
        hostname: "images.vans.com",
      },
      {
        protocol: "https",
        hostname: "images.reebok.com",
      },
      {
        protocol: "https",
        hostname: "underarmour.scene7.com",
      },
      {
        protocol: "https",
        hostname: "images.fila.com",
      },
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
      },
      {
        protocol: "https",
        hostname: "mmgrim2.azureedge.net",
      },
      {
        protocol: "https",
        hostname: "www.tripstore.com.ar",
      },
      {
        protocol: "https",
        hostname: "tripstore.com.ar",
      },
      {
        protocol: "https",
        hostname: "www.tiendafuencarral.com.ar",
      },
      {
        protocol: "https",
        hostname: "tiendafuencarral.com.ar",
      },
      {
        protocol: "https",
        hostname: "www.underarmour.com.ar",
      },
      {
        protocol: "https",
        hostname: "underarmour.com.ar",
      },
      {
        protocol: "https",
        hostname: "www.vans.com.ar",
      },
      {
        protocol: "https",
        hostname: "vans.com.ar",
      },
      {
        protocol: "https",
        hostname: "**.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "**.vtexassets.com",
      },
      {
        protocol: "https",
        hostname: "asicsar.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "filaar.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "topperarg.vteximg.com.br",
      },
      {
        protocol: "https",
        hostname: "tiendain.vtexassets.com",
      },
      {
        protocol: "https",
        hostname: "celadasa.vtexassets.com",
      },
      {
        protocol: "https",
        hostname: "templofutbol.vtexassets.com",
      },
    ],
  },
  async headers() {
    return [
      {
        // Aplicar estas cabeceras a todas las rutas de la web
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: politicaDeContenido, // Limita qué scripts y servicios externos se pueden cargar
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff", // Evita que el navegador intente adivinar el tipo de contenido y prevenga XSS
          },
          {
            key: "X-Frame-Options",
            value: "DENY", // Evita el "Clickjacking" impidiendo que tu sitio se cargue en un iframe externo
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block", // Bloquea la carga de la página si se detecta un ataque XSS
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin", // Protege la privacidad no enviando la URL completa a otros sitios
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload", // Fuerza el uso de HTTPS
          },
        ],
      },
    ];
  },
};

export default nextConfig;
