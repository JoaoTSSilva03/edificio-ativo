// Calcula o valor da quota de uma fracção
// com base no valor base mensal do condomínio e na permilagem
//
// Fórmula: quota = valor_base_mensal × (permilagem / 1000)
//
// Exemplo:
//   Valor base mensal do condomínio: 500€
//   Permilagem da fracção: 150 (de 1000)
//   Quota = 500 × (150 / 1000) = 75€
//
const calcularQuota = (valorBaseMensal, permilagem) => {
  const valor = parseFloat(valorBaseMensal) * (parseFloat(permilagem) / 1000);
  // Arredondar a 2 casas decimais
  return Math.round(valor * 100) / 100;
};

module.exports = calcularQuota;
