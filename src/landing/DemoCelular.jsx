// Animação do topo da landing: a jornada do protótipo de verdade (/#/prototipos/cenario-1), tocando sozinha.
// Usa as mesmas telas do protótipo (Cartao e Detalhe), não uma cópia simplificada.
// 1) Fatura do cartão  2) A tela rola até PAG*ROSAMARIAPEREIRA e "toca" nela  3) Recibo da compra
// 4) "Toca" em "Quem cobrou?"  5) Passos da busca  6) Loja achada com o selo de certeza animado.
// Quem pede menos movimento no sistema vê só o resultado, parado.
import { useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import Iphone from "../prototipos/ui/Iphone.jsx";
import { Telas } from "../prototipos/ui/kit.jsx";
import { Cartao, Detalhe, CASOS } from "../prototipos/Cenario1.jsx";
import { BANCO_FICTICIO, coresCss } from "../prototipos/marca.js";

const CASO = CASOS.rosa;
const nada = () => {};

// Linha do tempo em milissegundos, contada do início de cada volta.
const T = { rolar: 1600, tocarCompra: 3300, abrirRecibo: 3700, tocarBotao: 1100, buscar: 1400, voltar: 15000 };

function menosMovimento() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
}

export default function DemoCelular({ aoResultado = nada }) {
  const [parado] = useState(menosMovimento);
  const [tela, setTela] = useState(parado ? "detalhe" : "cartao");
  const [volta, setVolta] = useState(0);
  const [direcao, setDirecao] = useState(1);
  const raiz = useRef(null);

  // Deixa a animação fora do teclado e do leitor de tela (a descrição fica no aria-label).
  useEffect(() => { raiz.current?.querySelector(".lp-demo__app")?.setAttribute("inert", ""); }, []);

  useEffect(() => {
    if (parado) { aoResultado(true); return; }
    const ts = [];
    const depois = (ms, fn) => ts.push(setTimeout(fn, ms));
    const achar = (sel, texto) => [...(raiz.current?.querySelectorAll(sel) || [])].find((el) => !texto || el.textContent.includes(texto));

    setDirecao(-1); setTela("cartao"); aoResultado(false);
    depois(T.rolar, () => {
      const item = achar(".c6-extrato__item", "ROSAMARIA");
      const rolagem = item?.closest(".ui-rolagem");
      if (item && rolagem) rolagem.scrollTo({ top: item.offsetTop - rolagem.clientHeight * 0.45, behavior: "smooth" });
    });
    const tocar = (el) => { if (!el) return; el.classList.add("lp-demo__toque"); depois(350, () => el.classList.remove("lp-demo__toque")); };
    depois(T.tocarCompra, () => tocar(achar(".c6-extrato__item", "ROSAMARIA")));
    depois(T.abrirRecibo, () => { setDirecao(1); setTela("detalhe"); });
    depois(T.abrirRecibo + T.tocarBotao, () => tocar(achar(".c6-redondo--destaque")));
    depois(T.abrirRecibo + T.buscar + 2700, () => aoResultado(true));
    depois(T.voltar, () => setVolta((v) => v + 1));
    return () => ts.forEach(clearTimeout);
  }, [volta, parado, aoResultado]);

  return (
    <div
      ref={raiz}
      className="lp-demo"
      role="img"
      aria-label="Animação do protótipo: na fatura do cartão aparece PAG*ROSAMARIAPEREIRA. A pessoa toca na compra, abre o recibo e toca em Quem cobrou. O app busca e mostra a loja Doces da Rosa, com certeza alta. Dados de exemplo."
    >
      <MotionConfig reducedMotion="user">
        <div className="lp-demo__app">
          <Iphone claro rotulo="">
            <div className="b1 c6" style={coresCss(BANCO_FICTICIO)}>
              <Telas chave={tela + volta} direcao={direcao}>
                {tela === "cartao" && (
                  <Cartao marcadaEm="" aoTocar={nada} aoInicio={nada} aoBloqueado={nada} />
                )}
                {tela === "detalhe" && (
                  <Detalhe caso={CASO} aoMover={nada} aoTentarDeNovo={nada} aoVoltar={nada} aoContestar={nada} aoBloqueado={nada}
                    faseInicial={parado ? "pronto" : undefined} autoBusca={parado ? undefined : T.buscar} />
                )}
              </Telas>
            </div>
          </Iphone>
        </div>
      </MotionConfig>
    </div>
  );
}
