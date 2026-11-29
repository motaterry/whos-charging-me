// Servidor: monta o plano de contestação para o banco da pessoa.
// Endereço: POST /api/contestar
// Recebe: { nomeFatura, loja, banco, tipo: "golpe" | "problema", motivo, valor, data }
// Devolve: { passos: [texto], onde: texto, fontes: [links], texto_pronto: texto }

import { pedirJsonEmCascata } from "../lib/ia.js";

const TIPOS = {
  golpe: "A pessoa NÃO fez essa compra (possível golpe ou cartão clonado).",
  problema: "A pessoa fez a compra, mas teve um problema com ela.",
};

function instrucoes(d) {
  return `Você ajuda uma pessoa no Brasil a contestar uma compra no cartão de crédito.

Banco do cartão: ${d.banco}
Nome na fatura: "${d.nomeFatura}"
Loja provável: ${d.loja || "não identificada"}
Situação: ${TIPOS[d.tipo] ?? TIPOS.golpe}
Motivo: ${d.motivo || "não informado"}
Valor: ${d.valor || "não informado"}
Data da compra: ${d.data || "não informada"}

Procure na internet como contestar uma compra no cartão desse banco (onde fica no app, telefone ou chat oficial).
Use só fontes oficiais do banco ou fontes confiáveis. Não invente telefones nem menus.
Se não achar, diga isso e dê o caminho geral.

Responda SOMENTE com um JSON neste formato:
{
  "onde": "uma frase dizendo onde contestar nesse banco (app, chat ou telefone)",
  "passos": ["passo 1 em frase curta", "passo 2", "..."],
  "fontes": ["links usados"],
  "texto_pronto": "mensagem curta e educada, em primeira pessoa, para a pessoa mandar ao banco. Use [colchetes] para o que ela precisa completar."
}
Frases curtas e simples, sem jargão. No máximo 5 passos.`;
}


export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ erro: "Use POST." });
    return;
  }

  const d = req.body ?? {};
  if (!d.banco || !d.nomeFatura) {
    res.status(400).json({ erro: "Falta o banco ou o nome da fatura." });
    return;
  }

  try {
    // Cascata: DeepSeek primeiro. Se ela falhar ou não trouxer passos, pergunta ao Claude.
    const { json, citacoes } = await pedirJsonEmCascata(instrucoes(d), {
      bastou: (j) => Array.isArray(j.passos) && j.passos.length > 0,
    });
    res.status(200).json({
      onde: json.onde ?? "",
      passos: Array.isArray(json.passos) ? json.passos.slice(0, 5) : [],
      fontes: [...new Set([...(Array.isArray(json.fontes) ? json.fontes : []), ...citacoes])],
      texto_pronto: json.texto_pronto ?? "",
    });
  } catch (e) {
    console.error(e);
    res.status(502).json({ erro: e.message });
  }
}
