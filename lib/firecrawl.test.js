import { test } from "node:test";
import assert from "node:assert/strict";
import { siteValido, cnpjsNoTexto, lerSite, cnpjPeloSite } from "./firecrawl.js";
import { acharLoja } from "../api/identificar.js";

// CNPJs com dígitos verificadores corretos (KaBuM e uma filial da Raia, públicos nos rodapés dos sites).
const KABUM = "05570714000159";
const RAIA_FILIAL = "61585865024093";

test("siteValido aceita http/https com domínio e devolve a página inicial", () => {
  assert.equal(siteValido("https://www.loja.com.br/produtos?x=1"), "https://www.loja.com.br/");
  assert.equal(siteValido("javascript:alert(1)"), null);
  assert.equal(siteValido("https://localhost/"), null);
  assert.equal(siteValido("http://10.0.0.1/"), null);
  assert.equal(siteValido(null), null);
});

test("cnpjsNoTexto acha com e sem pontuação, sem a palavra CNPJ, e descarta dígitos errados", () => {
  const texto = `Rodapé ... KABUM S.A | CNPJ: 05.570.714/0001-59 | outro 61.585.865/0240-93 | ${KABUM} | falso 12.345.678/0001-00 | 314159265358979323`;
  assert.deepEqual(cnpjsNoTexto(texto), [KABUM, RAIA_FILIAL]);
  assert.deepEqual(cnpjsNoTexto(""), []);
});

test("lerSite sem chave não chama o Firecrawl", async () => {
  let chamou = false;
  const r = await lerSite("https://a.com.br/", { chave: "", buscar: async () => { chamou = true; } });
  assert.equal(r, null);
  assert.equal(chamou, false);
});

test("lerSite manda o pedido certo e devolve o markdown", async () => {
  let corpo;
  const buscar = async (url, init) => {
    assert.equal(url, "https://api.firecrawl.dev/v2/scrape");
    corpo = JSON.parse(init.body);
    return { ok: true, json: async () => ({ success: true, data: { markdown: "CNPJ 05.570.714/0001-59" } }) };
  };
  const r = await lerSite("https://www.kabum.com.br/", { chave: "teste", buscar });
  assert.equal(r, "CNPJ 05.570.714/0001-59");
  assert.equal(corpo.onlyMainContent, false);
  assert.deepEqual(corpo.formats, ["markdown"]);
});

test("lerSite em erro ou resposta ruim devolve null (a cascata segue)", async () => {
  assert.equal(await lerSite("https://a.com.br/", { chave: "t", buscar: async () => { throw new Error("rede"); } }), null);
  assert.equal(await lerSite("https://a.com.br/", { chave: "t", buscar: async () => ({ ok: false, status: 402 }) }), null);
});

test("cnpjPeloSite devolve o primeiro CNPJ que a Receita confirma e confere no máximo 2", async () => {
  const conferidos = [];
  const conferir = async (c) => { conferidos.push(c); return c === RAIA_FILIAL ? { cnpj: c } : null; };
  const ler = async () => `${KABUM} ${RAIA_FILIAL} 11.222.333/0001-81`;
  assert.deepEqual(await cnpjPeloSite("https://raia.com.br/x", conferir, { ler }), { cnpj: RAIA_FILIAL, site: "https://raia.com.br/" });
  assert.deepEqual(conferidos, [KABUM, RAIA_FILIAL]);
  assert.equal(await cnpjPeloSite("nada", conferir, { ler }), null);
});

// Cascata falsa: chama "bastou" com a resposta da DeepSeek; se não bastar, devolve a do Claude.
function cascataFalsa(deepseek, claude) {
  return async (_pedido, { bastou }) => {
    const j = { ...deepseek };
    if (await bastou(j)) return { json: j, citacoes: [], ia: "deepseek", tentativas: ["deepseek"] };
    return { json: { ...claude }, citacoes: [], ia: "claude", tentativas: ["deepseek", "claude"] };
  };
}
const limpo = { original: "LOJA X", nome: "LOJA X", intermediario: null };

test("acharLoja: Receita não confirma, site tem CNPJ confirmado -> não chama o Claude", async () => {
  const pedir = cascataFalsa({ loja: "Loja X", cnpj: "11111111111111", certeza: "media", site: "https://lojax.com.br" }, { loja: "Claude" });
  const conferirNaReceita = async (c) => (c === KABUM ? { cnpj: c, municipio: "Limeira" } : null);
  const r = await acharLoja(limpo, "", null, { pedir, conferirNaReceita, lerSite: async () => `CNPJ ${KABUM}` });
  assert.equal(r.qualIa, "deepseek");
  assert.equal(r.ia.cnpj, KABUM);
  assert.equal(r.receita.cnpj, KABUM);
  assert.deepEqual(r.tentativas, ["deepseek", "site da loja (Firecrawl)"]);
  assert.equal(r.cnpjDoSite.site, "https://lojax.com.br/");
  assert.equal(r.ia.fontes[0], "https://lojax.com.br/");
});

test("acharLoja: site sem CNPJ -> segue para o Claude como antes", async () => {
  const pedir = cascataFalsa({ loja: "Loja X", cnpj: null, certeza: "media", site: "https://lojax.com.br" }, { loja: "Claude", certeza: "alta" });
  const r = await acharLoja(limpo, "", null, { pedir, conferirNaReceita: async () => null, lerSite: async () => "sem número" });
  assert.equal(r.qualIa, "claude");
  assert.equal(r.cnpjDoSite, null);
});

test("acharLoja: certeza baixa não usa o site", async () => {
  let leu = false;
  const pedir = cascataFalsa({ loja: "Loja X", certeza: "baixa", site: "https://lojax.com.br" }, { loja: "Claude" });
  const r = await acharLoja(limpo, "", null, { pedir, conferirNaReceita: async () => null, lerSite: async () => { leu = true; return KABUM; } });
  assert.equal(leu, false);
  assert.equal(r.qualIa, "claude");
});
