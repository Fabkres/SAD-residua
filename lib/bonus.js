// Catálogo de bonificações e níveis do coletor.
// EXEMPLOS para o protótipo: os valores e as recompensas reais precisam ser definidos com a gestão
// (e, numa prefeitura, conferidos com o RH e a legislação). Edite esta lista à vontade.
export const BONIFICACOES = [
  { id: 'destaque', titulo: 'Destaque do mês no mural', descricao: 'Reconhecimento público da equipe', custo: 100 },
  { id: 'escala', titulo: 'Prioridade na escolha da escala', descricao: 'Escolhe o turno da semana seguinte antes dos demais', custo: 250 },
  { id: 'saida', titulo: 'Saída antecipada (2 horas)', descricao: 'Em dia combinado com a supervisão', custo: 400 },
  { id: 'folga', titulo: 'Um dia de folga extra', descricao: 'Agendado com a supervisão', custo: 800 },
];

export const NIVEIS = [
  { id: 'bronze', titulo: 'Bronze', minimo: 0 },
  { id: 'prata', titulo: 'Prata', minimo: 200 },
  { id: 'ouro', titulo: 'Ouro', minimo: 500 },
  { id: 'diamante', titulo: 'Diamante', minimo: 1000 },
];
