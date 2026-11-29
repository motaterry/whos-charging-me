// Conversa com a IA, em cascata:
// 1. DeepSeek (deepseek-flash), com a busca na web da própria DeepSeek. Rápida e barata.
//    Docs: https://api-docs.deepseek.com/guides/web_tools/
// 2. Claude, pelo OpenRouter, com busca na web (":online"). Mais forte e mais cara.
// Quem decide quando passar para o Claude é quem chama (por exemplo, quando a Receita não confirma o CNPJ).

const URL_DEEPSEEK = "https://api.deepseek.com/chat/completions";
const URL_OPENROUTER = "https://openrouter.ai/api/v1/chat/completions";
// Tempo máximo de espera por IA, em milissegundos.
const ESPERA_MS = 55000;

// Links que a busca usou (campo annotations, nos dois serviços).
function citacoesDe(msg) {
  const urls = (msg.annotations ?? []).map((a) => a?.url_citation?.url ?? a?.url).filter(Boolean);
  return [...new Set(urls)];
}

async function chamar(url, chave, corpo, buscar, esperaMs) {
  const resp = await buscar(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json", "X-Title": "whos-charging-me" },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(esperaMs),
  });
  if (!resp.ok) throw new Error(`A IA não respondeu (código ${resp.status}).`);
  const dados = await resp.json();
  const msg = dados?.choices?.[0]?.message ?? {};
  return { texto: msg.content ?? "", citacoes: citacoesDe(msg) };
}

// Passo 1 da cascata: DeepSeek.
export async function perguntarDeepSeek(pedido, { buscar = fetch, esperaMs = ESPERA_MS } = {}) {
  const chave = process.env.DEEPSEEK_API_KEY;
  if (!chave) throw new Error("Falta a chave DEEPSEEK_API_KEY no servidor.");
  const r = await chamar(URL_DEEPSEEK, chave, {
    model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
    messages: [{ role: "user", content: pedido }],
    // Com o "pensar" desligado, a IA faz a busca normal na web (mais rápida).
    thinking: { type: "disabled" },
    tools: [{ type: "deepseek_web_search" }],
    stream: false,
  }, buscar, esperaMs);
  return { ...r, ia: "deepseek" };
}

// Passo 2 da cascata: Claude, pelo OpenRouter.
export async function perguntarClaude(pedido, { buscar = fetch, esperaMs = ESPERA_MS } = {}) {
  const chave = process.env.OPENROUTER_API_KEY;
  if (!chave) throw new Error("Falta a chave OPENROUTER_API_KEY no servidor.");
  const modelo = process.env.OPENROUTER_MODEL || "anthropic/claude-opus-5.5";
  const r = await chamar(URL_OPENROUTER, chave, {
    // ":online" liga a busca na web do OpenRouter.
    model: `${modelo}:online`,
    messages: [{ role: "user", content: pedido }],
  }, buscar, esperaMs);
  return { ...r, ia: "claude" };
}

// Acha o JSON dentro do texto da IA. Devolve null se não achar.
export function extrairJson(texto) {
  const inicio = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (inicio === -1 || fim === -1) return null;
  try {
    return JSON.parse(texto.slice(inicio, fim + 1));
  } catch {
    return null;
  }
}

// A IA às vezes escreve "Média" ou "média". O código usa "alta", "media" ou "baixa".
export function normalizarCerteza(valor) {
  const t = String(valor ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  return ["alta", "media", "baixa"].includes(t) ? t : "baixa";
}

// Pede um JSON à IA, em cascata. "bastou(json)" diz se a resposta da DeepSeek serve.
// Se não servir, ou se a DeepSeek falhar, tenta o Claude.
// Devolve { json, citacoes, ia, tentativas }.
export async function pedirJsonEmCascata(pedido, { bastou = () => true, deepseek = perguntarDeepSeek, claude = perguntarClaude } = {}) {
  const tentativas = [];
  let primeira = null;
  try {
    const r = await deepseek(pedido);
    const json = extrairJson(r.texto);
    if (!json) throw new Error("A IA respondeu num formato inesperado.");
    primeira = { json, citacoes: r.citacoes, ia: r.ia };
    if (await bastou(json)) return { ...primeira, tentativas: ["deepseek"] };
    tentativas.push("deepseek");
  } catch (e) {
    console.error("DeepSeek falhou:", e.message);
    tentativas.push("deepseek (falhou)");
  }
  try {
    const r = await claude(pedido);
    const json = extrairJson(r.texto);
    if (!json) throw new Error("A IA respondeu num formato inesperado.");
    return { json, citacoes: r.citacoes, ia: r.ia, tentativas: [...tentativas, "claude"] };
  } catch (e) {
    console.error("Claude falhou:", e.message);
    // Se o Claude falhar, fica com a resposta da DeepSeek, se existir.
    if (primeira) return { ...primeira, tentativas: [...tentativas, "claude (falhou)"] };
    throw e;
  }
}
