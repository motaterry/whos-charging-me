// O App guarda o "estado" do site (o que está digitado, o resultado, qual tela mostrar)
// e escolhe qual tela aparece.
import { useState } from "react";
import Aviso from "./componentes/Aviso.jsx";
import Ilustracao from "./componentes/Ilustracao.jsx";
import Busca from "./telas/Busca.jsx";
import Cenario1 from "./prototipos/Cenario1.jsx";
import Resultado from "./telas/Resultado.jsx";
import Contestar from "./telas/Contestar.jsx";
import { identificar } from "./api.js";
import logo from "./landing/logo.svg";
import "./demo.css";
import { ArrowLeft, Code, DeviceMobile } from "@phosphor-icons/react";

// modoInicial: "#/demo/banco" abre direto a aba "Simular no banco".
export default function App({ modoInicial = "digitar" }) {
  const [tela, setTela] = useState("busca"); // "busca" ou "contestar"
  const [modo, setModo] = useState(modoInicial); // "digitar" (Testar API) ou "banco" (Simular no banco)
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);

  async function buscar(n, c, local = null) {
    if (n.trim().length < 2) {
      setErro("Escreva o nome que aparece na fatura.");
      return;
    }
    setErro("");
    setResultado(null);
    setCarregando(true);
    try {
      setResultado(await identificar(n.trim(), c.trim(), local));
    } catch (e) {
      console.error(e);
      setErro("Não conseguimos buscar agora. Confira sua internet e tente de novo em alguns segundos.");
    } finally {
      setCarregando(false);
    }
  }

  function trocarModo(m) {
    setModo(m);
    limpar();
  }

  function limpar() {
    setNome("");
    setCidade("");
    setErro("");
    setResultado(null);
  }

  return (
    <div className="demo">
    <div className="demo__manchas" aria-hidden="true"><span /><span /></div>
    <header className="demo-nav">
      <div className="demo-nav__dentro">
        <a href="#/" className="demo-nav__logo" aria-label="Merchant Match, início">
          <img src={logo} alt="Merchant Match" width="112" height="45" />
        </a>
        <a className="demo-nav__link" href="#/"><ArrowLeft size={18} weight="regular" aria-hidden="true" />Voltar ao início</a>
      </div>
    </header>
    <main className="pagina">
      <header className={tela === "busca" ? "cabecalho cabecalho--com-ilustracao" : "cabecalho"}>
        <div>
          <h1>Merchant Match API</h1>
          <p className="subtitulo">
            {modo === "banco"
              ? "Veja a API dentro do app de um banco (conceito no estilo do C6, sem vínculo). Toque na tela como no celular e siga as dicas."
              : "Viu um nome estranho na fatura do cartão? Digite aqui. A gente descobre qual é a loja."}
          </p>
        </div>
        {tela === "busca" && modo === "digitar" && !resultado && <Ilustracao nome="cartoes" tamanho="m" />}
      </header>

      {tela === "contestar" ? (
        <Contestar
          nomeFatura={nome || resultado?.entrada?.original || ""}
          loja={resultado?.loja}
          aoVoltar={() => setTela("busca")}
        />
      ) : (
        <>
          <div className="modos" role="tablist" aria-label="Como buscar">
            <button type="button" role="tab" aria-selected={modo === "digitar"} className="modos__item" onClick={() => trocarModo("digitar")}>
              <Code size={18} weight="regular" aria-hidden="true" />Testar API
            </button>
            <button type="button" role="tab" aria-selected={modo === "banco"} className="modos__item" onClick={() => trocarModo("banco")}>
              <DeviceMobile size={18} weight="regular" aria-hidden="true" />Simular no banco
            </button>
          </div>
          {modo === "digitar" ? (
            <Busca
              nome={nome} cidade={cidade} setNome={setNome} setCidade={setCidade}
              carregando={carregando} aoBuscar={buscar} aoLimpar={limpar}
            />
          ) : (
            <Cenario1 embutido />
          )}
          {carregando && <Aviso tipo="carregando">Procurando a loja na internet e na Receita. Leva cerca de 8 segundos, às vezes um pouco mais...</Aviso>}
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          {resultado && <Resultado key={resultado.loja} r={resultado} aoContestar={() => setTela("contestar")} />}
        </>
      )}

      <footer className="rodape">
        Usamos dados públicos da Receita Federal e busca na internet. Sempre mostramos a fonte e o quanto temos certeza.
      </footer>
    </main>
    </div>
  );
}
