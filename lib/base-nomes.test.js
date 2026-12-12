import { test } from "node:test";
import assert from "node:assert/strict";
import { chaveDoNome, montarBase, buscarNaBase } from "./base-nomes.js";
import { cnpjValido } from "./receita.js";
import { respostaDaBase } from "../api/identificar.js";
import semente from "../data/nomes-conhecidos.json" with { type: "json" };

test("chaveDoNome ignora prefixo, acento, símbolo e o estado da cidade", () => {
  assert.equal(chaveDoNome("Mp *Bemcentralsup", "Uberlândia, MG"), "BEMCENTRALSUP|UBERLANDIA");
  assert.equal(chaveDoNome("MP*BEMCENTRALSUP", "uberlandia"), "BEMCENTRALSUP|UBERLANDIA");
});

test("buscarNaBase acha o nome da semente e não acha em outra cidade ou sem cidade", () => {
  assert.equal(buscarNaBase("MP*BEMCENTRALSUP", "Uberlândia")?.cnpj, "39825511000188");
  assert.equal(buscarNaBase("MP*BEMCENTRALSUP", "São Paulo"), null);
  assert.equal(buscarNaBase("MP*BEMCENTRALSUP", ""), null);
  assert.equal(buscarNaBase("MP*LOJAQUENAOEXISTE", "Uberlândia"), null);
});

test("montarBase descarta registro com CNPJ inválido ou categoria fora da lista", () => {
  const base = montarBase({ nomes: [
    { nome_fatura: "A", cidade: "X", loja: "A", cnpj: "123", categoria: "Mercado" },
    { nome_fatura: "B", cidade: "X", loja: "B", cnpj: "39825511000188", categoria: "Nada" },
    { nome_fatura: "C", cidade: "X", loja: "C", cnpj: "39825511000188", categoria: "Mercado" },
  ] });
  assert.equal(base.size, 1);
});

test("semente: só campos permitidos, CNPJ válido e nenhum dado da fatura além do nome", () => {
  const permitidos = new Set(["nome_fatura", "cidade", "uf", "loja", "cnpj", "categoria", "fonte", "validado_em"]);
  assert.ok(semente.nomes.length > 0);
  for (const n of semente.nomes) {
    for (const campo of Object.keys(n)) assert.ok(permitidos.has(campo), `campo não permitido: ${campo}`);
    assert.ok(cnpjValido(n.cnpj), n.nome_fatura);
  }
});

test("respostaDaBase não chama IA, confere na Receita e marca a fonte", async () => {
  let conferiu = null;
  const r = await respostaDaBase(semente.nomes[0], async (c) => { conferiu = c; return { cnpj: c, municipio: "UBERLANDIA" }; });
  assert.equal(conferiu, semente.nomes[0].cnpj);
  assert.equal(r.qualIa, "base");
  assert.deepEqual(r.tentativas, ["base Merchant Match"]);
  assert.equal(r.ia.certeza, "alta");
  assert.equal(r.receita.cnpj, semente.nomes[0].cnpj);
});
