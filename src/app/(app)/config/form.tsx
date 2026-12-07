"use client";
import { useActionState } from "react";
import { salvarConfig, type EstadoConfig } from "./actions";
import type { Settings } from "@/lib/settings";

function Campo({ nome, rotulo, valor, passo = "1", ajuda }: { nome: string; rotulo: string; valor: number; passo?: string; ajuda?: string }) {
  return (
    <div>
      <label htmlFor={nome} className="label">{rotulo}</label>
      <input id={nome} name={nome} type="number" step={passo} defaultValue={valor} className="input" required />
      {ajuda && <p className="mt-1 text-sm text-muted">{ajuda}</p>}
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="card">
      <legend className="px-1 text-lg font-semibold">{titulo}</legend>
      <div className="mt-2 grid gap-4 md:grid-cols-3">{children}</div>
    </fieldset>
  );
}

export function FormConfig({ s }: { s: Settings }) {
  const [estado, acao, pendente] = useActionState<EstadoConfig, FormData>(salvarConfig, {});
  const cidades = s.cidades.map((c) => `${c.cidade} - ${c.uf}${c.regiao ? ` | ${c.regiao}` : ""}`).join("\n");
  return (
    <form action={acao} className="space-y-5">
      <Secao titulo="Pontuação do lead (0 a 100)">
        <Campo nome="peso_sem_site" rotulo="Sem site" valor={s.peso_sem_site} />
        <Campo nome="peso_rede_social" rotulo="Só rede social/link" valor={s.peso_rede_social} />
        <Campo nome="peso_celular" rotulo="Telefone celular" valor={s.peso_celular} />
        <Campo nome="peso_muitas_avaliacoes" rotulo="Muitas avaliações" valor={s.peso_muitas_avaliacoes} />
        <Campo nome="min_avaliacoes_muitas" rotulo="…a partir de (avaliações)" valor={s.min_avaliacoes_muitas} />
        <Campo nome="peso_nota_alta" rotulo="Nota alta" valor={s.peso_nota_alta} />
        <Campo nome="nota_alta_min" rotulo="…a partir de (nota)" valor={s.nota_alta_min} passo="0.1" />
        <Campo nome="peso_poucas_avaliacoes" rotulo="Poucas avaliações" valor={s.peso_poucas_avaliacoes} ajuda="Use número negativo para tirar pontos." />
        <Campo nome="max_avaliacoes_poucas" rotulo="…até (avaliações)" valor={s.max_avaliacoes_poucas} />
        <Campo nome="pontuacao_minima_qualificado" rotulo="Qualificado a partir de" valor={s.pontuacao_minima_qualificado} ajuda="Usado em “importar todos os qualificados”." />
      </Secao>

      <Secao titulo="Google Places e busca">
        <Campo nome="limite_consultas_google" rotulo="Limite de consultas por mês" valor={s.limite_consultas_google} ajuda="Cada página de resultados = 1 consulta." />
        <div className="md:col-span-2">
          <label htmlFor="nichos" className="label">Nichos (um por linha)</label>
          <textarea id="nichos" name="nichos" rows={3} defaultValue={s.nichos.join("\n")} className="input" />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="cidades" className="label">Cidades salvas (uma por linha: Cidade - UF | Região)</label>
          <textarea id="cidades" name="cidades" rows={4} defaultValue={cidades} placeholder={"Salvador - BA | Bahia\nCampinas - SP | Interior SP"} className="input" />
        </div>
      </Secao>

      <Secao titulo="Time, agenda e comissões">
        <div>
          <label htmlFor="nome_empresa" className="label">Nome da empresa (roteiro)</label>
          <input id="nome_empresa" name="nome_empresa" defaultValue={s.nome_empresa} className="input" />
        </div>
        <Campo nome="meta_ligacoes_dia" rotulo="Meta de ligações por dia" valor={s.meta_ligacoes_dia} />
        <Campo nome="duracao_reuniao_min" rotulo="Duração da reunião (min)" valor={s.duracao_reuniao_min} />
        <Campo nome="comissao_reuniao_realizada" rotulo="Comissão por reunião realizada (R$)" valor={s.comissao_reuniao_realizada} passo="0.01" />
        <Campo nome="comissao_venda_fechada" rotulo="Comissão por venda fechada (R$)" valor={s.comissao_venda_fechada} passo="0.01" />
      </Secao>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex items-center gap-4 rounded-2xl border border-line bg-surface p-3 md:bottom-4">
        <button className="btn btn-accent min-w-40" disabled={pendente}>{pendente ? "Salvando…" : "Salvar"}</button>
        {estado.ok && <p role="status" className="text-base text-accent">Configurações salvas.</p>}
        {estado.erro && <p role="alert" className="text-base text-erro">{estado.erro}</p>}
      </div>
    </form>
  );
}
