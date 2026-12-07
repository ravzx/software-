import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizarTelefone, formatarTelefone } from "../src/lib/leads/telefone.ts";
import { situacaoSite } from "../src/lib/leads/site.ts";
import { pontuar, PESOS_PADRAO } from "../src/lib/leads/pontuacao.ts";
import { tratarPlace, textoBusca, fieldMask } from "../src/lib/leads/places.ts";

test("telefone celular e fixo", () => {
  assert.deepEqual(normalizarTelefone("+55 71 99876-5432", "(71) 99876-5432"), { e164: "+5571998765432", tipo: "celular", original: "+55 71 99876-5432" });
  assert.equal(normalizarTelefone("+55 71 3333-4444").tipo, "fixo");
  assert.equal(normalizarTelefone("+55 71 3333-4444").e164, "+557133334444");
  assert.equal(normalizarTelefone(null, "(11) 98765-4321").e164, "+5511987654321");
  assert.equal(normalizarTelefone(null, "(011) 98765-4321").e164, "+5511987654321");
  assert.equal(normalizarTelefone(null, "0800 123 4567").e164, null);
  assert.equal(normalizarTelefone(null, null).e164, null);
  // 9 dígitos mas não começa com 9 → fixo
  assert.equal(normalizarTelefone("+55 71 8123-45678").tipo, "fixo");
  assert.equal(formatarTelefone("+5571998765432"), "(71) 99876-5432");
});

test("situação do site", () => {
  assert.equal(situacaoSite(null), "sem_site");
  assert.equal(situacaoSite(""), "sem_site");
  assert.equal(situacaoSite("https://www.instagram.com/arfrio"), "rede_social");
  assert.equal(situacaoSite("https://wa.me/5571999999999"), "rede_social");
  assert.equal(situacaoSite("http://linktr.ee/x"), "rede_social");
  assert.equal(situacaoSite("https://m.facebook.com/x"), "rede_social");
  assert.equal(situacaoSite("https://arfrio.com.br/"), "proprio");
  assert.equal(situacaoSite("arfrio.com.br"), "proprio");
});

test("pontuação", () => {
  // sem site + celular + 20 avaliações + nota 4.8 = 35+25+20+10 = 90
  assert.equal(pontuar({ site: "sem_site", celular: true, avaliacoes: 25, nota: 4.8 }), 90);
  // site próprio, fixo, 3 avaliações → -20 → 0
  assert.equal(pontuar({ site: "proprio", celular: false, avaliacoes: 3, nota: 5 }), 10 - 20 < 0 ? 0 : 0);
  assert.equal(pontuar({ site: "rede_social", celular: true, avaliacoes: 10, nota: 4.3 }), 60);
  assert.equal(pontuar({ site: "sem_site", celular: false, avaliacoes: 0, nota: null }, { ...PESOS_PADRAO, peso_sem_site: 50 }), 30);
});

test("tratar resultado do Google", () => {
  assert.equal(textoBusca(" instalação de ar condicionado ", "Salvador", "ba"), "instalação de ar condicionado em Salvador - BA");
  assert.ok(fieldMask(true).endsWith("places.reviews"));
  assert.ok(!fieldMask(false).includes("reviews"));
  const l = tratarPlace(
    {
      id: "abc",
      displayName: { text: "Ar Frio" },
      addressComponents: [
        { longText: "Lauro de Freitas", types: ["administrative_area_level_2", "political"] },
        { longText: "Bahia", shortText: "BA", types: ["administrative_area_level_1", "political"] },
      ],
      internationalPhoneNumber: "+55 71 99876-5432",
      rating: 4.9,
      userRatingCount: 40,
      websiteUri: "https://instagram.com/arfrio",
      businessStatus: "OPERATIONAL",
    },
    { nicho: "ar", regiao: "Bahia", cidade: "Salvador", uf: "BA" },
    PESOS_PADRAO,
  );
  assert.equal(l.cidade, "Lauro de Freitas");
  assert.equal(l.uf, "BA");
  assert.equal(l.telefone_tipo, "celular");
  assert.equal(l.site_situacao, "rede_social");
  assert.equal(l.pontuacao, 80);
});

import { lerCidades } from "../src/lib/cidades.ts";
test("cidades salvas", () => {
  assert.deepEqual(lerCidades("Salvador - BA | Bahia\n\nCampinas/sp"), [
    { cidade: "Salvador", uf: "BA", regiao: "Bahia" },
    { cidade: "Campinas", uf: "SP" },
  ]);
  assert.throws(() => lerCidades("Salvador"));
});
