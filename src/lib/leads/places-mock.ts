import type { PlaceApi } from "./places.ts";

/**
 * Respostas falsas do Google para testar sem chave (PLACES_MOCK=1).
 * Nunca é usado quando PLACES_MOCK não está definido.
 */
const fone = (n: number) => `+55 71 9${String(80000000 + n)}`;

export function respostaFalsa(texto: string, pagina: number): { places: PlaceApi[]; nextPageToken?: string } {
  const cidade = texto.split(" em ")[1]?.split(" - ")[0] ?? "Cidade";
  const uf = texto.split(" - ").pop() ?? "BA";
  const sites = [undefined, "https://instagram.com/empresa", "https://empresa{n}.com.br", "https://wa.me/55719", undefined];
  const places: PlaceApi[] = Array.from({ length: 20 }, (_, i) => {
    const n = pagina * 20 + i + 1;
    const celular = n % 3 !== 0;
    return {
      id: `mock-${cidade}-${n}`.toLowerCase().replace(/\s+/g, "-"),
      displayName: { text: `Clima ${n} Ar Condicionado` },
      formattedAddress: `Rua ${n}, ${cidade} - ${uf}`,
      addressComponents: [
        { longText: cidade, types: ["administrative_area_level_2", "political"] },
        { longText: uf, shortText: uf, types: ["administrative_area_level_1", "political"] },
      ],
      location: { latitude: -12.9 - n / 1000, longitude: -38.4 },
      // n=7 repete o telefone do n=5 (testa a deduplicação por telefone)
      internationalPhoneNumber: n === 7 ? fone(5) : celular ? fone(n) : `+55 71 3${String(3000000 + n)}`,
      rating: Number((3.8 + (n % 12) / 10).toFixed(1)),
      userRatingCount: (n * 7) % 60,
      websiteUri: sites[n % sites.length]?.replace("{n}", String(n)),
      googleMapsUri: `https://maps.google.com/?cid=${n}`,
      regularOpeningHours: {
        periods: [1, 2, 3, 4, 5].map((day) => ({ open: { day, hour: 8, minute: 0 }, close: { day, hour: 18, minute: 0 } })),
      },
      businessStatus: n % 10 === 0 ? "CLOSED_PERMANENTLY" : "OPERATIONAL",
      primaryType: "hvac_contractor",
    };
  });
  return { places, nextPageToken: pagina < 2 ? `token-${pagina + 1}` : undefined };
}
