/** "Salvador - BA | Bahia" → { cidade, uf, regiao } */
export function lerCidades(texto: string) {
  const out: { cidade: string; uf: string; regiao?: string }[] = [];
  for (const linha of texto.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [local, regiao] = linha.split("|").map((s) => s.trim());
    const m = local.match(/^(.+?)\s*[-/]\s*([A-Za-z]{2})$/);
    if (!m) throw new Error(`Linha inválida: "${linha}". Use "Cidade - UF | Região".`);
    out.push({ cidade: m[1].trim(), uf: m[2].toUpperCase(), ...(regiao ? { regiao } : {}) });
  }
  return out;
}
