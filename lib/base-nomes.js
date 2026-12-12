// Base de nomes já resolvidos (semente). Antes da cascata de IA, a API procura o nome da fatura aqui.
// Se achar, responde na hora, com o CNPJ conferido de novo na Receita, sem chamar nenhuma IA.
// A semente fica no repositório (data/nomes-conhecidos.json). Próximo passo: um banco de dados (Postgres)
// que cresce com cada nome confirmado.
// Regra de privacidade: só empresas comuns. Sem MEI, sem empresário individual, sem nome de pessoa,
// sem valor, data ou outro dado da fatura.
import dadosDaSemente from "../data/nomes-conhecidos.json" with { type: "json" };
import { limparNome } from "./limpar-nome.js";
import { CATEGORIAS } from "./categorias.js";
import { cnpjValido } from "./receita.js";

// Texto sem acento, sem símbolo e em maiúsculas: "Mp *Bem Central" e "MP*BEMCENTRAL" viram "BEMCENTRAL".
function normalizar(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// Chave = nome limpo (sem o prefixo da maquininha) + cidade (sem o estado: "Uberlândia, MG" vira "UBERLANDIA").
export function chaveDoNome(nomeFatura, cidade) {
  const nome = normalizar(limparNome(nomeFatura).nome);
  const cid = normalizar(String(cidade ?? "").split(/[,/-]/)[0]);
  return `${nome}|${cid}`;
}

// Monta o índice e descarta o que não estiver no formato certo.
export function montarBase(dados) {
  const base = new Map();
  for (const n of dados?.nomes ?? []) {
    if (!n?.nome_fatura || !n?.loja || !cnpjValido(String(n.cnpj ?? "")) || !CATEGORIAS.includes(n.categoria)) continue;
    base.set(chaveDoNome(n.nome_fatura, n.cidade), n);
  }
  return base;
}

let basePadrao = null;
function carregar() {
  if (!basePadrao) {
    try {
      basePadrao = montarBase(dadosDaSemente);
    } catch (e) {
      console.error("Base de nomes não carregou:", e.message);
      basePadrao = new Map();
    }
  }
  return basePadrao;
}

// Procura o nome na base. Sem cidade, não procura (o mesmo nome pode ser de lojas diferentes em cada cidade).
export function buscarNaBase(nomeFatura, cidade, base = carregar()) {
  if (!cidade) return null;
  return base.get(chaveDoNome(nomeFatura, cidade)) ?? null;
}
