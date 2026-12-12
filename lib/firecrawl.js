// Passo extra da cascata: lê a página inicial do site da loja com o Firecrawl e procura o CNPJ.
// Só roda quando a Receita NÃO confirmou o CNPJ que a DeepSeek achou e a DeepSeek trouxe o site da loja.
// Se não houver chave (FIRECRAWL_API_KEY), der erro ou demorar, o passo é pulado e a cascata segue para o Claude.
// Docs: https://docs.firecrawl.dev/api-reference/endpoint/scrape
import { cnpjValido } from "./receita.js";

const URL_FIRECRAWL = "https://api.firecrawl.dev/v2/scrape";
const ESPERA_MS = 9000; // tempo máximo do nosso lado
const MAX_CONFERENCIAS = 2; // no máximo 2 CNPJs do site vão para a Receita (as fontes grátis aceitam poucas consultas)

// Aceita só endereço http ou https com domínio (ex.: https://www.loja.com.br).
export function siteValido(valor) {
  try {
    const u = new URL(String(valor ?? "").trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".") || /^[\d.]+$/.test(u.hostname)) return null;
    return u.origin + "/";
  } catch {
    return null;
  }
}

// Acha CNPJs no texto: com pontuação (61.585.865/0240-93) ou só os 14 números.
// A palavra "CNPJ" pode não aparecer. Só ficam os que passam na conta dos dígitos verificadores.
export function cnpjsNoTexto(texto) {
  const achados = String(texto ?? "").match(/(?<!\d)\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}(?!\d)/g) ?? [];
  const numeros = achados.map((a) => a.replace(/\D/g, "")).filter(cnpjValido);
  return [...new Set(numeros)];
}

// Lê a página e devolve o texto em markdown. Devolve null se não houver chave, der erro ou demorar.
export async function lerSite(url, { buscar = fetch, chave = process.env.FIRECRAWL_API_KEY, esperaMs = ESPERA_MS } = {}) {
  if (!chave) return null;
  try {
    const resp = await buscar(URL_FIRECRAWL, {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: false, // o CNPJ costuma ficar no rodapé
        waitFor: 1000,
        timeout: 8000,
        maxAge: 7 * 24 * 60 * 60 * 1000, // aceita uma leitura de até 7 dias (cache do Firecrawl)
      }),
      signal: AbortSignal.timeout(esperaMs),
    });
    if (!resp.ok) {
      console.error("Firecrawl respondeu", resp.status);
      return null;
    }
    const j = await resp.json();
    return typeof j?.data?.markdown === "string" ? j.data.markdown : null;
  } catch (e) {
    console.error("Firecrawl falhou:", e.message);
    return null;
  }
}

// Lê o site, acha os CNPJs e confere na Receita (função "conferir").
// Devolve { cnpj, site } do primeiro CNPJ que a Receita confirmar, ou null.
export async function cnpjPeloSite(site, conferir, { ler = lerSite, ...opcoes } = {}) {
  const url = siteValido(site);
  if (!url) return null;
  const texto = await ler(url, opcoes);
  if (!texto) return null;
  for (const cnpj of cnpjsNoTexto(texto).slice(0, MAX_CONFERENCIAS)) {
    if (await conferir(cnpj)) return { cnpj, site: url };
  }
  return null;
}
