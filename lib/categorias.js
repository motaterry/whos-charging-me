// Categorias de compra. Usadas pela API (no pedido à IA e na conferência da resposta)
// e pela tela de resultado (src/telas/Resultado.jsx). Uma lista só para os dois lados.
export const CATEGORIAS = [
  "Alimentação", "Mercado", "Transporte", "Saúde e farmácia", "Compras",
  "Assinaturas e serviços digitais", "Lazer", "Educação", "Casa", "Outros",
];

// Se a IA devolver uma categoria fora da lista, usa "Outros".
export function categoriaValida(valor) {
  return CATEGORIAS.includes(valor) ? valor : "Outros";
}
