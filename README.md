# Merchant Match API

Antes se chamava "Quem me cobrou?" (whos-charging-me). O endereço do site e do repositório continuam iguais.

Projeto do hackathon HackBrasil 2026.

**O problema:** a pessoa vê um nome estranho na fatura do cartão (ex.: `MP*CASADOPAODEQUEIJO`) e não sabe que compra é essa.

**A solução:** a pessoa digita o nome. O site descobre qual é a loja, mostra a fonte e o quanto tem certeza, e sugere uma categoria. Se a pessoa não reconhecer a compra, o site ajuda a contestar.

## Como funciona

1. **Limpar o nome.** Tiramos o prefixo da maquininha (ex.: `MP*` = Mercado Pago).
2. **Achar a loja.** A IA procura na internet o nome + a cidade e tenta achar o CNPJ, em cascata: primeiro a DeepSeek, rápida e barata. Se a Receita não confirmar o CNPJ, ou se a certeza for baixa, o Claude (pelo OpenRouter) tenta de novo.
3. **Conferir na Receita.** Confirmamos o CNPJ na [BrasilAPI](https://brasilapi.com.br), que usa dados públicos da Receita Federal.
4. **Mostrar o resultado.** Loja, endereço, fonte e grau de certeza.

## Arquivos

O site é feito em **React** (uma biblioteca para montar telas com peças reutilizáveis) e **Vite** (a ferramenta que junta tudo num site pronto).

| Arquivo | O que faz |
|---|---|
| `src/tokens.css` | Design system: todas as cores, tamanhos e espaços |
| `src/estilo.css` | O visual de cada peça, usando os tokens |
| `src/componentes/` | Peças reutilizáveis: Botão, Campo, Cartão, Aviso, Selo de certeza |
| `src/telas/` | As telas: Busca, Resultado, Contestar |
| `src/App.jsx` | Guarda o que a pessoa digitou e escolhe qual tela mostrar |
| `src/api.js` | Manda o nome para o servidor |
| `api/identificar.js` | O servidor: recebe o nome e devolve a loja |
| `api/contestar.js` | O servidor: monta o passo a passo do banco e o texto pronto |
| `lib/limpar-nome.js` | Tira o prefixo da maquininha |
| `lib/ia.js` | A IA em cascata: DeepSeek primeiro, Claude se precisar |
| `lib/receita.js` | Confere o CNPJ em 3 fontes da Receita, uma de reserva da outra |

## Testes e custo

Testamos 30 nomes reais de faturas, de compras em Uberlândia. Nos 10 primeiros, a resposta certa veio do Pix no extrato, que mostra o nome oficial e o CNPJ da mesma loja. Nos outros 20, a pessoa dona da fatura conferiu cada loja. Detalhes em `hackbrasil/testes-30.md` (pasta do projeto).

| | Só Claude | Só DeepSeek | Cascata |
|---|---|---|---|
| Lojas certas | 25 de 30 | 5 de 10 (só nos 10 primeiros) | **25 de 30 (83%)** |
| Tempo médio | cerca de 11 s | 3,7 s (só nos 10 primeiros) | **cerca de 8 s** |
| Custo por consulta (estimativa) | cerca de US$ 0,11 | menos de US$ 0,01 | **cerca de US$ 0,05** (medido nos 10 primeiros) |

Na cascata, a DeepSeek resolveu sozinha 16 dos 30 casos (6 dos 10 primeiros e 10 dos 20 novos). Nos 20 novos, as 3 sem loja vieram com certeza baixa: a ferramenta avisou que não sabia.

**Custo total da solução (estimativa):**

- Variável: cerca de US$ 0,05 por consulta (IA + busca na web).
- Fixo: hospedagem na Vercel, plano Pro, US$ 20 por mês.
- Grátis: dados da Receita (BrasilAPI, CNPJ.ws e CNPJá) e mapa (OpenStreetMap).
- 1.000 consultas por mês: cerca de US$ 70.

## API para bancos

Um banco pode usar o mesmo servidor:

```
POST /api/identificar
{ "nome": "MP*CASADOPAODEQUEIJO", "cidade": "São Paulo" }
```

Resposta: loja, categoria, certeza, explicação, fontes e dados da Receita.

## Como rodar

1. Copie `.env.example` para `.env` e coloque as chaves da DeepSeek e do OpenRouter. O `.env` nunca vai para o GitHub.
2. Na Vercel, coloque as mesmas chaves em Settings > Environment Variables, com os nomes `DEEPSEEK_API_KEY` e `OPENROUTER_API_KEY`.
3. No computador: `npm install` e depois `npm run dev`.
4. Testes: `npm test`

## Simular banco

Na tela inicial tem a aba **Simular banco**. Ela mostra uma fatura de exemplo, como um banco mandaria para a nossa API: o nome estranho e o local onde a maquininha estava (endereço e coordenadas).

Com o local, o servidor:
1. Pede para a IA procurar a loja naquele endereço.
2. Acha no OpenStreetMap as coordenadas do endereço que está na Receita.
3. Mede a distância entre os dois pontos. Até 500 m, a certeza vira alta. Mais de 5 km, vira baixa.

A tela mostra um mapa do OpenStreetMap com o ponto da compra.

## Créditos

As ilustrações são do pacote **Financial Delight**, da Terry Mota (designer do time). Usadas com permissão da autora.

Mapas: © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Licença

O código usa a licença [PolyForm Noncommercial 1.0.0](LICENSE).

- Pode ler, rodar, testar e estudar o código.
- Pode usar para fins não comerciais, como estudo, pesquisa ou uso pessoal.
- Para uso comercial, por exemplo dentro de um banco ou de um produto pago, fale com o time.

## Apresentação (pitch)

Os slides do pitch do HackBrasil 2026 estão em PDF: [docs/pitch/merchant-match-pitch-slides.pdf](docs/pitch/merchant-match-pitch-slides.pdf).

## Time

Tercio Rodrigues Mota e Aline Costa.

## Páginas do site

- `/` página inicial para bancos (landing page).
- `/#/demo` a ferramenta funcionando: digitar o nome da fatura ou simular o banco.
- `/#/prototipos` os protótipos clicáveis (dentro do app do banco e dentro de um app de finanças).
