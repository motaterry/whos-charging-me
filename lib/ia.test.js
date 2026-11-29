import { test } from "node:test";
import assert from "node:assert/strict";
import { perguntarDeepSeek, perguntarClaude, extrairJson, normalizarCerteza, pedirJsonEmCascata } from "./ia.js";

function falso(status, corpo, guardar) {
  return async (url, opcoes) => {
    guardar?.(url, opcoes);
    return { ok: status === 200, status, json: async () => corpo };
  };
}

test("DeepSeek: manda o pedido com a busca na web ligada", async () => {
  process.env.DEEPSEEK_API_KEY = "chave-teste";
  let enviado;
  const corpo = { choices: [{ message: { content: '{"loja":"Doce Mania"}', annotations: [
    { type: "url_citation", url_citation: { url: "https://exemplo.com/a" } },
    { type: "url_citation", url_citation: { url: "https://exemplo.com/a" } },
  ] } }] };
  const r = await perguntarDeepSeek("oi", { buscar: falso(200, corpo, (url, o) => { enviado = { url, ...JSON.parse(o.body), auth: o.headers.Authorization }; }) });
  assert.equal(enviado.url, "https://api.deepseek.com/chat/completions");
  assert.equal(enviado.model, "deepseek-flash");
  assert.deepEqual(enviado.tools, [{ type: "deepseek_web_search" }]);
  assert.equal(enviado.auth, "Bearer chave-teste");
  assert.equal(r.ia, "deepseek");
  assert.deepEqual(r.citacoes, ["https://exemplo.com/a"]);
});

test("Claude: usa o OpenRouter com busca na web", async () => {
  process.env.OPENROUTER_API_KEY = "chave-or";
  let enviado;
  const r = await perguntarClaude("oi", { buscar: falso(200, { choices: [{ message: { content: "{}" } }] }, (url, o) => { enviado = { url, ...JSON.parse(o.body) }; }) });
  assert.equal(enviado.url, "https://openrouter.ai/api/v1/chat/completions");
  assert.match(enviado.model, /:online$/);
  assert.equal(r.ia, "claude");
});

test("avisa quando falta a chave da DeepSeek", async () => {
  delete process.env.DEEPSEEK_API_KEY;
  await assert.rejects(() => perguntarDeepSeek("oi", { buscar: falso(200, {}) }), /DEEPSEEK_API_KEY/);
});

test("acha o JSON no meio do texto", () => {
  assert.deepEqual(extrairJson('Aqui está: {"a": 1} pronto'), { a: 1 });
  assert.equal(extrairJson("sem json"), null);
});

test("normaliza a certeza com ou sem acento", () => {
  assert.equal(normalizarCerteza("Média"), "media");
  assert.equal(normalizarCerteza("ALTA"), "alta");
  assert.equal(normalizarCerteza("talvez"), "baixa");
});

const resposta = (ia, json) => async () => ({ texto: JSON.stringify(json), citacoes: [], ia });

test("cascata: fica na DeepSeek quando a resposta serve", async () => {
  let chamouClaude = false;
  const r = await pedirJsonEmCascata("x", {
    bastou: (j) => j.ok,
    deepseek: resposta("deepseek", { ok: true }),
    claude: async () => { chamouClaude = true; return { texto: "{}", citacoes: [], ia: "claude" }; },
  });
  assert.equal(r.ia, "deepseek");
  assert.equal(chamouClaude, false);
});

test("cascata: passa para o Claude quando a DeepSeek não basta", async () => {
  const r = await pedirJsonEmCascata("x", { bastou: () => false, deepseek: resposta("deepseek", { a: 1 }), claude: resposta("claude", { b: 2 }) });
  assert.equal(r.ia, "claude");
  assert.deepEqual(r.json, { b: 2 });
  assert.deepEqual(r.tentativas, ["deepseek", "claude"]);
});

test("cascata: passa para o Claude quando a DeepSeek falha", async () => {
  const r = await pedirJsonEmCascata("x", { deepseek: async () => { throw new Error("fora do ar"); }, claude: resposta("claude", { b: 2 }) });
  assert.equal(r.ia, "claude");
});

test("cascata: se o Claude falha, fica com a DeepSeek", async () => {
  const r = await pedirJsonEmCascata("x", { bastou: () => false, deepseek: resposta("deepseek", { a: 1 }), claude: async () => { throw new Error("erro"); } });
  assert.equal(r.ia, "deepseek");
  assert.deepEqual(r.tentativas, ["deepseek", "claude (falhou)"]);
});
