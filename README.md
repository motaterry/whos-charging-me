# Merchant Match API

[![Testes](https://github.com/motaterry/whos-charging-me/actions/workflows/testes.yml/badge.svg)](https://github.com/motaterry/whos-charging-me/actions/workflows/testes.yml)

Antes se chamava "Quem me cobrou?" (whos-charging-me). O endereço do site e do repositório continuam iguais.

Projeto do hackathon HackBrasil 2026.

**O problema:** a pessoa vê um nome estranho na fatura do cartão (ex.: `MP*CASADOPAODEQUEIJO`) e não sabe que compra é essa.

**A solução:** uma API para bancos (B2B). O banco manda o nome que aparece na fatura e, quando tiver, a cidade da compra. A API sugere qual é a loja, mostra as fontes e o quanto tem certeza, e sugere uma categoria. É uma sugestão, não uma confirmação: a API não decide se a compra é legítima nem se a pessoa deve contestar.

No site, a página `/#/demo` mostra a API funcionando: dá para digitar o nome ou simular o banco.

## Como funciona

1. **Limpar o nome.** Tiramos o prefixo da maquininha (ex.: `MP*` = Mercado Pago).
2. **Procurar na base de nomes já resolvidos.** Se o nome + a cidade já estiverem na base Merchant Match, a resposta sai na hora, sem IA (o CNPJ é conferido de novo na Receita). Hoje a base é uma semente no repositório, `data/nomes-conhecidos.json`, com 9 lojas dos testes reais (só empresas comuns: sem MEI, sem nome de pessoa, sem valor ou data da compra). Próximo passo: um banco de dados (Postgres) que cresce com cada nome confirmado.
3. **Achar a loja.** A IA procura na internet o nome + a cidade e tenta achar o CNPJ, em cascata: primeiro a DeepSeek, rápida e barata. Se a Receita não confirmar o CNPJ e a DeepSeek tiver trazido o site da loja, lemos a página inicial do site com o [Firecrawl](https://www.firecrawl.dev) e procuramos o CNPJ lá (o código acha o número, confere os dígitos e confere na Receita). Se ainda assim não houver CNPJ confirmado, ou se a certeza for baixa, o Claude (pelo OpenRouter) tenta de novo.
4. **Conferir na Receita.** Confirmamos o CNPJ em dados públicos da Receita Federal, nesta ordem: [BrasilAPI](https://brasilapi.com.br), CNPJ.ws e CNPJá (uma é reserva da outra, até 4 segundos cada). Depois comparamos a cidade da Receita com a cidade da compra.
5. **Mostrar o resultado.** Loja, categoria, fontes e grau de certeza (alta, média ou baixa). Para empresa comum, endereço e telefone da Receita. Para MEI, só os 2 primeiros nomes do dono, o bairro e a cidade.

O protótipo não usa nenhuma API do Google. O mapa usa o Nominatim (OpenStreetMap).

## Arquitetura

```
Banco (ou o site, na demo)
   │  POST /api/identificar  { nome, cidade, local? }
   ▼
Função na Vercel (api/identificar.js)
   ├─ lib/seguranca.js   método, chave opcional, limite por IP, validação da entrada
   ├─ lib/limpar-nome.js tira o prefixo da maquininha
   ├─ lib/base-nomes.js  nomes já resolvidos (data/nomes-conhecidos.json): se achar, responde sem IA
   ├─ lib/ia.js          DeepSeek com busca na web ─┐ cascata: o Claude (OpenRouter) só é chamado
   ├─ lib/firecrawl.js   CNPJ no site da loja       │ se a Receita não confirmar (nem pelo site da loja)
   │                                                │ ou se a confiança for baixa
   ├─ lib/receita.js     CNPJ em BrasilAPI → CNPJ.ws → CNPJá
   ├─ confiança final    calculada pelo código (Receita, cidade, distância)
   └─ lib/privacidade.js MEI: sem sobrenome, CPF, telefone ou rua
   ▼
Resposta: estabelecimento, categoria, confiança, explicação, fontes, dados públicos da Receita
```

- **Frontend:** React 19 + Vite 8, publicado como site estático na Vercel.
- **Backend:** funções serverless da Vercel (Node 22), sem banco de dados e sem estado entre consultas.
- **A IA sugere, o código decide a confiança.** A IA devolve um JSON; o código confere cada campo (CNPJ, links, categoria) e calcula a confiança final com dados da Receita.
- **Chaves** só em variáveis de ambiente da Vercel. Nenhuma chave no repositório.

## Segurança

| Risco | O que o código faz | Onde |
|---|---|---|
| Uso indevido da API | Chave de acesso opcional (`API_KEY`, cabeçalho `x-api-key`). O site da demo segue liberado pela origem. | `lib/seguranca.js` |
| Excesso de pedidos | Limite de 20 pedidos por minuto por IP (`LIMITE_POR_MINUTO`). Resposta 429 com `Retry-After`. | `lib/seguranca.js` |
| Entrada inválida | Nome até 120 caracteres, cidade até 80, sem caracteres de controle; latitude e longitude conferidas. | `lib/seguranca.js` |
| Prompt injection | Dados do cliente entram no prompt entre `<dados>` e `</dados>`, sem aspas, crases ou chaves, com a regra de tratar o bloco só como dado. | `api/identificar.js`, `api/contestar.js` |
| Resposta da IA fora do formato | CNPJ só com 14 dígitos, links só `http`/`https`, categoria só da lista. | `lib/seguranca.js`, `lib/categorias.js` |
| Vazamento de detalhe interno | Erro 502 com mensagem geral; o detalhe fica no log do servidor. | `api/*.js` |
| Dados pessoais de MEI | Sem sobrenome, CPF, telefone ou rua na resposta. | `lib/privacidade.js` |
| Cabeçalhos do site | `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`. | `vercel.json` |

O limite por IP fica na memória de cada função. É um freio simples para o protótipo; em produção, o limite deve ser global e por cliente (banco).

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
| `lib/seguranca.js` | Proteções da API: chave opcional, limite por IP, validação |
| `lib/categorias.js` | Lista de categorias, usada pela API e pela tela |
| `lib/privacidade.js` | Esconde dados pessoais de MEI |
| `api/contestar.js` | O servidor: monta o passo a passo do banco e o texto pronto |
| `lib/limpar-nome.js` | Tira o prefixo da maquininha |
| `lib/base-nomes.js` | Procura o nome na base de nomes já resolvidos (semente em `data/nomes-conhecidos.json`) |
| `lib/ia.js` | A IA em cascata: DeepSeek primeiro, Claude se precisar |
| `lib/firecrawl.js` | Lê a página inicial do site da loja e procura o CNPJ (passo opcional, com `FIRECRAWL_API_KEY`) |
| `lib/receita.js` | Confere o CNPJ em 3 fontes da Receita, uma de reserva da outra |

## Testes e custo

Testamos 30 nomes reais de faturas, de compras em Uberlândia. Nos 10 primeiros, a resposta certa veio do Pix no extrato, que mostra o nome oficial e o CNPJ da mesma loja. Nos outros 20, a pessoa dona da fatura conferiu cada loja. Detalhes em `hackbrasil/testes-30.md` (pasta do projeto).

| | Só Claude | Só DeepSeek | Cascata |
|---|---|---|---|
| Lojas certas | 25 de 30 | 5 de 10 (só nos 10 primeiros) | **25 de 30 (83%)** |
| Tempo médio | cerca de 11 s | 3,7 s (só nos 10 primeiros) | **cerca de 8 s** |
| Custo por consulta (estimativa) | cerca de US$ 0,11 | menos de US$ 0,01 | **cerca de US$ 0,05** (medido nos 10 primeiros) |

Na cascata, a DeepSeek resolveu sozinha 16 dos 30 casos (6 dos 10 primeiros e 10 dos 20 novos). Nos 20 novos, a certeza veio alta em 16 e baixa em 4. As 3 sem loja vieram com certeza baixa: a ferramenta avisou que não sabia. Nenhuma loja errada veio com certeza alta.

Os 5 erros foram casos sem loja encontrada, como um MEI que vende por maquininha e a filial de uma rede. Ponto a melhorar: no Skinão (bar e churrascaria), a marca veio certa, mas cada rodada indicou um CNPJ diferente.

A amostra é pequena e não tem marketplace, delivery, assinatura nem compra internacional. O resultado mostra o protótipo de hoje, não a precisão em produção.

**Custo total da solução (estimativa):**

- Variável: cerca de US$ 0,05 por consulta (IA + busca na web).
- Fixo: hospedagem na Vercel, plano Pro, US$ 20 por mês.
- Grátis: dados da Receita (BrasilAPI, CNPJ.ws e CNPJá) e mapa (OpenStreetMap).
- Firecrawl (leitura do site da loja): só quando a Receita não confirma o CNPJ da DeepSeek; custo ainda não medido nos testes.
- 1.000 consultas por mês: cerca de US$ 70.

## Privacidade (LGPD)

- A API não recebe nome, CPF, número do cartão, valor da compra nem histórico do cliente. Só o nome da fatura e a cidade (ou o endereço) da compra.
- MEI: mostramos só os 2 primeiros nomes do dono, o bairro e a cidade. Sem sobrenome, CPF, telefone ou rua.
- O Firecrawl recebe só o endereço do site da loja. Nenhum dado do cliente.
- A DeepSeek recebe só o nome da fatura, a maquininha e a cidade. Ela é uma empresa chinesa e guarda os dados na China. Isso é transferência internacional, que o banco avalia pela LGPD. Se o banco não aceitar, a cascata pode usar só o Claude ou outro fornecedor aprovado.

## Limites atuais do protótipo

- As fontes grátis de CNPJ aceitam poucas consultas (cerca de 3 a 5 por minuto). Em produção, será preciso uma fonte paga ou uma cópia própria da base da Receita.
- A chave de acesso é uma só e opcional, e o limite é por IP, na memória de cada função. Em produção: uma chave por banco e limite global por cliente.
- A resposta traz certeza, loja, CNPJ conferido e fontes. Os estados "identificado", "ambíguo" e "sem resultado" ainda não estão no código.
- A IA pode dar respostas diferentes em rodadas diferentes (caso Skinão).
- Não há SLA (acordo de tempo de resposta e tempo no ar). O código espera no máximo 55 segundos por IA.

## API para bancos

Um banco pode usar o mesmo servidor:

```
POST /api/identificar
{ "nome": "MP*CASADOPAODEQUEIJO", "cidade": "São Paulo" }
```

Resposta: loja, categoria, certeza, explicação, fontes e dados da Receita.

Se a variável `API_KEY` estiver configurada, envie o cabeçalho `x-api-key`.

| Código | Quando |
|---|---|
| 200 | Consulta feita |
| 400 | Entrada inválida (por exemplo, nome vazio ou com mais de 120 caracteres) |
| 401 | Chave de acesso ausente ou errada |
| 405 | Método diferente de POST |
| 429 | Limite de pedidos por minuto atingido |
| 502 | A IA ou a fonte de dados não respondeu |

## Como rodar

1. Copie `.env.example` para `.env` e coloque as chaves da DeepSeek e do OpenRouter. O `.env` nunca vai para o GitHub.
2. Na Vercel, coloque as mesmas chaves em Settings > Environment Variables, com os nomes `DEEPSEEK_API_KEY` e `OPENROUTER_API_KEY`.
3. No computador: `npm install` e depois `npm run dev`.
4. Testes: `npm test` (também rodam no GitHub a cada push e pull request).

## Simular banco

Na tela inicial tem a aba **Simular banco**. Ela mostra uma fatura de exemplo, como um banco mandaria para a nossa API: o nome estranho e o local onde a maquininha estava (endereço e coordenadas).

Com o local, o servidor:
1. Pede para a IA procurar a loja naquele endereço.
2. Acha no OpenStreetMap as coordenadas do endereço que está na Receita.
3. Mede a distância entre os dois pontos. Até 500 m, a certeza vira alta. Mais de 5 km, vira baixa.

A tela mostra um mapa do OpenStreetMap com o ponto da compra.

## Créditos

As ilustrações são do pacote **Financial Delight**, do Terry Mota (designer do time). Usadas com permissão do autor.

Mapas: © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Licença

O código usa a licença [PolyForm Noncommercial 1.0.0](LICENSE).

- Pode ler, rodar, testar e estudar o código.
- Pode usar para fins não comerciais, como estudo, pesquisa ou uso pessoal.
- Para uso comercial, por exemplo dentro de um banco ou de um produto pago, fale com o time.

## Apresentação (pitch)

Os slides do pitch do HackBrasil 2026 estão em PDF: [docs/pitch/merchant-match-pitch-slides.pdf](docs/pitch/merchant-match-pitch-slides.pdf).

A documentação do produto (visão, escopo, testes, LGPD, latência e limites do protótipo) também está em PDF: [docs/documentacao/merchant-match-api-documentacao.pdf](docs/documentacao/merchant-match-api-documentacao.pdf).

## Time

Tercio Rodrigues Mota e Aline Costa.

## Páginas do site

- `/` página inicial para bancos (landing page).
- `/#/demo` a ferramenta funcionando, na aba "Testar API": digite o nome da fatura e a cidade.
- `/#/demo/banco` a aba "Simular no banco": o protótipo clicável dentro do app de um banco, com dicas de onde tocar.
- Endereços antigos (`/#/prototipos...`) levam para `/#/demo/banco`.
- `/llms.txt` resumo do produto para assistentes de IA; `/sitemap.xml` e `/robots.txt` para buscadores.
