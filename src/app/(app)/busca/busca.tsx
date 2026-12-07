"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { buscarLeads, importarLeads } from "./actions";
import type { LinhaPrevia, ResultadoBusca, ResultadoImportacao } from "./tipos";
import { formatarTelefone } from "@/lib/leads/telefone.ts";

const ROTULO_SITE = { proprio: "Site próprio", rede_social: "Só rede social/link", sem_site: "Sem site" } as const;
const ROTULO_SITUACAO = { novo: "Novo", ja_na_base: "Já na base", repetido: "Repetido", bloqueado: "Não ligar" } as const;

type Props = {
  nichos: string[];
  cidades: { cidade: string; uf: string; regiao?: string }[];
  usoInicial: { usadas: number; limite: number };
  minimoQualificado: number;
};

export function Busca({ nichos, cidades, usoInicial, minimoQualificado }: Props) {
  const [palavra, setPalavra] = useState(nichos[0] ?? "");
  const [cidade, setCidade] = useState(cidades[0]?.cidade ?? "");
  const [uf, setUf] = useState(cidades[0]?.uf ?? "");
  const [regiao, setRegiao] = useState(cidades[0]?.regiao ?? "");
  const [paginas, setPaginas] = useState(1);
  const [comAvaliacoes, setComAvaliacoes] = useState(false);
  const [uso, setUso] = useState(usoInicial);
  const [res, setRes] = useState<ResultadoBusca | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [imp, setImp] = useState<ResultadoImportacao | null>(null);
  const [buscando, iniciarBusca] = useTransition();
  const [importando, iniciarImport] = useTransition();

  const bloqueado = uso.usadas >= uso.limite;
  const restantes = Math.max(0, uso.limite - uso.usadas);
  const linhas = useMemo(() => res?.linhas ?? [], [res]);
  const novas = useMemo(() => linhas.filter((l) => l.situacao === "novo"), [linhas]);
  const qualificadas = useMemo(() => linhas.filter((l) => l.qualificado), [linhas]);

  function escolherCidade(i: string) {
    const c = cidades[Number(i)];
    if (!c) return;
    setCidade(c.cidade);
    setUf(c.uf);
    setRegiao(c.regiao ?? "");
  }

  function buscar(ev: React.FormEvent) {
    ev.preventDefault();
    setImp(null);
    iniciarBusca(async () => {
      const r = await buscarLeads({ palavra, cidade, uf, regiao, paginas, comAvaliacoes });
      setRes(r);
      if (r.uso) setUso(r.uso);
      setSel(new Set((r.linhas ?? []).filter((l) => l.qualificado).map((l) => l.place_id)));
    });
  }

  function importar(lista: LinhaPrevia[]) {
    iniciarImport(async () => {
      const r = await importarLeads(lista);
      setImp(r);
      if (!r.erro) {
        const ids = new Set(lista.map((l) => l.place_id));
        setRes((prev) =>
          prev?.linhas
            ? { ...prev, linhas: prev.linhas.map((l) => (ids.has(l.place_id) ? { ...l, situacao: "ja_na_base", qualificado: false } : l)) }
            : prev,
        );
        setSel(new Set());
      }
    });
  }

  function alternar(id: string) {
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={buscar} className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="palavra" className="label">Palavra-chave</label>
            <input id="palavra" list="nichos" className="input" value={palavra} onChange={(e) => setPalavra(e.target.value)} placeholder="instalação de ar condicionado" required />
            <datalist id="nichos">{nichos.map((n) => <option key={n} value={n} />)}</datalist>
          </div>
          {cidades.length > 0 && (
            <div>
              <label htmlFor="preset" className="label">Cidade salva</label>
              <select id="preset" className="input" defaultValue="" onChange={(e) => escolherCidade(e.target.value)}>
                <option value="">Escolher…</option>
                {cidades.map((c, i) => (
                  <option key={`${c.cidade}-${c.uf}`} value={i}>{c.cidade} - {c.uf}{c.regiao ? ` (${c.regiao})` : ""}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="cidade" className="label">Cidade</label>
            <input id="cidade" className="input" value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Salvador" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="uf" className="label">UF</label>
              <input id="uf" className="input uppercase" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} placeholder="BA" required />
            </div>
            <div>
              <label htmlFor="paginas" className="label">Páginas</label>
              <select id="paginas" className="input" value={paginas} onChange={(e) => setPaginas(Number(e.target.value))}>
                <option value={1}>1 (até 20)</option>
                <option value={2}>2 (até 40)</option>
                <option value={3}>3 (até 60)</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="regiao" className="label">Região (opcional)</label>
            <input id="regiao" className="input" value={regiao} onChange={(e) => setRegiao(e.target.value)} placeholder="Bahia, Interior SP…" />
          </div>
        </div>

        <label className="flex items-start gap-3 text-base">
          <input type="checkbox" className="mt-1 size-5 accent-accent" checked={comAvaliacoes} onChange={(e) => setComAvaliacoes(e.target.checked)} />
          <span>
            Trazer avaliações
            {comAvaliacoes && (
              <span className="mt-1 block text-erro">
                Atenção: pedir avaliações muda a faixa de cobrança do Google (SKU mais caro) em todas as consultas desta busca.
              </span>
            )}
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-base">
            <span className={bloqueado ? "font-semibold text-erro" : "font-semibold"}>
              {uso.usadas} de {uso.limite} consultas usadas
            </span>
            <span className="text-muted"> neste mês · esta busca usa até {paginas}</span>
          </p>
          <button className="btn btn-accent min-w-40" disabled={buscando || bloqueado}>
            {buscando ? "Buscando…" : bloqueado ? "Limite atingido" : "Buscar"}
          </button>
        </div>
        {!bloqueado && restantes < paginas && (
          <p className="text-base text-erro">Restam só {restantes} consulta(s) no mês; a busca vai parar no limite.</p>
        )}
      </form>

      {res?.erro && <p role="alert" className="card text-base text-erro">{res.erro}</p>}
      {res?.aviso && <p role="alert" className="card text-base text-erro">{res.aviso}</p>}

      {linhas.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-base text-muted">
              {linhas.length} empresas abertas · {novas.length} novas · {qualificadas.length} qualificadas (≥ {minimoQualificado} pts)
              {res?.descartadosFechados ? ` · ${res.descartadosFechados} fechadas descartadas` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <button className="btn" disabled={importando || sel.size === 0} onClick={() => importar(linhas.filter((l) => sel.has(l.place_id)))}>
                Importar selecionados ({sel.size})
              </button>
              <button className="btn btn-accent" disabled={importando || qualificadas.length === 0} onClick={() => importar(qualificadas)}>
                {importando ? "Importando…" : `Importar todos os qualificados (${qualificadas.length})`}
              </button>
            </div>
          </div>

          {imp?.erro && <p role="alert" className="text-base text-erro">{imp.erro}</p>}
          {imp && !imp.erro && (
            <p role="status" className="card text-base">
              <span className="font-semibold text-accent">{imp.inseridos} importados.</span>{" "}
              {imp.duplicados ? `${imp.duplicados} já existiam. ` : ""}
              {imp.bloqueados ? `${imp.bloqueados} bloqueados (não ligar). ` : ""}
              <Link href="/leads" className="underline">Ver leads</Link>
            </p>
          )}

          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="tabela min-w-[900px]">
              <thead>
                <tr>
                  <th className="w-10"><span className="sr-only">Selecionar</span></th>
                  <th>Pts</th>
                  <th>Empresa</th>
                  <th>Telefone</th>
                  <th>Site</th>
                  <th>Nota</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => {
                  const pode = l.situacao === "novo" && !!l.telefone_e164;
                  return (
                    <tr key={l.place_id + l.situacao} className={pode ? "" : "opacity-60"}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Selecionar ${l.nome}`}
                          className="size-5 accent-accent"
                          disabled={!pode}
                          checked={sel.has(l.place_id)}
                          onChange={() => alternar(l.place_id)}
                        />
                      </td>
                      <td className={`text-lg font-bold ${l.qualificado ? "text-accent" : ""}`}>{l.pontuacao}</td>
                      <td>
                        <p className="font-semibold">{l.nome}</p>
                        <p className="text-sm text-muted">{l.cidade} - {l.uf}</p>
                      </td>
                      <td>
                        <p>{formatarTelefone(l.telefone_e164)}</p>
                        <p className="text-sm text-muted">{l.telefone_tipo === "celular" ? "Celular" : l.telefone_tipo === "fixo" ? "Fixo" : "Sem telefone"}</p>
                      </td>
                      <td>
                        <p>{ROTULO_SITE[l.site_situacao]}</p>
                        {l.site_url && (
                          <a href={l.site_url} target="_blank" rel="noreferrer" className="block max-w-56 truncate text-sm text-muted underline">
                            {l.site_url}
                          </a>
                        )}
                      </td>
                      <td>{l.nota != null ? `${l.nota.toFixed(1).replace(".", ",")} (${l.avaliacoes})` : `— (${l.avaliacoes})`}</td>
                      <td>
                        <span className={`chip ${l.situacao === "novo" ? "chip-accent" : ""}`}>{ROTULO_SITUACAO[l.situacao]}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
