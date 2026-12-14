# residua · painel do administrador (Next.js)

Todas as telas do administrador do SAD de coleta de resíduos de Aracaju (SE), para rodar no localhost.

Fontes: Plus Jakarta Sans (texto) e JetBrains Mono (números), via Google Fonts.

## Como rodar

Precisa do **Node.js 18.18 ou mais novo** (recomendado: 20 ou 22). Veja com `node -v`.

```bash
cd residua-admin
npm install
npm run dev
```

Abra **http://localhost:3000**.


## Dados do coletor (tablet)

O app do coletor é um **projeto separado** (`residua-coletor`). Este painel é quem guarda os dados:
o coletor busca a rota em `/api/rota` e envia cada registro (status, foto, GPS, data e hora) para
`/api/relatos`. Tudo pela sua rede local, **sem servidor hospedado na internet**.

- Os registros aparecem em **Monitoramento de campo** (atualiza a cada 15 s) e em **Rotas do dia**.
- Ficam salvos em `dados-app/` (fotos em `dados-app/fotos/`). Apague essa pasta para zerar.
- **Frota do dia** (tela Planejamento da coleta): por caminhão, toneladas coletadas (estimadas pelas lixeiras já informadas), paradas, lixeiras cheias, último registro e status.
- **Bonificações solicitadas** (tela Monitoramento de campo): o gestor aprova ou recusa. Catálogo em `lib/bonus.js`.
- O coletor usa o número de caminhões **recomendado**; a aprovação feita no painel fica só no navegador do computador.

## As telas do painel

| Endereço | Tela | Para que serve |
|---|---|---|
| `/dashboard` | Dashboard | Gráficos de rosca (demanda por bairro, situação das lixeiras, prioridades), lixeiras vazias por bairro, demanda da semana, **assistente de análise** (perguntas livres) e **Gerar insights** (fluxo de decisão com situação → opções → recomendação, incluindo custo × retorno de sensores) |
| `/` | Planejamento da coleta | Recomendação de caminhões, bairros em atenção, **Aprovar plano** (pede motivo se o gestor mudar o número) |
| `/previsao` | Previsão de demanda | Toneladas previstas por bairro e dia, faixa de 80%, "por que essa previsão?" e gráfico |
| `/rotas` | Rotas do dia (por caminhão ou por bairro) | Paradas de cada caminhão, andamento e mapa esquemático. Redivide as paradas quando o gestor aprova outro número de caminhões |
| `/relatos` | Monitoramento de campo | O que os motoristas informaram (cheia/vazia, foto, GPS) e pontos por caminhão |
| `/modelo` | Desempenho preditivo | Erro do modelo contra a regra "repetir a semana passada" e efeitos aprendidos |
| `/dados` | Importação de dados | Envio de CSV de pesagens, pesagem avulsa e eventos (com validação) |
| `/decisoes` | Registro de decisões | Recomendado × aprovado, com o motivo de cada ajuste |

O dia escolhido nas abas vale para todas as telas.

## De onde vêm os números

Os arquivos em `data/` foram exportados do modelo de previsão em Python
(projeto `residua`, script `exportar_para_next.py`). Os números são coerentes
entre as telas, mas **são simulados**: nomes de bairros reais, população,
toneladas, lixeiras e relatos de exemplo.

## O que estas telas ainda NÃO fazem

- **Não têm back-end.** Nada é salvo no servidor e o modelo não é re-treinado.
  A tela "Importar dados" só confere os arquivos.
- **As decisões aprovadas ficam salvas só no navegador** (localStorage).
  Botão "Restaurar exemplo" no histórico volta ao início.
- **As fotos são do Unsplash** (Licença Unsplash, uso gratuito; lista e autores em `lib/imagens.js`). Elas carregam da internet; sem conexão aparece um quadro neutro.
- **O mapa de rotas é esquemático** (SVG com latitude e longitude), não um mapa de ruas.
- **A rota não é otimizada:** bairros por prioridade e, dentro do bairro, a lixeira mais próxima.

Próximo passo: ligar estas telas à API (trocar os imports de `lib/dados.js` por `fetch`).

## Estrutura

```
app/                páginas (uma pasta por tela) e estilos globais
components/         menu lateral, abas dos dias, gráfico em SVG, estado do plano
lib/dados.js        leitura dos dados de exemplo e formatação de números
data/               JSON exportado do modelo
```

## Sobre o assistente e os insights

O assistente **não usa um modelo de IA**. Ele lê os dados do sistema e aplica regras
(`lib/insights.js`) para responder e montar o fluxo de decisão. As respostas mudam
quando os dados mudam, mas ele só entende os assuntos programados: demanda, frota,
bairros, eventos, desempenho da previsão, paradas vazias e sensores.

A análise de sensores depende das **premissas de custo** da tela (sensor, instalação,
mensalidade, vida útil, custo por parada). Os valores iniciais são estimativas sem
fonte: troque por cotações reais antes de apresentar qualquer conclusão sobre sensores.
