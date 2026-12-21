// Esqueletos que copian la forma real de las tarjetas para evitar saltos de layout
export function ProductCardSkeleton({ vista = "grid" }: { vista?: "grid" | "lista" }) {
  const esLista = vista === "lista";
  return (
    <div
      aria-hidden="true"
      className={`flex overflow-hidden rounded-xl border border-linea bg-superficie ${
        esLista ? "flex-row" : "flex-col"
      }`}
    >
      <div className={`skeleton rounded-none ${esLista ? "w-32 shrink-0 sm:w-52" : "aspect-square w-full"}`} />
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        <div className="skeleton h-3 w-16" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton mt-2 h-6 w-28" />
        <div className="skeleton h-3 w-20" />
      </div>
    </div>
  );
}

export function ProductListSkeleton({
  cantidad = 8,
  vista = "grid",
}: {
  cantidad?: number;
  vista?: "grid" | "lista";
}) {
  return (
    <div
      className={
        vista === "lista"
          ? "grid gap-2.5 sm:gap-3"
          : "grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5"
      }
    >
      {Array.from({ length: cantidad }).map((_, i) => (
        <ProductCardSkeleton key={i} vista={vista} />
      ))}
    </div>
  );
}

export function FiltrosSkeleton() {
  return (
    <div aria-hidden="true" className="panel space-y-6 p-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

export function ComparadorSkeleton() {
  return (
    <div className="contenedor grid gap-6 py-6 sm:py-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div className="hidden lg:block">
        <FiltrosSkeleton />
      </div>
      <div className="min-w-0 space-y-6">
        <div className="skeleton h-9 w-64" />
        <ProductListSkeleton cantidad={8} />
      </div>
    </div>
  );
}
