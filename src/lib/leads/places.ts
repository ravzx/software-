import { normalizarTelefone } from "./telefone.ts";
import { situacaoSite, type SituacaoSite } from "./site.ts";
import { pontuar, type Pesos } from "./pontuacao.ts";

export const PLACES_URL = "https://places.googleapis.com/v1/places:searchText";

const CAMPOS = [
  "places.id", "places.displayName", "places.formattedAddress", "places.addressComponents",
  "places.location", "places.nationalPhoneNumber", "places.internationalPhoneNumber",
  "places.rating", "places.userRatingCount", "places.websiteUri", "places.googleMapsUri",
  "places.regularOpeningHours", "places.businessStatus", "places.primaryType", "nextPageToken",
];

export function fieldMask(comAvaliacoes: boolean) {
  return (comAvaliacoes ? [...CAMPOS, "places.reviews"] : CAMPOS).join(",");
}

export function textoBusca(palavra: string, cidade: string, uf: string) {
  return `${palavra.trim()} em ${cidade.trim()} - ${uf.trim().toUpperCase()}`;
}

type ComponenteEndereco = { longText?: string; shortText?: string; types?: string[] };
export type PlaceApi = {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  addressComponents?: ComponenteEndereco[];
  location?: { latitude?: number; longitude?: number };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  googleMapsUri?: string;
  regularOpeningHours?: unknown;
  businessStatus?: string;
  primaryType?: string;
  reviews?: unknown[];
};

export type LeadPrevia = {
  place_id: string;
  nome: string;
  endereco: string | null;
  cidade: string | null;
  uf: string | null;
  regiao: string | null;
  nicho: string | null;
  lat: number | null;
  lng: number | null;
  telefone_e164: string | null;
  telefone_original: string | null;
  telefone_tipo: "celular" | "fixo" | null;
  site_url: string | null;
  site_situacao: SituacaoSite;
  nota: number | null;
  avaliacoes: number;
  maps_url: string | null;
  horario_funcionamento: unknown;
  business_status: string | null;
  tipo_principal: string | null;
  avaliacoes_texto: unknown[] | null;
  pontuacao: number;
};

function componente(c: ComponenteEndereco[] | undefined, tipo: string) {
  return c?.find((x) => x.types?.includes(tipo));
}

/** Converte um resultado do Google em lead tratado e pontuado. */
export function tratarPlace(
  p: PlaceApi,
  ctx: { nicho: string; regiao: string | null; cidade: string; uf: string },
  pesos: Pesos,
): LeadPrevia {
  const tel = normalizarTelefone(p.internationalPhoneNumber, p.nationalPhoneNumber);
  const site = situacaoSite(p.websiteUri);
  const avaliacoes = p.userRatingCount ?? 0;
  const nota = p.rating ?? null;
  const uf = componente(p.addressComponents, "administrative_area_level_1")?.shortText?.toUpperCase().slice(0, 2) ?? ctx.uf;
  const cidade =
    componente(p.addressComponents, "administrative_area_level_2")?.longText ??
    componente(p.addressComponents, "locality")?.longText ??
    ctx.cidade;
  return {
    place_id: p.id,
    nome: p.displayName?.text ?? "(sem nome)",
    endereco: p.formattedAddress ?? null,
    cidade,
    uf,
    regiao: ctx.regiao,
    nicho: ctx.nicho,
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    telefone_e164: tel.e164,
    telefone_original: tel.original,
    telefone_tipo: tel.tipo,
    site_url: p.websiteUri ?? null,
    site_situacao: site,
    nota,
    avaliacoes,
    maps_url: p.googleMapsUri ?? null,
    horario_funcionamento: p.regularOpeningHours ?? null,
    business_status: p.businessStatus ?? null,
    tipo_principal: p.primaryType ?? null,
    avaliacoes_texto: p.reviews ?? null,
    pontuacao: pontuar({ site, celular: tel.tipo === "celular", avaliacoes, nota }, pesos),
  };
}
