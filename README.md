# Residua: descrição do sistema web e do app do tablet

## Visão geral

O Residua é um sistema de apoio à decisão para a coleta de lixo urbano: ele prevê quanto lixo cada bairro vai gerar, recomenda quantos caminhões devem sair e por onde, e deixa a decisão final com o gestor.

O sistema tem dois módulos que compartilham o mesmo back-end e o mesmo banco de dados:

- **Painel web do gestor:** onde a prefeitura ou a concessionária planeja a coleta, acompanha a operação, consulta a previsão e analisa decisões com apoio de um assistente de IA.
- **App do coletor (tablet):** usado pelo coletor no caminhão para seguir a rota do dia e registrar a situação de cada lixeira, com foto e GPS.

Os registros feitos no tablet chegam ao painel durante a operação e entram na priorização dos bairros, fechando o ciclo entre o campo e o planejamento.

## Painel web do gestor

O painel é organizado em oito telas, acessadas pelo menu lateral. A tela central é o Planejamento da coleta, onde o sistema recomenda e o gestor decide.

### Planejamento da coleta

- **Semana à frente:** seletor com os sete dias seguintes, cada um com a demanda prevista em toneladas e o número de caminhões recomendado.
- **Recomendação do dia:** quantidade de caminhões recomendada, demanda prevista e faixa de variação (por exemplo, 338,8 t, entre 308,2 e 372,4 t).
- **Parâmetros da operação:** capacidade por viagem (t) e viagens por turno. Ao alterar esses valores, a recomendação é recalculada na hora.
- **Aprovação do plano:** o gestor informa quantos caminhões aprova e, se divergir da recomendação, registra o motivo (por exemplo, caminhão em manutenção).
- **Indicadores do dia:** demanda prevista, bairros em atenção (fora do padrão do dia), lixeiras cheias nos registros de campo e erro médio da previsão.
- **Frota do dia:** toneladas coletadas (estimadas) e caminhões em rota, concluídos e não iniciados. Para cada caminhão, mostra bairros atendidos, carga, paradas feitas, lixeiras cheias, horário do último registro e status. A tela se atualiza a cada 15 segundos.
- **Prioridade dos bairros:** lista dos bairros com a demanda prevista e a prioridade (Alta ou Normal).

### Dashboard

- **Resumo da semana:** demanda total, dia de pico, paradas improdutivas (percentual de lixeiras encontradas vazias) e erro da previsão.
- **Gráficos do dia:** demanda por bairro, situação das lixeiras (cheias, vazias, pendentes) e prioridade dos bairros.
- **Lixeiras vazias por bairro:** destaca os bairros com 50% ou mais de lixeiras vazias na visita, onde a rota desperdiça mais.
- **Demanda da semana:** toneladas e caminhões previstos para cada dia.
- **Assistente de análise:** o gestor faz perguntas em linguagem natural e a IA responde com os dados do sistema. Há perguntas sugeridas, como "Vale a pena instalar sensores?", "Qual o dia de maior demanda?", "Quais bairros devo priorizar hoje?" e "Como o evento de sábado afeta a coleta?".
- **Premissas de custo:** custo do sensor, instalação, mensalidade, vida útil, custo de uma parada e fração de paradas vazias evitadas sem sensor. O gestor pode editar esses valores, que alimentam a análise de sensores.
- **Fluxo de decisão:** com o botão "Gerar insights", o sistema monta pontos de decisão, cada um com situação, opções comparadas e recomendação. Exemplos: se vale instalar sensores (comparando sensores em todas as lixeiras, só nos bairros com mais lixeiras vazias ou nenhum sensor), como dimensionar a frota no dia de pico, como atender um evento e se a previsão é confiável para decidir.

### Previsão de demanda

- Para cada dia da semana, uma tabela por bairro com prioridade, toneladas previstas, faixa de confiança de 80% e variação em relação aos últimos sete dias.
- **Explicação da previsão:** ao selecionar um bairro, o painel mostra por que chegou àquele número (nível recente do bairro, efeito do dia da semana) e um gráfico com o histórico pesado e a previsão.
- Indica os motivos da prioridade, como a quantidade de lixeiras relatadas cheias pelos coletores.

### Rotas do dia

- Visão por caminhão ou por bairro.
- Indicadores: caminhões na rua, total de paradas, percentual de paradas já informadas e carga estimada (até 36 t por caminhão).
- Lista de caminhões com bairros, paradas, carga e andamento.
- Mapa da rota de cada caminhão, com a sequência das paradas numerada e a prioridade de cada lixeira, além da lista de paradas com horário e situação (vazia ou cheia).

