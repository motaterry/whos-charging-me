import { test } from "node:test";
import assert from "node:assert/strict";
import { perguntarIA, extrairJson } from "./ia.js";

function falso(status, corpo, guardar) {
  return async (url, opcoes) => {
    guardar?.(url, opcoes);
    return { ok: status === 200, status, json: async () => corpo };
  };
}

test("manda o pedido para a DeepSeek com a busca na web ligada", async () => {
  process.env.DEEPSEEK_API_KEY = "chave-teste";
  let enviado;
  const corpo = { choices: [{ message: { content: '{"loja":"Doce Mania"}', annotations: [
    { type: "url_citation", url_citation: { url: "https://exemplo.com/a", title: "A" } },
    { type: "url_citation", url_citation: { url: "https://exemplo.com/a", title: "A de novo" } },
  ] } }] };
  const r = await perguntarIA("oi", { buscar: falso(200, corpo, (url, o) => { enviado = { url, ...JSON.parse(o.body), auth: o.headers.Authorization }; }) });
  assert.equal(enviado.url, "https://api.deepseek.com/chat/completions");
  assert.equal(enviado.model, "deepseek-flash");
  assert.deepEqual(enviado.tools, [{ type: "deepseek_web_search" }]);
  assert.equal(enviado.auth, "Bearer chave-teste");
  assert.equal(r.texto, '{"loja":"Doce Mania"}');
  assert.deepEqual(r.citacoes, ["https://exemplo.com/a"]);
});

test("avisa quando falta a chave", async () => {
  delete process.env.DEEPSEEK_API_KEY;
  await assert.rejects(() => perguntarIA("oi", { buscar: falso(200, {}) }), /DEEPSEEK_API_KEY/);
});

test("avisa quando a IA responde com erro", async () => {
  process.env.DEEPSEEK_API_KEY = "chave-teste";
  await assert.rejects(() => perguntarIA("oi", { buscar: falso(429, {}) }), /código 429/);
});

test("acha o JSON no meio do texto", () => {
  assert.deepEqual(extrairJson('Aqui está: {"a": 1} pronto'), { a: 1 });
  assert.equal(extrairJson("sem json"), null);
});
