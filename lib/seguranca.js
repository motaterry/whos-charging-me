// Proteções comuns às rotas da API (api/identificar.js e api/contestar.js).
//
// 1. Chave de acesso (opcional): se a variável de ambiente API_KEY existir, o banco
//    precisa mandar o cabeçalho "x-api-key". Pedidos do próprio site (demo) continuam
//    liberados pela origem, definida em SITE_ORIGEM ou no endereço do próprio deploy.
// 2. Limite de uso por IP: no máximo LIMITE_POR_MINUTO pedidos por minuto.
//    Fica na memória da função: é um freio simples, não substitui um limite global.
// 3. Validação da entrada: tamanho máximo, sem caracteres de controle.
// 4. Texto do cliente entra no prompt como dado, entre marcadores, nunca como instrução.

import { timingSafeEqual } from "node:crypto";

export const LIMITES = {
  nome: 120,
  cidade: 80,
  campoLocal: 120,
  texto: 300,
};

// Tira caracteres de controle e espaços repetidos, e corta no tamanho máximo.
export function textoLimpo(valor, max) {
  if (valor === undefined || valor === null) return "";
  return String(valor)
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

// Prepara um texto do cliente para entrar no prompt como dado.
// Tira aspas, crases e chaves, que poderiam fechar o bloco de dados e abrir uma instrução.
export function dadoParaPrompt(valor, max = LIMITES.texto) {
  return textoLimpo(valor, max).replace(/[`"{}<>\\]/g, "'");
}

// Confere o corpo de POST /api/identificar. Devolve { ok, erro } ou { ok, dados }.
export function validarIdentificar(corpo) {
  const b = corpo && typeof corpo === "object" ? corpo : {};
  if (typeof b.nome !== "string") return { ok: false, erro: "Escreva o nome que aparece na fatura." };
  if (b.nome.length > LIMITES.nome) return { ok: false, erro: `O nome da fatura pode ter até ${LIMITES.nome} caracteres.` };
  const nome = textoLimpo(b.nome, LIMITES.nome);
  if (nome.length < 2) return { ok: false, erro: "Escreva o nome que aparece na fatura." };
  if (b.cidade !== undefined && b.cidade !== null && typeof b.cidade !== "string") {
    return { ok: false, erro: "A cidade precisa ser um texto." };
  }

  let local = null;
  if (b.local && typeof b.local === "object" && !Array.isArray(b.local)) {
    local = {};
    for (const campo of ["endereco", "bairro", "cidade", "uf"]) {
      const v = textoLimpo(b.local[campo], LIMITES.campoLocal);
      if (v) local[campo] = v;
    }
    const lat = Number(b.local.lat);
    const lon = Number(b.local.lon);
    if (b.local.lat !== undefined || b.local.lon !== undefined) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        return { ok: false, erro: "Latitude ou longitude inválida." };
      }
      local.lat = lat;
      local.lon = lon;
    }
    if (Object.keys(local).length === 0) local = null;
  }

  const cidade = textoLimpo(b.cidade, LIMITES.cidade) || local?.cidade || "";
  return { ok: true, dados: { nome, cidade, local } };
}

// Compara duas chaves sem vazar o tempo da comparação.
function chavesIguais(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function cabecalho(req, nome) {
  const v = req.headers?.[nome];
  return Array.isArray(v) ? v[0] : v;
}

// Origens do próprio site (a demo). Pode ser ajustada por SITE_ORIGEM (lista separada por vírgula).
function origensDoSite(env) {
  const lista = String(env.SITE_ORIGEM || "https://whos-charging-me.vercel.app")
    .split(",").map((o) => o.trim()).filter(Boolean);
  if (env.VERCEL_URL) lista.push(`https://${env.VERCEL_URL}`);
  return lista;
}

// Decide se o pedido pode passar pela chave de acesso.
export function acessoLiberado(req, env = process.env) {
  if (!env.API_KEY) return true; // sem chave configurada: protótipo aberto, como hoje
  const chave = cabecalho(req, "x-api-key");
  if (chave && chavesIguais(chave, env.API_KEY)) return true;
  const origem = cabecalho(req, "origin");
  return Boolean(origem) && origensDoSite(env).includes(origem);
}

// IP de quem chamou (na Vercel vem no cabeçalho x-forwarded-for).
export function ipDe(req) {
  const fwd = cabecalho(req, "x-forwarded-for");
  if (fwd) return String(fwd).split(",")[0].trim();
  return cabecalho(req, "x-real-ip") || req.socket?.remoteAddress || "desconhecido";
}

// Limite simples por IP, numa janela de 1 minuto.
export function criarLimitador({ porMinuto = 20, agora = () => Date.now() } = {}) {
  const contas = new Map();
  return function permitir(ip) {
    const t = agora();
    const conta = contas.get(ip);
    if (!conta || t - conta.inicio >= 60000) {
      contas.set(ip, { inicio: t, total: 1 });
      if (contas.size > 5000) {
        for (const [chave, c] of contas) if (t - c.inicio >= 60000) contas.delete(chave);
      }
      return { permitido: true, esperarSegundos: 0 };
    }
    conta.total += 1;
    if (conta.total > porMinuto) {
      return { permitido: false, esperarSegundos: Math.ceil((conta.inicio + 60000 - t) / 1000) };
    }
    return { permitido: true, esperarSegundos: 0 };
  };
}

const limitador = criarLimitador({ porMinuto: Number(process.env.LIMITE_POR_MINUTO) || 20 });

// Roda as proteções comuns. Devolve true se o pedido pode seguir.
// Se não puder, já responde ao cliente.
export function protegerRota(req, res, { permitir = limitador } = {}) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ erro: "Use POST." });
    return false;
  }
  if (!acessoLiberado(req)) {
    res.status(401).json({ erro: "Chave de acesso inválida ou ausente (cabeçalho x-api-key)." });
    return false;
  }
  const { permitido, esperarSegundos } = permitir(ipDe(req));
  if (!permitido) {
    res.setHeader("Retry-After", String(esperarSegundos));
    res.status(429).json({ erro: `Muitos pedidos. Tente de novo em ${esperarSegundos} segundos.` });
    return false;
  }
  return true;
}

// Confere a resposta da IA antes de usar: só aceita o formato esperado.
export function cnpjValidoOuNull(valor) {
  const n = String(valor ?? "").replace(/\D/g, "");
  return n.length === 14 ? n : null;
}

export function linksSeguros(lista, max = 10) {
  if (!Array.isArray(lista)) return [];
  return lista
    .map((l) => String(l).trim())
    .filter((l) => {
      try {
        const u = new URL(l);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    })
    .slice(0, max);
}
