// Moldura dos protótipos: a página mostra só o celular. Tudo o que não é do app fica na faixa preta do topo:
// - "Sair do protótipo";
// - "Tela X de Y" e o nome da tela (a pessoa sabe onde está);
// - "Recomeçar";
// - "Guia": abre uma folha embaixo com "O que mostrar nesta tela" e o user flow (com os casos de erro).
//   Também tem o "User flow": o caminho feliz em destaque e os erros como desvios. Ao escolher algo, a folha fecha sozinha. Esc ou tocar fora também fecham.
// MotionConfig reducedMotion="user": quem pediu menos movimento no sistema vê tudo sem animação.
import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion, AnimatePresence } from "motion/react";
import Iphone from "./ui/Iphone.jsx";
import { HandTap } from "@phosphor-icons/react";

const MOLA = { type: "spring", stiffness: 420, damping: 38, mass: 0.9 };

export default function Moldura({
  titulo, subtitulo, telas, atual, irPara, aoVoltar, podeVoltar, aoRecomecar,
  nota, erros = [], erroAtual, claro = true, aviso, children,
  // Onboarding: "dica" é o texto do próximo toque (aparece acima do celular). "dicas" liga e desliga as dicas.
  // "boasVindas" mostra, na primeira vez, um cartão que explica como usar o protótipo.
  // "embutido": o protótipo fica dentro de outra página (a demo), sem ocupar a tela toda.
  dica, dicas = false, aoDicas, boasVindas = false, embutido = false,
}) {
  const [intro, setIntro] = useState(boasVindas);
  const indice = Math.max(0, telas.findIndex((t) => t.id === atual));
  const tela = telas[indice];
  const [guia, setGuia] = useState(false);
  const botaoGuia = useRef(null);
  const folha = useRef(null);
  // No computador, o celular diminui para caber inteiro na altura da janela (sem rolar a página).
  const [escala, setEscala] = useState(1);
  useEffect(() => {
    const medir = () => {
      if (window.innerWidth <= 480) return setEscala(1);
      const sobra = embutido ? 200 : 40 + 48; // faixa do topo e margens
      setEscala(Math.max(0.6, Math.min(embutido ? 0.92 : 1, (window.innerHeight - sobra) / 876)));
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [embutido]);
  const fechar = () => { setGuia(false); botaoGuia.current?.focus(); };
  const escolher = (acao) => () => { acao(); setGuia(false); };

  // Esc fecha a folha. Ao abrir, o foco vai para a folha (quem usa teclado ou leitor de tela sabe onde está).
  useEffect(() => {
    if (!guia) return;
    folha.current?.focus();
    const tecla = (e) => { if (e.key === "Escape") fechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [guia]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`proto${embutido ? " proto--embutido" : ""}${dicas && dica ? " proto--com-dica" : ""}`}>
        <header className="proto__faixa-topo">
          {embutido ? <span /> : (
            <a className="proto__sair" href="#/">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              Sair<span className="proto__faixa-texto"> do protótipo</span>
            </a>
          )}
          <button type="button" className="proto__onde-faixa" onClick={() => setGuia(true)} aria-label={`Tela ${indice + 1} de ${telas.length}: ${tela.nome}. Abrir guia`}>
            <span className="proto__onde-num">{indice + 1}/{telas.length}</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={tela.id} className="proto__onde-nome" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
                {tela.nome}
              </motion.span>
            </AnimatePresence>
          </button>
          <span className="proto__faixa-direita">
            {aviso && !embutido && <span className="proto__aviso-conceito">{aviso}</span>}
            {aoDicas && (
              <button type="button" className="proto__faixa-botao" onClick={() => aoDicas(!dicas)} aria-pressed={dicas}>
                <HandTap size={14} weight="regular" aria-hidden="true" />
                <span className="proto__faixa-texto">{dicas ? "Esconder dicas" : "Mostrar dicas"}</span>
              </button>
            )}
            <button type="button" className="proto__faixa-botao" onClick={aoRecomecar} disabled={!podeVoltar && !erroAtual} aria-label="Recomeçar do início">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 109-9 9.5 9.5 0 00-6.7 2.7L3 8 M3 3v5h5" /></svg>
              <span className="proto__faixa-texto">Recomeçar</span>
            </button>
            <button ref={botaoGuia} type="button" className="proto__faixa-botao proto__faixa-botao--guia" onClick={() => setGuia(true)} aria-haspopup="dialog" aria-expanded={guia}>
              Guia{erroAtual && <span className="proto__faixa-ponto" aria-label="(caso de erro ativo)" />}
            </button>
          </span>
        </header>

        <div className="proto__palco" style={{ zoom: escala }}>
          <div className="proto__aparelho">
          <Iphone claro={claro} rotulo={`Tela do celular: ${tela.nome}`}
            sobre={dicas && dica && !intro ? <Holofote dica={dica} passo={`Passo ${indice + 1} de ${telas.length}.`} /> : null}>
            {children}
          </Iphone>
          {intro && (
            <div className="proto__intro" role="dialog" aria-modal="false" aria-labelledby="intro-titulo">
              <div className="proto__intro-cartao">
                <span className="proto__intro-icone" aria-hidden="true"><HandTap size={32} weight="regular" /></span>
                <h2 id="intro-titulo">Como usar este protótipo</h2>
                <ol>
                  <li>Este é o app de um banco. Toque na tela como no seu celular.</li>
                  <li>O círculo que pulsa mostra onde tocar.</li>
                  <li>A dica acima do celular diz o próximo passo.</li>
                  <li>Em "Guia", veja todas as telas e os casos de erro.</li>
                </ol>
                <button type="button" className="proto__intro-botao" onClick={() => setIntro(false)} autoFocus={!embutido}>Começar</button>
              </div>
            </div>
          )}
          </div>
        </div>

        <AnimatePresence>
          {guia && (
            <>
              <motion.div className="proto-guia__fundo" onClick={fechar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
              <motion.div ref={folha} tabIndex={-1} className="proto-guia" role="dialog" aria-modal="true" aria-labelledby="guia-titulo"
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={MOLA}
                drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) fechar(); }}>
                <div className="proto-guia__pegador" aria-hidden="true" />
                <div className="proto-guia__cabeca">
                  <div>
                    <p className="proto-guia__cenario">{titulo}</p>
                    <h2 id="guia-titulo" className="proto-guia__titulo">Tela {indice + 1} de {telas.length}: {tela.nome}</h2>
                  </div>
                  <button type="button" className="proto-guia__fechar" onClick={fechar} aria-label="Fechar guia">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12 M18 6L6 18" /></svg>
                  </button>
                </div>
                <div className="proto__barra" role="progressbar" aria-label="Andamento" aria-valuemin={1} aria-valuemax={telas.length} aria-valuenow={indice + 1}>
                  <span style={{ width: `${((indice + 1) / telas.length) * 100}%` }} />
                </div>

                <div className="proto-guia__corpo">
                  {subtitulo && <p className="proto-guia__sub">{subtitulo}</p>}
                  {aviso && <p className="proto-guia__sub"><strong>{aviso}</strong></p>}
                  <div className="proto__botoes">
                    <button type="button" className="proto__botao" disabled={!podeVoltar} onClick={escolher(aoVoltar)}>Voltar uma tela</button>
                    <button type="button" className="proto__botao" disabled={!podeVoltar && !erroAtual} onClick={escolher(aoRecomecar)}>Recomeçar</button>
                  </div>

                  {nota && (
                    <section className="proto__nota">
                      <h3>O que mostrar nesta tela</h3>
                      <p>{nota}</p>
                    </section>
                  )}


                  {/* User flow: o caminho feliz em destaque (tudo dá certo) e os erros como desvios ao lado */}
                  <section className="proto-fluxo" aria-labelledby="fluxo-titulo">
                    <h3 id="fluxo-titulo">User flow: o caminho feliz</h3>
                    <p className="proto-fluxo__legenda">
                      <span><i className="proto-fluxo__amostra proto-fluxo__amostra--feliz" /> Caminho feliz: tudo dá certo</span>
                      {erros.length > 0 && <span><i className="proto-fluxo__amostra proto-fluxo__amostra--erro" /> Desvio: toque para ver o caso de erro</span>}
                    </p>
                    <ol className="proto-fluxo__lista">
                      {telas.map((t, i) => {
                        const desvios = erros.filter((e) => e.tela === t.id);
                        const aqui = t.id === atual;
                        return (
                          <li key={t.id} className={`proto-fluxo__passo${aqui ? " proto-fluxo__passo--aqui" : ""}${i === telas.length - 1 ? " proto-fluxo__passo--fim" : ""}`}>
                            <span className="proto-fluxo__no" aria-hidden="true">{i + 1}</span>
                            <div className="proto-fluxo__corpo">
                              <button type="button" className="proto-fluxo__tela" aria-current={aqui ? "step" : undefined} onClick={escolher(() => irPara(t.id))}>
                                <strong>{t.nome}</strong>
                                {aqui && <span className="proto-fluxo__voce">Você está aqui</span>}
                              </button>
                              {t.acao && <p className="proto-fluxo__acao">{t.acao}</p>}
                              {t.alternativa && <p className="proto-fluxo__alt">{t.alternativa}</p>}
                              {desvios.length > 0 && (
                                <ul className="proto-fluxo__desvios" aria-label={`Casos de erro em ${t.nome}`}>
                                  {desvios.map((e) => (
                                    <li key={e.id}>
                                      <button type="button" className={`proto-fluxo__desvio${erroAtual === e.id ? " proto-fluxo__desvio--ativo" : ""}`} title={e.descricao} onClick={escolher(e.acao)}>
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 9v4 M12 17h.01 M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /></svg>
                                        {e.nome}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

// ---------- Sala escura (onboarding) ----------
// Acha a marca ".dica-alvo" na tela do celular, rola a tela até ela (uma vez por alvo)
// e escurece todo o resto. Só o lugar de tocar fica claro, com uma borda branca fina (sem brilho).
// A dica fica no topo da tela do celular. Se o alvo estiver lá em cima, a dica desce para baixo.
// A camada não pega toques: a pessoa toca no app normalmente.
function Holofote({ dica, passo }) {
  const ref = useRef(null);
  const [furo, setFuro] = useState(null);
  const [embaixo, setEmbaixo] = useState(false);
  useEffect(() => {
    const tela = ref.current?.parentElement;
    if (!tela) return;
    const menos = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ultimoAlvo = null;
    let espera = null;
    let anterior = "";
    function rolar(alvo) {
      const caixa = alvo.closest(".ui-rolagem");
      if (!caixa) return;
      const c = caixa.getBoundingClientRect();
      const a = alvo.getBoundingClientRect();
      const z = c.height / caixa.clientHeight || 1;
      const topo = (a.top - c.top) / z;
      const alt = a.height / z;
      // Já está bem visível (fora da área da dica)? Não rola.
      if (topo > 150 && topo + alt < caixa.clientHeight - 90) return;
      caixa.scrollTo({ top: caixa.scrollTop + topo - caixa.clientHeight / 2 + alt / 2, behavior: menos ? "auto" : "smooth" });
    }
    function medir() {
      const alvos = [...tela.querySelectorAll(".dica-alvo")].filter((a) => a.getClientRects().length);
      if (!alvos.length) { if (anterior !== "") { anterior = ""; setFuro(null); setEmbaixo(false); } ultimoAlvo = null; return; }
      const chave = alvos.map((a) => a.parentElement.textContent).join("|");
      if (chave !== ultimoAlvo) {
        ultimoAlvo = chave;
        clearTimeout(espera);
        espera = setTimeout(() => rolar(alvos[0].parentElement), 450);
      }
      const t = tela.getBoundingClientRect();
      const z = t.width / tela.offsetWidth || 1;
      let l = Infinity, tp = Infinity, r = -Infinity, b = -Infinity;
      alvos.forEach((a) => {
        const q = a.parentElement.getBoundingClientRect();
        l = Math.min(l, q.left); tp = Math.min(tp, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
      });
      const raio = getComputedStyle(alvos[0].parentElement).borderRadius;
      const f = {
        x: Math.round((l - t.left) / z) - 6, y: Math.round((tp - t.top) / z) - 6,
        w: Math.round((r - l) / z) + 12, h: Math.round((b - tp) / z) + 12,
        raio: alvos.length === 1 && raio.includes("50%") ? "50%" : alvos.length === 1 && parseFloat(raio) > 0 ? `${parseFloat(raio) + 6}px` : "14px",
      };
      const nova = JSON.stringify(f);
      if (nova !== anterior) { anterior = nova; setFuro(f); setEmbaixo(f.y < 190); }
    }
    medir();
    const id = setInterval(medir, 120);
    return () => { clearInterval(id); clearTimeout(espera); };
  }, []);

  return (
    <div ref={ref} className="ui-holofote" aria-hidden={false}>
      {furo && (
        <span className="ui-holofote__furo" aria-hidden="true"
          style={{ left: furo.x, top: furo.y, width: furo.w, height: furo.h, borderRadius: furo.raio }} />
      )}
      <p className={`ui-holofote__dica${embaixo ? " ui-holofote__dica--embaixo" : ""}`} role="status">
        <span className="ui-holofote__icone" aria-hidden="true"><HandTap size={18} weight="regular" /></span>
        <span><strong>{passo}</strong> {dica}</span>
      </p>
    </div>
  );
}