### Monitoramento de campo

- Indicadores: total de registros, lixeiras cheias, registros com foto e registros localizados por GPS.
- **Últimos registros:** foto de cada lixeira com situação, código, bairro, horário, caminhão, origem (tablet ou GPS) e pontos gerados. Filtros por todas, cheias, vazias e sem foto.
- Resumo de lixeiras cheias por bairro.
- **Bonificações solicitadas:** pedidos de recompensa feitos pelos coletores. O gestor abre cada pedido, vê o saldo de pontos, a taxa de registros com foto, as fotos recentes e as bonificações anteriores do coletor, e aprova ou recusa.

### Desempenho preditivo

- Erro médio da previsão, comparado com uma referência simples (repetir a semana anterior), e a redução de erro obtida.
- Quantidade de registros de pesagem usados pelo modelo.
- Gráfico dos últimos 28 dias com a demanda realizada, a prevista e a da semana anterior.
- Efeito de cada dia da semana e de outros fatores, como feriados e o dia seguinte a um feriado.

### Importação de dados

- **Pesagens em CSV:** importação de arquivos com as colunas data, bairro e toneladas.
- **Pesagem individual:** cadastro de uma pesagem com validação antes de salvar.
- **Eventos:** cadastro de eventos (data, bairro, tipo e público estimado), que entram na previsão, e lista dos próximos eventos.

### Registro de decisões

- Histórico de todos os planos aprovados: dia do plano, data e hora da aprovação, caminhões recomendados, caminhões aprovados e motivo do ajuste.
- Indicadores de quantos planos seguiram a recomendação e quantos foram ajustados pelo gestor.

## App do coletor (tablet)

O app foi feito para ser usado com um toque, dentro do caminhão. Ele tem três partes: entrada, rota e perfil.

### Entrada

- O coletor entra com o seu ID de coletor (por exemplo, COL-1042) e, se quiser, informa como quer ser chamado.
- O apelido fica salvo só no tablet. O painel do gestor vê apenas o ID.

### Rota do dia

- **Mapa com a rota pelas ruas:** as paradas numeradas na ordem de coleta e a posição atual do caminhão, com zoom.
- **Progresso:** indica a parada atual e o total do dia (por exemplo, "Parada 1 de 12").
- **Próxima parada:** código da lixeira, bairro, prioridade e o motivo dela (por exemplo, "Volume dentro do normal para o dia"). Botões para navegar até a lixeira ou pular a parada.
- **Registro em um toque:** dois botões grandes, VAZIA (pouco lixo) e CHEIA (precisa coletar).
- **Status do aparelho:** indica se o GPS está ligado, com a precisão em metros, e se a câmera está pronta.
- **Próximas paradas:** lista das lixeiras seguintes, com bairro e prioridade.

### Registro com foto

- Ao marcar a situação, a câmera tira a foto da lixeira.
- A foto sai com um carimbo: situação, data, hora, coordenadas de GPS com a precisão, caminhão, código da lixeira e bairro.
- Cada registro com foto vale 10 pontos, e os últimos registros aparecem na tela da rota.

### Meu perfil e bonificações

- **Pontuação:** saldo de pontos, pontos ganhos no dia, registros do dia e percentual de registros com foto.
- **Nível:** o coletor sobe de nível conforme acumula pontos (por exemplo, de Bronze para Prata) e vê quanto falta para o próximo.
- **Regra de pontos:** 10 pontos por registro com foto. A mesma lixeira não pontua de novo em 30 minutos, o que evita registros repetidos.
- **Bonificações:** o coletor troca pontos por recompensas, que o gestor aprova no painel:

| Bonificação | Pontos |
| --- | --- |
| Destaque do mês no mural | 100 |
| Prioridade na escolha da escala | 250 |
| Saída antecipada (2 horas) | 400 |
| Um dia de folga extra | 800 |

- O perfil também mostra as solicitações feitas e os últimos registros do coletor.

## Como os dois módulos se integram

O tablet e o painel formam um ciclo: o dado de campo alimenta a previsão, a previsão gera a recomendação, e a decisão do gestor volta para o tablet como rota.

```mermaid
flowchart LR
    A["1. Coletor registra<br/>vazia ou cheia, com foto e GPS, no tablet"] --> B["2. Chega ao painel<br/>monitoramento de campo durante a operação"]
    B --> C["3. Previsão por bairro<br/>registros, pesagens, eventos e dia da semana"]
    C --> D["4. Recomendação<br/>quantos caminhões saem e a rota de cada um"]
    D --> E["5. Gestor decide<br/>aprova ou ajusta e registra o motivo"]
    E --> F["6. Rota no tablet<br/>paradas em ordem, com a prioridade"]
    F -->|ciclo diário| A
```

