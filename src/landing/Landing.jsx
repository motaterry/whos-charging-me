// Página inicial do site (endereço "/"). Público: gerentes de produto e de atendimento de bancos.
// Mostra o problema, a solução, como funciona e leva para a demo (/#/demo).
// Números: só os que têm fonte (ver hackbrasil/numeros-contestacao.md e mercado-numeros.md).
import DemoCelular from "./DemoCelular.jsx";
import { useEffect, useRef, useState } from "react";
import logo from "./logo.svg";
import logoClaro from "./logo-claro.svg";
import { AnelCerteza } from "../prototipos/ui/kit.jsx";
import { CASOS, C6Caixa } from "../prototipos/Cenario1.jsx";
import { BANCO_FICTICIO, coresCss } from "../prototipos/marca.js";
import {
  ArrowRight, ArrowSquareOut, DeviceMobile, PhoneCall, CreditCard, Question, Cards,
  ChatCircleText, Storefront, CodeBlock, PaperPlaneTilt, MagnifyingGlass, SealCheck,
  CheckCircle, Timer, Coins, UserMinus, ShieldCheck, Globe, FileX, List, X,
} from "@phosphor-icons/react";
import "./landing.css";

const FONTE_FEBRABAN = "https://cmsarquivos.autorregulacaobancaria.com.br/Arquivos/documentos/PDF/Febraban%20-%20RAO%202025-2026_Vers%C3%A3oEnvio19_03.pdf";
const FONTE_BCB = "https://dadosabertos.bcb.gov.br/dataset/25149-cartoes-de-credito-ativos";
const FONTE_MASTERCARD = "https://www.mastercard.com/news/latin-america/pt-br/noticias/comunicados-de-imprensa/pr-pt/2021/setembro/consumidores-esperam-maior-transparencia-nas-transacoes-bancarias-digitais-e-mais-detalhes-sobre-suas-compras-revela-pesquisa-da-mastercard/";
const REPO = "https://github.com/motaterry/whos-charging-me";

const PERGUNTAS = [
  {
    p: "A IA pode errar?",
    r: "Pode. Por isso a IA só sugere. A Receita Federal confere o CNPJ, e a gente compara a cidade da loja com o local da compra. Toda resposta vem com o grau de certeza e as fontes. Quando a certeza é baixa, a tela diz isso ao cliente.",
  },
  {
    p: "O que o banco precisa mandar?",
    r: "Só o nome que aparece na fatura (por exemplo MP*PADARIABOMDIA) e o local da compra, quando o banco tiver. Nenhum dado pessoal do cliente.",
  },
  {
    p: "A Merchant Match aparece para o cliente?",
    r: "Não. A API roda por trás. O banco mostra a resposta dentro do próprio app, com a marca e o visual dele.",
  },
  {
    p: "Quanto tempo leva uma consulta?",
    r: "Nos nossos testes, cerca de 8 segundos em média. Os casos fáceis saem em cerca de 4 segundos. A consulta só roda quando o cliente toca em \"Quem cobrou?\".",
  },
  {
    p: "Quanto custa?",
    r: "Hoje, cada consulta custa para nós cerca de US$ 0,05. Uma IA rápida e barata responde primeiro, e uma IA mais forte só entra quando a Receita não confirma. O preço por consulta para o banco ainda vamos definir com cada parceiro.",
  },
  {
    p: "Quais IAs vocês usam? Os dados saem do Brasil?",
    r: "Primeiro a DeepSeek busca a loja na web. Se a Receita não confirma ou a certeza é baixa, o Claude tenta de novo. As duas recebem só o nome da fatura, a maquininha e a cidade. A DeepSeek é uma empresa chinesa e guarda os dados na China. Isso é transferência internacional, que o banco avalia pela LGPD. Se o banco não aceitar, usamos só o Claude ou outro fornecedor aprovado.",
  },
  {
    p: "Quais maquininhas a API entende?",
    r: "Ela reconhece os prefixos mais comuns na fatura, como MP* (Mercado Pago), PAG* (PagBank), SUMUP*, TON*, IFD* (iFood), PAYPAL* e JIM.COM* (InfinitePay), e tira o prefixo antes de buscar.",
  },
];

