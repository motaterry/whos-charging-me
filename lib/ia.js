// Conversa com a IA: DeepSeek, com a busca na web da própria DeepSeek.
// Docs: https://api-docs.deepseek.com/guides/web_tools/
// A busca roda no servidor da DeepSeek e não é cobrada à parte. Só os tokens são cobrados.

const URL_DEEPSEEK = "https://api.deepseek.com/chat/completions";
// Tempo máximo de espera pela IA, em milissegundos.
const ESPERA_MS = 55000;

// Manda o pedido para a IA e devolve { texto, citacoes }.
// "citacoes" são os links que a busca usou (campo annotations da resposta).
// "buscar" é o fetch; dá para trocar nos testes.
export async function perguntarIA(pedido, { buscar = fetch, esperaMs = ESPERA_MS } = {}) {
  const chave = process.env.DEEPSEEK_API_KEY;
  if (!chave) throw new Error("Falta a chave DEEPSEEK_API_KEY no servidor.");
  const modelo = process.env.DEEPSEEK_MODEL || "deepseek-flash";

  const resp = await buscar(URL_DEEPSEEK, {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: modelo,
      messages: [{ role: "user", content: pedido }],
      // Com o "pensar" desligado, a IA faz a busca normal na web (mais rápida).
      thinking: { type: "disabled" },
      tools: [{ type: "deepseek_web_search" }],
      stream: false,
    }),
    signal: AbortSignal.timeout(esperaMs),
  });

  if (!resp.ok) throw new Error(`A IA não respondeu (código ${resp.status}).`);
  const dados = await resp.json();
  const msg = dados?.choices?.[0]?.message ?? {};
  const citacoes = (msg.annotations ?? [])
    .map((a) => a?.url_citation?.url ?? a?.url)
    .filter(Boolean);
  return { texto: msg.content ?? "", citacoes: [...new Set(citacoes)] };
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
