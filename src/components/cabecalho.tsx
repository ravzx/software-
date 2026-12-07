export function Cabecalho({ titulo, sub, children }: { titulo: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{titulo}</h1>
        {sub && <p className="mt-1 text-base text-muted">{sub}</p>}
      </div>
      {children}
    </header>
  );
}

export function EmBreve({ etapa, itens }: { etapa: number; itens: string[] }) {
  return (
    <div className="card">
      <p className="text-base font-semibold text-accent">Chega na etapa {etapa}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-muted">
        {itens.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