1. **Coletor registra:** vazia ou cheia, com foto e GPS, no tablet.
2. **Chega ao painel:** monitoramento de campo, durante a operação.
3. **Previsão por bairro:** registros, pesagens, eventos e dia da semana.
4. **Recomendação:** quantos caminhões saem e a rota de cada um.
5. **Gestor decide:** aprova ou ajusta e registra o motivo.
6. **Rota no tablet:** paradas em ordem, com a prioridade. O ciclo recomeça no dia seguinte.

A gamificação do app, com pontos e bonificações aprovadas pelo gestor, existe para manter esse ciclo abastecido de registros com foto. O registro de decisões guarda cada vez que o gestor seguiu ou ajustou a recomendação.

## Tecnologias utilizadas

| Parte | Tecnologia |
| --- | --- |
| Painel web do gestor | Node.js |
| App do coletor (tablet) | React Native |
| Back-end (compartilhado pelos dois módulos) | Python e Node.js |
| Banco de dados | Supabase |
| Assistente de IA | Python, com agentes que consultam o banco via MCP para responder perguntas, gerar dashboards e fazer previsões |

No Supabase ficam, entre outras, as tabelas de bairros, lixeiras, caminhões, coletores, pesagens, eventos, feriados, previsões, rotas, paradas, planos, registros de campo, bônus, resgates e saldo de pontos.

## Estrutura do repositório

| Pasta | O que é | Porta local |
| --- | --- | --- |
| `residua-admin` | Painel web do gestor (Next.js) | `http://localhost:3000` |
| `sad-residua` | App do coletor para tablet (React Native) | no tablet, via Expo Go ou emulador |

## Como testar

### Pré-requisitos

- Node.js 18 ou superior e npm
- Um projeto no Supabase com as tabelas do sistema
- Um tablet com o app Expo Go, na mesma rede Wi-Fi do computador, ou um emulador Android

### 1. Configurar o acesso ao Supabase

Em cada pasta (`residua-admin` e `sad-residua`), crie um arquivo `.env.local` com a URL e a chave do seu projeto Supabase. Os dois valores ficam em **Supabase → Project Settings → API**.

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA-CHAVE-ANON
```

### 2. Rodar o painel do gestor

```bash
cd residua-admin
npm install
npm run dev
```

Abra `http://localhost:3000`.

### 3. Rodar o app do coletor (React Native)

Em outro terminal:

```bash
cd sad-residua
npm install
npx expo start
```

O terminal mostra um QR code. Para abrir o app:

- **No tablet:** instale o app **Expo Go** (Android ou iPad), conecte o tablet na mesma rede Wi-Fi do computador e leia o QR code.
- **No emulador:** com o emulador Android aberto, pressione `a` no terminal (ou `i` para o simulador de iOS, no Mac).

Na primeira vez, permita o acesso à câmera e à localização, que o app usa para a foto e o GPS de cada registro.

### 4. Roteiro de teste

Siga estes passos com os dois apps abertos lado a lado.

1. **Entrar no app do coletor:** informe um ID de coletor (por exemplo, `COL-1042`) e, se quiser, um apelido.
2. **Registrar uma lixeira:** na tela de rota, toque em **CHEIA** na próxima parada e tire a foto. Confira o carimbo com data, hora, GPS, caminhão e lixeira, e os +10 pontos.
3. **Ver o registro chegar ao painel:** no painel, abra **Monitoramento de campo**. O registro aparece em "Últimos registros", com a foto.
4. **Aprovar um plano:** em **Planejamento da coleta**, escolha um dia, altere a capacidade por viagem e veja a recomendação mudar. Aprove um número diferente do recomendado e informe o motivo.
5. **Conferir o histórico:** em **Registro de decisões**, o plano aparece com o número recomendado, o aprovado e o motivo.
6. **Importar uma pesagem:** em **Importação de dados**, envie um CSV no formato abaixo ou cadastre uma pesagem avulsa. Cadastre também um evento.

   ```csv
   data,bairro,toneladas
   2026-12-12,Coroa do Meio,34.5
   ```

7. **Usar o assistente de IA:** no **Dashboard**, pergunte, por exemplo, "Vale a pena instalar sensores?". Ajuste as premissas de custo e pergunte de novo.
8. **Pedir e aprovar uma bonificação:** no app, abra **Meu perfil** e solicite uma bonificação (é preciso ter pontos suficientes). No painel, aprove ou recuse em **Monitoramento de campo → Bonificações solicitadas**.