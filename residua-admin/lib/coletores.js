// Cadastro dos coletores do lado da gestão (como o RH teria).
// O tablet só envia o ID; o nome vem daqui e só aparece no detalhe da solicitação.
// Nomes FICTÍCIOS para o protótipo. "anterior" é um histórico de exemplo, somado aos registros reais do tablet.
export const COLETORES = {
  'COL-1042': { nome: 'Ana Paula Menezes', caminhao: 'Caminhão 01', desde: '2023-03', anterior: { registros: 0, comFoto: 0 }, bairro: 'Santa Maria' },
  'COL-1043': { nome: 'José Carlos Andrade', caminhao: 'Caminhão 02', desde: '2021-08', anterior: { registros: 68, comFoto: 62 }, bairro: 'Jabotiana' },
  'COL-1044': { nome: 'Marcos Vinícius Souza', caminhao: 'Caminhão 03', desde: '2019-02', anterior: { registros: 141, comFoto: 135 }, bairro: 'Farolândia' },
  'COL-1045': { nome: 'Rita de Cássia Lima', caminhao: 'Caminhão 01', desde: '2024-06', anterior: { registros: 37, comFoto: 30 }, bairro: 'Luzia' },
  'COL-1046': { nome: 'Edvaldo Santos Silva', caminhao: 'Caminhão 02', desde: '2025-10', anterior: { registros: 16, comFoto: 14 }, bairro: 'Santos Dumont' },
};
