export type SituacaoSite = "proprio" | "rede_social" | "sem_site";

// Domínios que não contam como site próprio (rede social, link na bio, WhatsApp...)
const SOCIAIS = [
  "instagram.com", "facebook.com", "fb.com", "fb.me", "m.facebook.com",
  "wa.me", "whatsapp.com", "api.whatsapp.com", "wa.link",
  "linktr.ee", "linkbio.co", "linkbio.me", "bio.link", "linkin.bio", "beacons.ai", "lnk.bio", "taplink.cc",
  "tiktok.com", "youtube.com", "youtu.be", "twitter.com", "x.com", "linkedin.com", "kwai.com",
  "business.site", "negocio.site", "g.page", "goo.gl", "maps.app.goo.gl", "google.com",
  "olx.com.br", "getninjas.com.br", "mercadolivre.com.br",
];

export function situacaoSite(url?: string | null): SituacaoSite {
  if (!url || !url.trim()) return "sem_site";
  let host: string;
  try {
    host = new URL(url.includes("://") ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "sem_site";
  }
  const social = SOCIAIS.some((s) => host === s || host.endsWith("." + s)) || host.includes("linkbio");
  return social ? "rede_social" : "proprio";
}
