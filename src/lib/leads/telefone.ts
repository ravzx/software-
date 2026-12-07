// DDDs válidos no Brasil (Anatel)
const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export type Telefone = { e164: string | null; tipo: "celular" | "fixo" | null; original: string | null };

/**
 * Normaliza telefone brasileiro para E.164 (+55DDDNUMERO).
 * Celular = depois do DDD, 9 dígitos começando com 9. O resto é fixo.
 * Números sem DDD (0800, 4004...) ficam sem E.164.
 */
export function normalizarTelefone(internacional?: string | null, nacional?: string | null): Telefone {
  const original = (internacional || nacional || "").trim() || null;
  if (!original) return { e164: null, tipo: null, original: null };

  let d = original.replace(/\D/g, "");
  if (internacional && d.startsWith("55")) d = d.slice(2);
  else if (!internacional) {
    if (/^0[3589]00/.test(d)) return { e164: null, tipo: null, original }; // 0800, 0300...
    d = d.replace(/^0+/, ""); // (0xx71) / 0 de discagem
    if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  }
  if (d.startsWith("0") || (d.length !== 10 && d.length !== 11)) {
    return { e164: null, tipo: null, original };
  }
  const ddd = d.slice(0, 2);
  if (!DDDS.has(Number(ddd))) return { e164: null, tipo: null, original };
  const numero = d.slice(2);
  const tipo = numero.length === 9 && numero.startsWith("9") ? "celular" : "fixo";
  return { e164: `+55${d}`, tipo, original };
}

/** "+5571999998888" -> "(71) 99999-8888" */
export function formatarTelefone(e164: string | null | undefined) {
  if (!e164) return "—";
  const d = e164.replace(/^\+55/, "");
  const ddd = d.slice(0, 2);
  const n = d.slice(2);
  return n.length === 9 ? `(${ddd}) ${n.slice(0, 5)}-${n.slice(5)}` : `(${ddd}) ${n.slice(0, 4)}-${n.slice(4)}`;
}