// Faz as seções aparecerem quando entram na tela (sobem e ganham opacidade, em sequência).
// Os números marcados com data-contar contam de 0 até o valor final.
// Quem pede menos movimento no sistema vê tudo pronto, sem animação.
const MENOS_MOVIMENTO = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function contar(el) {
  const final = el.dataset.final || el.textContent;
  el.dataset.final = final;
  el.setAttribute("aria-label", final);
  const m = final.match(/\d+(?:,\d+)?/);
  if (!m || MENOS_MOVIMENTO()) return;
  const alvo = parseFloat(m[0].replace(",", "."));
  const casas = (m[0].split(",")[1] || "").length;
  const antes = final.slice(0, m.index), depois = final.slice(m.index + m[0].length);
  const dur = 1400, t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = antes + (alvo * e).toFixed(casas).replace(".", ",") + depois;
    if (k < 1) requestAnimationFrame(passo); else el.textContent = final;
  };
  el.textContent = antes + (0).toFixed(casas).replace(".", ",") + depois;
  requestAnimationFrame(passo);
}

function useAparecer() {
  useEffect(() => {
    const itens = document.querySelectorAll(".lp [data-aparecer]");
    // Itens irmãos entram em sequência, um pouco depois do anterior
    itens.forEach((el) => {
      const irmaos = [...(el.parentElement?.children || [])].filter((x) => x.hasAttribute("data-aparecer"));
      el.style.setProperty("--lp-atraso", `${Math.min(irmaos.indexOf(el), 5) * 90}ms`);
    });
    const mostrar = (el) => {
      el.classList.add("visivel");
      el.querySelectorAll("[data-contar]").forEach(contar);
    };
    if (!("IntersectionObserver" in window)) { itens.forEach(mostrar); return; }
    const obs = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => {
        if (e.isIntersecting) { mostrar(e.target); obs.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -12% 0px" }
    );
    itens.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
}

/* Botão amarelo de vidro líquido: mesma estrutura do código de referência (invólucro, botão, texto e sombra separada) */
function BotaoVidro({ href, pequeno, children }) {
  return (
    <span className={`lp-vb${pequeno ? " lp-vb--p" : ""}`}>
      <span className="lp-vb__mancha" aria-hidden="true" />
      <a className="lp-vb__b" href={href}><span className="lp-vb__t">{children}</span></a>
      <span className="lp-vb__s" aria-hidden="true" />
    </span>
  );
}

function Seta() {
  return <ArrowRight size={18} weight="regular" aria-hidden="true" />;
}

// Ícone Phosphor (peso regular) dentro de um círculo de vidro
function Icone({ icone: I, claro }) {
  return <span className={`lp-icone${claro ? " lp-icone--claro" : ""}`} aria-hidden="true"><I size={24} weight="regular" /></span>;
}

// Ilustração do ganho 01 (Terry 30/11): o botão "Quem cobrou?" e, embaixo, o cartão de resultado.
// O cartão usa as mesmas peças do protótipo (selo 3D, textos, caixas), dentro de uma base em falso 3D.
const CASO_RES = CASOS.padaria;
function CartaoResultado() {
  return (
    <div className="lp-res" role="img" aria-label="Ilustração: o cliente toca em Quem cobrou? e vê o resultado. A loja é a Padaria Bom Dia, padaria e confeitaria, com certeza alta. O nome bate com uma empresa ativa na Receita, perto de onde o cartão foi usado. Dados de exemplo.">
      <div className="lp-res__botao" aria-hidden="true">
        <span className="lp-res__bola"><MagnifyingGlass size={28} weight="regular" /></span>
        <span>Quem cobrou?</span>
      </div>
      <div className="lp-res__liga" aria-hidden="true"><span /></div>
      <div className="lp-res__cartao" aria-hidden="true">
        <div className="c6 lp-res__c6" style={coresCss(BANCO_FICTICIO)}>
          <p className="c6-quem__marca"><MagnifyingGlass size={15} weight="regular" /> Quem cobrou · conferido na Receita</p>
          <div className="c6-quem__cabeca">
            <div>
              <h4 className="c6-quem__loja">{CASO_RES.loja}</h4>
              <p className="c6-rotulo-fino">{CASO_RES.sub}</p>
            </div>
            <AnelCerteza nivel="alta" variante="3d" />
          </div>
          <p className="c6-importante"><span className="c6-importante__i">i</span>{CASO_RES.porque}</p>
          <div className="c6-caixas">
            <C6Caixa rotulo="Razão social">{CASO_RES.razao}</C6Caixa>
            <C6Caixa rotulo="Categoria">{CASO_RES.categoria}</C6Caixa>
          </div>
        </div>
      </div>
    </div>
  );
}

function Celular({ src, alt }) {
  return (
    <div className="lp-celular">
      <img src={src} alt={alt} width="591" height="1278" loading="lazy" />
    </div>
  );
}

export default function Landing() {
  useAparecer();
  const [menuAberto, setMenuAberto] = useState(false);
  const menuRef = useRef(null);

  // Fecha o menu do celular com Esc.
  useEffect(() => {
    if (!menuAberto) return;
    const tecla = (e) => { if (e.key === "Escape") setMenuAberto(false); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [menuAberto]);

  const fechar = () => setMenuAberto(false);

  // A pill do menu fica mais opaca quando passa sobre a faixa escura, para o texto continuar legível.
  const [sobreEscuro, setSobreEscuro] = useState(false);
  const [lojaAchada, setLojaAchada] = useState(false);
  useEffect(() => {
    const ver = () => {
      const faixa = document.querySelector(".lp-numeros");
      if (!faixa) return;
      const r = faixa.getBoundingClientRect();
      setSobreEscuro(r.top < 48 && r.bottom > 48);
    };
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    window.addEventListener("resize", ver);
    return () => { window.removeEventListener("scroll", ver); window.removeEventListener("resize", ver); };
  }, []);

  return (
    <div className="lp">
      <a className="lp-pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }}>
        Pular para o conteúdo
      </a>

      {/* 1. Menu fixo */}
      <header className={`lp-nav${sobreEscuro ? " lp-nav--sobre-escuro" : ""}`}>
        <div className="lp-nav__dentro">
          <a href="#/" className="lp-nav__logo" aria-label="Merchant Match, início">
            <img src={sobreEscuro ? logoClaro : logo} alt="Merchant Match" width="124" height="50" />
          </a>
          <button
            type="button" className="lp-nav__abrir" aria-expanded={menuAberto} aria-controls="lp-menu"
            aria-label={menuAberto ? "Fechar o menu" : "Abrir o menu"}
            onClick={() => setMenuAberto((v) => !v)}
          >
            {menuAberto ? <X size={24} weight="regular" aria-hidden="true" /> : <List size={24} weight="regular" aria-hidden="true" />}
          </button>
          <nav id="lp-menu" ref={menuRef} className={`lp-nav__links${menuAberto ? " aberto" : ""}`} aria-label="Seções da página">
            <a href="#como-funciona" onClick={(e) => { e.preventDefault(); fechar(); document.getElementById("como-funciona")?.scrollIntoView(); }}>Como funciona</a>
            <a href="#privacidade" onClick={(e) => { e.preventDefault(); fechar(); document.getElementById("privacidade")?.scrollIntoView(); }}>Privacidade</a>
            <a href="#perguntas" onClick={(e) => { e.preventDefault(); fechar(); document.getElementById("perguntas")?.scrollIntoView(); }}>Perguntas</a>
            <a href="#/prototipos/cenario-1" onClick={fechar}>Protótipo</a>
            <BotaoVidro pequeno href="#/demo">Ver a demo</BotaoVidro>
          </nav>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1}>
        {/* 2. Topo */}
        <section className="lp-hero">
          <div className="lp-hero__texto" data-aparecer>
            <p className="lp-etiqueta">API para bancos e emissores de cartão</p>
            <h1 className="lp-hero__titulo">
              A compra era dele. Ele só não lembra.
            </h1>
            <p className="lp-hero__sub">
              Muitas vezes, o nome estranho na fatura é de uma compra que o próprio cliente fez. A Merchant Match mostra a loja real,
              conferida na Receita Federal, com fontes e grau de certeza. O cliente lembra no app, sem ligar e sem contestar. Tudo com a sua marca.
            </p>
            <div className="lp-hero__acoes">
              <BotaoVidro href="#/demo">Ver a demo <Seta /></BotaoVidro>
              <a className="lp-link lp-link--icone" href="#/prototipos/cenario-1"><DeviceMobile size={20} weight="regular" aria-hidden="true" />Ver dentro do app de um banco</a>
            </div>
          </div>

          <div className="lp-hero__visual" aria-label="Exemplo: da fatura para a loja">
            <div className="lp-manchas" aria-hidden="true"><span /><span /><span /></div>
            <div className="lp-hero__aneis" aria-hidden="true"><span /><span /><span /></div>
            <div className="lp-cena">
              <div className="lp-palco">
                <DemoCelular aoResultado={setLojaAchada} />
              </div>
              <div className={`lp-ficha lp-ficha--loja${lojaAchada ? " lp-ficha--mostra" : ""}`} aria-hidden="true">
                <span className="lp-ficha__rotulo">A loja</span>
                <strong>Doces da Rosa</strong>
                <span className="lp-ficha__ok">CNPJ ativo na Receita</span>
              </div>
            </div>
          </div>
          <p className="lp-legenda">O nosso protótipo, imitando o app do C6, tocando sozinho. Conceito, sem vínculo com o banco. Dados de exemplo.</p>
        </section>

        {/* 3. Números com fonte */}
        <section className="lp-numeros" aria-labelledby="numeros-titulo">
          <div className="lp-dentro">
            <h2 id="numeros-titulo" className="lp-numeros__titulo" data-aparecer>Quem não lembra a compra, liga. E ligação custa.</h2>
            <ul className="lp-numeros__lista">
              <li data-aparecer>
                <Icone icone={PhoneCall} claro />
                <strong data-contar>97 mi</strong>
                <span>ligações para os bancos em 2025.</span>
                <a href={FONTE_FEBRABAN} target="_blank" rel="noreferrer">Fonte: Febraban, Relatório de Ouvidorias 2025<ArrowSquareOut size={14} weight="regular" aria-hidden="true" /><span className="lp-sr"> (abre em nova aba)</span></a>
              </li>
              <li data-aparecer>
                <Icone icone={CreditCard} claro />
                <strong data-contar>1 em 3</strong>
                <span>dessas ligações era sobre cartão de crédito, o assunto número 1.</span>
                <a href={FONTE_FEBRABAN} target="_blank" rel="noreferrer">Fonte: Febraban, Relatório de Ouvidorias 2025<ArrowSquareOut size={14} weight="regular" aria-hidden="true" /><span className="lp-sr"> (abre em nova aba)</span></a>
              </li>
              <li data-aparecer>
                <Icone icone={Question} claro />
                <strong data-contar>78%</strong>
                <span>das pessoas ligam para o banco quando não reconhecem uma compra.</span>
                <a href={FONTE_MASTERCARD} target="_blank" rel="noreferrer">Fonte: Mastercard e Kantar, 2021<ArrowSquareOut size={14} weight="regular" aria-hidden="true" /><span className="lp-sr"> (abre em nova aba)</span></a>
              </li>
              <li data-aparecer>
                <Icone icone={Cards} claro />
                <strong data-contar>253,8 mi</strong>
                <span>cartões de crédito ativos no Brasil.</span>
                <a href={FONTE_BCB} target="_blank" rel="noreferrer">Fonte: Banco Central, 2º semestre de 2025<ArrowSquareOut size={14} weight="regular" aria-hidden="true" /><span className="lp-sr"> (abre em nova aba)</span></a>
              </li>
            </ul>
          </div>
        </section>

        {/* 4. Ganhos para o banco */}
        <section className="lp-ganhos lp-dentro" aria-labelledby="ganhos-titulo">
          <p className="lp-etiqueta" data-aparecer>O que o banco ganha</p>
          <h2 id="ganhos-titulo" className="lp-titulo" data-aparecer>Menos ligação. Menos contestação. Cliente mais tranquilo.</h2>

          <div className="lp-ganho" data-aparecer>
            <div className="lp-ganho__texto">
              <span className="lp-ganho__topo"><span className="lp-ganho__num">01</span><Icone icone={ChatCircleText} /></span>
              <h3>O cliente lembra o que comprou, sem ligar</h3>
              <p>
                Um destaque na tela inicial ou no recibo da compra: "Não reconhece uma compra?". O cliente toca, vê a loja e lembra da compra.
                O call center fica livre para vender e para os casos que precisam de gente.
              </p>
            </div>
            <div className="lp-ganho__visual">
              <CartaoResultado />
            </div>
          </div>

          <div className="lp-ganho lp-ganho--inverso" data-aparecer>
            <div className="lp-ganho__texto">
              <span className="lp-ganho__topo"><span className="lp-ganho__num">02</span><Icone icone={Storefront} /></span>
              <h3>Contestação vira exceção</h3>
              <p>
                Com a loja na tela, o cliente lembra da compra e não abre contestação.
                Quando a compra não é mesmo dele, a contestação já chega ao banco com as provas: loja, CNPJ, cidade e certeza.
              </p>
            </div>
            <div className="lp-ganho__visual">
              <div className="lp-codigo" role="img" aria-label="Exemplo de resposta da API com loja, CNPJ conferido, cidade, categoria, certeza alta e fontes.">
                <div className="lp-codigo__topo" aria-hidden="true"><span>POST /api/identificar</span><span>200 OK</span></div>
                <pre aria-hidden="true">{`{
  "fatura": "MP*PADARIABOMDIA",
  "intermediario": "Mercado Pago",
  "loja": "Padaria Bom Dia",
  "categoria": "Padaria e confeitaria",
  "receita": {
    "cnpj": "00.000.000/0001-00",
    "situacao": "ATIVA"
  },
  "cidade": "Uberlândia, MG",
  "certeza": "alta",
  "fontes": ["Receita Federal", "site da loja"]
}`}</pre>
                <p className="lp-codigo__nota">Dados de exemplo.</p>
              </div>
            </div>
          </div>

          <div className="lp-ganho" data-aparecer>
            <div className="lp-ganho__texto">
              <span className="lp-ganho__topo"><span className="lp-ganho__num">03</span><Icone icone={CodeBlock} /></span>
              <h3>A sua marca, não a nossa</h3>
              <p>
                A Merchant Match é uma API. Ela roda por trás, sem link externo e sem o nosso nome.
                O banco desenha a tela no padrão do próprio app e escolhe onde ela aparece.
              </p>
            </div>
            <div className="lp-ganho__visual">
              <img
                className="lp-camadas-img" src="/landing/camadas-api.webp" width="1448" height="1086" loading="lazy"
                alt="Como funciona por trás: o app do banco mostra o nome estranho da fatura e, logo abaixo, a loja certa. No meio fica a Merchant Match. Embaixo, as fontes: documentos, busca e local."
              />
            </div>
          </div>
        </section>

        {/* 5. Como funciona */}
        <section id="como-funciona" className="lp-passos" aria-labelledby="passos-titulo">
          <div className="lp-dentro">
            <p className="lp-etiqueta" data-aparecer>Como funciona</p>
            <h2 id="passos-titulo" className="lp-titulo" data-aparecer>Uma chamada de API. Três passos.</h2>
            <ol className="lp-passos__lista">
              <li data-aparecer>
                <span className="lp-passos__topo"><span className="lp-passos__num">1</span><Icone icone={PaperPlaneTilt} /></span>
                <h3>O banco manda o nome e o local</h3>
                <p>O nome que está na fatura e a cidade da compra. Nada sobre o cliente.</p>
              </li>
              <li data-aparecer>
                <span className="lp-passos__topo"><span className="lp-passos__num">2</span><Icone icone={MagnifyingGlass} /></span>
                <h3>A IA procura a loja</h3>
                <p>Tira o prefixo da maquininha e busca a loja na internet.</p>
              </li>
              <li data-aparecer>
                <span className="lp-passos__topo"><span className="lp-passos__num">3</span><Icone icone={SealCheck} /></span>
                <h3>A Receita confere</h3>
                <p>Checamos o CNPJ e a cidade. A resposta volta com loja, certeza e fontes.</p>
              </li>
            </ol>
          </div>
        </section>

        {/* 6. Prova: nossos testes */}
        <section className="lp-prova" aria-labelledby="prova-titulo">
          <div className="lp-dentro lp-prova__dentro">
            <div data-aparecer>
              <p className="lp-etiqueta lp-etiqueta--escura">Nossos testes</p>
              <h2 id="prova-titulo" className="lp-titulo">Testamos com compras reais.</h2>
              <p className="lp-prova__texto">
                30 compras de nome estranho feitas em Uberlândia (MG). Conferimos cada loja com o comprovante do Pix ou com quem fez a compra.
                Nas 20 compras mais novas, quando não achou a loja, a ferramenta avisou com certeza baixa. Nenhuma loja errada veio com certeza alta. Teste feito pelo time em novembro de 2026.
              </p>
            </div>
            <ul className="lp-prova__lista">
              <li data-aparecer><strong data-contar>25 de 30</strong><span className="lp-prova__rotulo"><Icone icone={CheckCircle} />lojas certas</span></li>
              <li data-aparecer><strong data-contar>~8 s</strong><span className="lp-prova__rotulo"><Icone icone={Timer} />em média por consulta</span></li>
              <li data-aparecer><strong data-contar>US$ 0,05</strong><span className="lp-prova__rotulo"><Icone icone={Coins} />de custo por consulta</span></li>
            </ul>
          </div>
        </section>

        {/* 7. Privacidade */}
        <section id="privacidade" className="lp-privacidade lp-dentro" aria-labelledby="privacidade-titulo">
          <div className="lp-privacidade__titulo" data-aparecer>
            <p className="lp-etiqueta">Privacidade (LGPD)</p>
            <h2 id="privacidade-titulo" className="lp-titulo">Mostramos a loja. Protegemos as pessoas.</h2>
          </div>
          <ul className="lp-privacidade__lista">
            <li data-aparecer>
              <h3 className="lp-com-icone"><Icone icone={UserMinus} />Nada do cliente</h3>
              <p>A API recebe só o nome da fatura e o local. Não recebe nome, CPF ou conta do cliente.</p>
            </li>
            <li data-aparecer>
              <h3 className="lp-com-icone"><Icone icone={ShieldCheck} />Dono de MEI protegido</h3>
              <p>Quando a loja é de uma pessoa só (MEI), mostramos os 2 primeiros nomes do dono, o bairro e a cidade. Sem sobrenome, CPF, telefone ou rua.</p>
            </li>
            <li data-aparecer>
              <h3 className="lp-com-icone"><Icone icone={Globe} />Só dados públicos</h3>
              <p>Usamos a base pública da Receita Federal e a internet. Toda resposta mostra o link da fonte.</p>
            </li>
            <li data-aparecer>
              <h3 className="lp-com-icone"><Icone icone={FileX} />Nada fica guardado</h3>
              <p>A consulta não grava os dados da compra.</p>
            </li>
          </ul>
        </section>

        {/* 8. Perguntas */}
        <section id="perguntas" className="lp-perguntas lp-dentro" aria-labelledby="perguntas-titulo">
          <h2 id="perguntas-titulo" className="lp-titulo" data-aparecer>Perguntas frequentes</h2>
          <div className="lp-perguntas__lista" data-aparecer>
            {PERGUNTAS.map((q) => (
              <details key={q.p} className="lp-pergunta">
                <summary>{q.p}<span className="lp-pergunta__icone" aria-hidden="true" /></summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 9. Chamada final */}
        <section className="lp-final" aria-labelledby="final-titulo">
          <div className="lp-dentro"><div className="lp-final__caixa" data-aparecer>
            <h2 id="final-titulo">Descubra qual compra é essa.</h2>
            <p>Digite o nome que aparece na fatura e a cidade. Em segundos, você vê a loja, a certeza e as fontes.</p>
            <a className="lp-botao lp-botao--escuro" href="#/demo">Ver a demo <Seta /></a>
          </div></div>
        </section>
      </main>

      <footer className="lp-rodape">
        <div className="lp-dentro lp-rodape__dentro">
          <img src={logo} alt="Merchant Match" width="100" height="40" />
          <p>Projeto do HackBrasil 2026, por Tercio Rodrigues Mota e Aline Costa.</p>
          <nav aria-label="Links do rodapé">
            <a href="#/demo">Demo</a>
            <a href="#/prototipos">Protótipos</a>
            <a href={REPO} target="_blank" rel="noreferrer">Código no GitHub</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
