interface TickerProps {
  frases: string[];
}

function Estrella() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.4 7.2H22l-6 4.6 2.3 7.2L12 16.6 5.7 21l2.3-7.2-6-4.6h7.6z" />
    </svg>
  );
}

// Cinta que corre con las frases de la marca. Se pausa al pasar el mouse y queda quieta con movimiento reducido.
export function Ticker({ frases }: TickerProps) {
  const fila = (oculta: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={oculta || undefined}>
      {frases.map((frase, i) => (
        <li key={i} className="flex items-center gap-6 pr-6">
          <span className="titulo-seccion whitespace-nowrap text-2xl sm:text-3xl">{frase}</span>
          <Estrella />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="ticker-contenedor relative -my-4 overflow-hidden border-y-2 border-tinta bg-coral py-3 text-tinta -rotate-1 sm:-my-5">
      <div className="ticker">
        {fila(false)}
        {fila(true)}
      </div>
    </div>
  );
}
