// Página que lista os protótipos. Endereço: /#/prototipos
// Usa a marca nova e o estilo da demo (classes .demo de src/demo.css). As telas dos protótipos não mudam.
import logo from "../landing/logo.svg";
import "../demo.css";
import { ArrowLeft, Bank, Wallet } from "@phosphor-icons/react";

export default function Inicio() {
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
      <h1>Protótipos</h1>
      <p className="subtitulo">Como a Merchant Match API chega às pessoas: dentro do app do banco ou dentro de um app de finanças. São telas clicáveis, com dados de exemplo. Conceito, sem vínculo com o banco.</p>
      <ul className="proto-escolha">
        <li>
          <a className="proto-escolha__item" href="#/prototipos/cenario-1">
            <span className="demo-icone" aria-hidden="true"><Bank size={24} weight="regular" /></span>
            <span className="proto-escolha__tag">Para bancos (B2B) · estilo C6</span>
            <strong>Dentro do app do banco</strong>
            <span>A jornada começa na tela inicial do banco. A pessoa toca em "Não reconhece uma compra?", escolhe a compra e vê a loja. Pode contestar com as provas já preenchidas.</span>
          </a>
        </li>
        <li>
          <a className="proto-escolha__item" href="#/prototipos/cenario-2">
            <span className="demo-icone" aria-hidden="true"><Wallet size={24} weight="regular" /></span>
            <span className="proto-escolha__tag">Para pessoas (B2C)</span>
            <strong>Dentro do app de finanças</strong>
            <span>A pessoa cria conta, conecta os bancos pelo Open Finance e o app acha sozinho as compras de nome estranho.</span>
          </a>
        </li>
      </ul>
      <p className="ajuda-texto">A <a href="#/demo">demo</a> (digitar o nome ou simular banco) funciona com dados reais.</p>
    </main>
    </div>
  );
}
