// Animação do topo: a tela do celular mostra o fluxo de busca, em loop.
// 1) A compra estranha na fatura  2) Buscando a loja  3) Conferindo na Receita  4) Resultado.
// Quem pede menos movimento no sistema vê só o resultado (CSS em landing.css).
// Dados de exemplo, iguais aos dos slides.

function Icone({ d, size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const LUPA = "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3";
const OK = "M5 12.5l4.5 4.5L19 7.5";
const LOJA = "M4 10h16l-1.5-5h-13zM5 10v9h14v-9M9 19v-5h6v5";

export default function TelaBusca() {
  return (
    <div
      className="lp-tela"
      role="img"
      aria-label="Animação: na fatura aparece PAG*ROSAMARIAPEREIRA. O app busca a loja, confere na Receita Federal e mostra o resultado: Doces da Rosa, doceria, certeza alta, CNPJ ativo. Dados de exemplo."
    >
      <div className="lp-tela__status" aria-hidden="true">
        <span>9:41</span>
        <span className="lp-tela__ilha" />
        <span className="lp-tela__sinais"><i /><i /><i /><b /></span>
      </div>

      <div className="lp-tela__corpo" aria-hidden="true">
        <p className="lp-tela__titulo">Fatura do cartão</p>
        <p className="lp-tela__sub">Novembro · vence 05/12</p>

        <div className="lp-tela__total">
          <small>Total da fatura</small>
          <strong>R$ 1.284,60</strong>
        </div>

        <div className="lp-tela__compra lp-tela__compra--normal">
          <span className="lp-tela__icone lp-tela__icone--cinza"><Icone d={LOJA} /></span>
          <span className="lp-tela__nome">
            <strong className="lp-tela__nome--claro">Farmácia do Bairro</strong>
            <small>23 nov · Crédito</small>
          </span>
          <span className="lp-tela__valor">R$ 32,10</span>
        </div>

        <div className="lp-tela__compra">
          <span className="lp-tela__icone lp-tela__icone--cinza"><Icone d={LOJA} /></span>
          <span className="lp-tela__nome">
            <strong>PAG*ROSAMARIAPEREIRA</strong>
            <small>24 nov · Crédito</small>
          </span>
          <span className="lp-tela__valor">R$ 48,90</span>
        </div>

        <div className="lp-tela__botao"><Icone d={LUPA} /> Quem cobrou?</div>

        {/* Cada fase fica no mesmo lugar e aparece na sua vez */}
        <div className="lp-tela__palco">
          <div className="lp-fase lp-fase--1">
            <p className="lp-fase__dica">Não reconhece essa compra?<br />Toque em “Quem cobrou?”.</p>
          </div>

          <div className="lp-fase lp-fase--2">
            <p className="lp-fase__titulo"><span className="lp-roda" /> Buscando a loja…</p>
            <p className="lp-fase__linha">Nome da fatura: ROSA MARIA PEREIRA</p>
            <p className="lp-fase__linha">Cidade: Uberlândia</p>
            <span className="lp-barra"><span /></span>
          </div>

          <div className="lp-fase lp-fase--3">
            <p className="lp-fase__titulo"><span className="lp-roda" /> Conferindo na Receita…</p>
            <p className="lp-fase__item lp-fase__item--a"><Icone d={OK} size={13} /> CNPJ encontrado</p>
            <p className="lp-fase__item lp-fase__item--b"><Icone d={OK} size={13} /> Empresa ativa</p>
            <p className="lp-fase__item lp-fase__item--c"><Icone d={OK} size={13} /> Mesma cidade da compra</p>
          </div>

          <div className="lp-fase lp-fase--4">
            <p className="lp-fase__rotulo"><Icone d={LUPA} size={12} /> Quem cobrou · conferido na Receita</p>
            <div className="lp-resultado">
              <span className="lp-tela__icone lp-tela__icone--amarelo"><Icone d={LOJA} /></span>
              <span className="lp-resultado__nome">
                <strong>Doces da Rosa</strong>
                <small>Doceria · Uberlândia</small>
              </span>
              <span className="lp-certeza">Alta</span>
            </div>
            <p className="lp-fase__ok"><Icone d={OK} size={13} /> CNPJ ativo na Receita</p>
            <p className="lp-fase__fonte">Fontes: Receita Federal e site da loja</p>
          </div>
        </div>
      </div>

      <div className="lp-tela__abas" aria-hidden="true"><i /><i className="ativa" /><i /><i /></div>
    </div>
  );
}
