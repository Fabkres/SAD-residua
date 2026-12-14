// Motor de análise do Dashboard.
// Não usa um modelo de linguagem: lê os dados do sistema (previsão, rotas, registros de campo,
// desempenho do modelo) e aplica regras para montar respostas, cenários e recomendações.
// Os valores de custo são PREMISSAS editáveis na tela: substitua por cotações reais.
import { previsao, rotas, relatos, qualidade, eventos, fmt, dataBR } from '@/lib/dados';

export const PREMISSAS_PADRAO = {
  custoSensor: 1200,     // R$ por sensor (estimativa a confirmar com fornecedor)
  instalacao: 250,       // R$ por sensor
  mensalidade: 25,       // R$ por sensor por mês (conectividade + plataforma)
  vidaUtil: 5,           // anos
  custoParada: 15,       // R$ por parada evitada (tempo de equipe + combustível)
  diasColeta: 312,       // dias de coleta por ano
  eficaciaApp: 0.5,      // parcela das paradas vazias que o app + previsão conseguem evitar sem sensor
};

const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const pctTxt = (v) => fmt(v * 100, 0) + '%';
const sem = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ---------------------------------------------------------------- números de base

export function base() {
  const hoje = previsao.dias[0];
  const paradas = rotas.rotas.flatMap((r) => r.paradas);
  const porBairro = {};
  for (const b of hoje.bairros) porBairro[b.bairro] = { bairro: b.bairro, prioridade: b.prioridade, previsto: b.previsto, motivos: b.motivos, paradas: 0, cheias: 0, vazias: 0 };
  for (const p of paradas) porBairro[p.bairro].paradas += 1;
  for (const r of relatos) porBairro[r.bairro][r.status === 'cheia' ? 'cheias' : 'vazias'] += 1;
  const lista = Object.values(porBairro).map((b) => ({ ...b, informadas: b.cheias + b.vazias, taxaVazia: b.cheias + b.vazias ? b.vazias / (b.cheias + b.vazias) : 0 }));
  const vazias = relatos.filter((r) => r.status === 'vazia').length;
  const semana = previsao.dias.reduce((s, d) => s + d.total, 0);
  const pico = previsao.dias.reduce((a, d) => (d.total > a.total ? d : a));
  return {
    hoje, paradas, lista, semana, pico,
    mediaDia: semana / previsao.dias.length,
    mediaCaminhoes: previsao.dias.reduce((s, d) => s + d.caminhoes, 0) / previsao.dias.length,
    taxaVazia: vazias / relatos.length, vazias, informadas: relatos.length,
  };
}

// ---------------------------------------------------------------- cenários de sensores

export function cenariosSensores(p = PREMISSAS_PADRAO) {
  const b = base();
  const totalParadas = b.paradas.length;
  const volateis = b.lista.filter((x) => x.informadas >= 3 && x.taxaVazia >= 0.5);
  const nVol = volateis.reduce((s, x) => s + x.paradas, 0);
  const vaziasVol = volateis.reduce((s, x) => s + x.taxaVazia * x.paradas, 0);
  const vaziasTotal = b.taxaVazia * totalParadas;

  const sensor = (n, vaziasDia) => {
    const investimento = n * (p.custoSensor + p.instalacao);
    const mensal = n * p.mensalidade * 12;
    const economia = vaziasDia * p.custoParada * p.diasColeta;
    const custoAnual = investimento / p.vidaUtil + mensal;
    const liquidoAno = economia - mensal;
    return { n, investimento, custoAnual, economia, saldo: economia - custoAnual, payback: liquidoAno > 0 ? investimento / liquidoAno : null };
  };
  const todos = { id: 'todos', titulo: 'Sensores em todas as lixeiras', ...sensor(totalParadas, vaziasTotal) };
  const parcial = { id: 'parcial', titulo: `Sensores só em ${volateis.length} bairros com mais lixeiras vazias`, bairros: volateis.map((x) => x.bairro), ...sensor(nVol, vaziasVol) };
  const econApp = vaziasTotal * p.eficaciaApp * p.custoParada * p.diasColeta;
  const app = { id: 'app', titulo: 'Sem sensores: previsão + registros do app', n: 0, investimento: 0, custoAnual: 0, economia: econApp, saldo: econApp, payback: 0 };
  const lista = [todos, parcial, app];
  const melhor = lista.reduce((a, c) => (c.saldo > a.saldo ? c : a));
  return { lista, melhor, vaziasTotal, totalParadas, volateis };
}

// ---------------------------------------------------------------- insights (fluxo de decisão)

export function gerarInsights(p = PREMISSAS_PADRAO) {
  const b = base();
  const cen = cenariosSensores(p);
  const criticos = b.lista.filter((x) => x.prioridade === 'alta').sort((a, c) => c.cheias / Math.max(c.informadas, 1) - a.cheias / Math.max(a.informadas, 1));
  const evento = eventos[0];
  const diaEvento = evento && previsao.dias.find((d) => d.data === evento.data);
  const bEvento = diaEvento && diaEvento.bairros.find((x) => x.bairro === evento.bairro);
  const acimaPico = (b.pico.total / b.mediaDia - 1) * 100;
  const out = [];

  out.push({
    id: 'sensores', categoria: 'Investimento', titulo: 'Vale a pena instalar sensores nas lixeiras?',
    evidencia: [
      `${pctTxt(b.taxaVazia)} das lixeiras visitadas hoje estavam vazias (${b.vazias} de ${b.informadas} registros).`,
      `Projetando para as ${cen.totalParadas} paradas do dia, são cerca de ${fmt(cen.vaziasTotal, 0)} paradas improdutivas por dia.`,
    ],
    opcoes: cen.lista.map((c) => ({
      titulo: c.titulo,
      linhas: [
        ['Sensores', c.n ? c.n.toLocaleString('pt-BR') : '—'],
        ['Investimento inicial', c.investimento ? brl(c.investimento) : 'R$ 0'],
        ['Custo anual', c.custoAnual ? brl(c.custoAnual) : 'R$ 0'],
        ['Economia anual', brl(c.economia)],
        ['Saldo anual', brl(c.saldo)],
        ['Retorno', c.id === 'app' ? 'imediato' : c.payback ? `${fmt(c.payback, 1)} anos` : 'não se paga'],
      ],
      destaque: c === cen.melhor,
    })),
    recomendacao: cen.melhor.id === 'app'
      ? `Com as premissas atuais, sensores não se pagam: a melhor opção é usar a previsão e os registros do app para pular paradas vazias (saldo de ${brl(cen.melhor.saldo)}/ano). Reavalie se o custo do sensor cair ou o custo por parada subir.`
      : `Melhor saldo: ${cen.melhor.titulo.toLowerCase()} (${brl(cen.melhor.saldo)}/ano, retorno em ${fmt(cen.melhor.payback, 1)} anos). Comece por um piloto antes de expandir.`,
  });

  out.push({
    id: 'pico', categoria: 'Frota', titulo: `Pico de demanda: ${b.pico.dia_semana}, ${dataBR(b.pico.data)}`,
    evidencia: [
      `Previsão de ${fmt(b.pico.total)} t, ${fmt(acimaPico, 0)}% acima da média da semana (${fmt(b.mediaDia)} t).`,
      `Exige ${b.pico.caminhoes} caminhões, contra média de ${fmt(b.mediaCaminhoes, 1)} na semana.`,
    ],
    opcoes: [
      { titulo: 'Frota reserva no dia de pico', linhas: [['Impacto', 'cobre 100% da demanda'], ['Custo', 'diárias de caminhões extras'], ['Esforço', 'baixo']] },
      { titulo: 'Turno extra na véspera', linhas: [['Impacto', 'reduz o acúmulo do fim de semana'], ['Custo', 'hora extra da equipe'], ['Esforço', 'médio']] },
      { titulo: 'Manter a frota média', linhas: [['Impacto', `${b.pico.caminhoes - Math.round(b.mediaCaminhoes)} caminhões a menos que o necessário`], ['Custo', 'sem custo extra'], ['Risco', 'lixeiras transbordando']] },
    ].map((o, k) => ({ ...o, destaque: k === 0 })),
    recomendacao: `Programar ${b.pico.caminhoes} caminhões para ${b.pico.dia_semana}, usando reserva ou terceirizados só nesse dia.`,
  });

  if (criticos.length) out.push({
    id: 'criticos', categoria: 'Operação', titulo: 'Bairros com lixeiras cheias acima do normal',
    evidencia: criticos.slice(0, 3).map((x) => `${x.bairro}: ${x.cheias} de ${x.informadas} lixeiras cheias hoje · ${fmt(x.previsto)} t previstas.`),
    opcoes: [
      { titulo: 'Priorizar no início das rotas', linhas: [['Impacto', 'reduz transbordo hoje'], ['Custo', 'nenhum'], ['Esforço', 'baixo']] },
      { titulo: 'Aumentar a frequência de coleta', linhas: [['Impacto', 'resolve a causa'], ['Custo', 'mais horas de caminhão'], ['Esforço', 'médio']] },
      { titulo: 'Lixeiras de maior capacidade', linhas: [['Impacto', 'menos visitas por semana'], ['Custo', 'compra de equipamentos'], ['Esforço', 'alto']] },
    ].map((o, k) => ({ ...o, destaque: k === 0 })),
    recomendacao: `Colocar ${criticos.slice(0, 2).map((x) => x.bairro).join(' e ')} no início das rotas hoje e acompanhar por 2 semanas antes de mudar a frequência.`,
  });

  if (bEvento) out.push({
    id: 'evento', categoria: 'Eventos', titulo: `${evento.tipo} · ${evento.bairro}, ${dataBR(evento.data)}`,
    evidencia: [
      `Público estimado de ${Number(evento.publico_estimado).toLocaleString('pt-BR')} pessoas.`,
      `Previsão para ${evento.bairro} no dia: ${fmt(bEvento.previsto)} t (${bEvento.variacao_pct > 0 ? '+' : ''}${fmt(bEvento.variacao_pct, 0)}% sobre o normal).`,
    ],
    opcoes: [
      { titulo: 'Caminhão dedicado ao evento', linhas: [['Impacto', 'atende o pico local'], ['Custo', '1 caminhão no turno'], ['Esforço', 'baixo']] },
      { titulo: 'Contêineres temporários', linhas: [['Impacto', 'evita lixo na rua'], ['Custo', 'aluguel de contêineres'], ['Esforço', 'médio']] },
      { titulo: 'Coleta na madrugada seguinte', linhas: [['Impacto', 'limpa antes do movimento'], ['Custo', 'adicional noturno'], ['Esforço', 'médio']] },
    ].map((o, k) => ({ ...o, destaque: k === 0 })),
    recomendacao: 'Reservar um caminhão para o bairro do evento e programar uma passada na madrugada seguinte.',
  });

  out.push({
    id: 'previsao', categoria: 'Dados', titulo: 'A previsão é confiável para decidir?',
    evidencia: [
      `Erro médio de ${fmt(qualidade.mape_modelo)}%, contra ${fmt(qualidade.mape_baseline)}% de repetir a semana anterior.`,
      `Base de ${previsao.linhas_treino.toLocaleString('pt-BR')} registros de pesagem.`,
    ],
    opcoes: [
      { titulo: 'Usar a previsão para dimensionar a frota', linhas: [['Impacto', 'frota ajustada ao dia'], ['Risco', `erro médio de ${fmt(qualidade.mape_modelo)}%`]] },
      { titulo: 'Integrar pesagens do aterro todo dia', linhas: [['Impacto', 'modelo se ajusta mais rápido'], ['Esforço', 'integração com a balança']] },
      { titulo: 'Revisar o modelo todo mês', linhas: [['Impacto', 'detecta mudanças de padrão'], ['Esforço', 'baixo']] },
    ].map((o, k) => ({ ...o, destaque: k === 1 })),
    recomendacao: 'Usar a previsão no planejamento diário e integrar as pesagens reais do aterro para manter o erro baixo.',
  });

  return out;
}

// ---------------------------------------------------------------- perguntas livres

export const SUGESTOES = [
  'Vale a pena instalar sensores?',
  'Qual o dia de maior demanda?',
  'Quais bairros devo priorizar hoje?',
  'Como o evento de sábado afeta a coleta?',
  'A previsão é confiável?',
  'Quantas paradas foram improdutivas?',
];

export function responder(pergunta, p = PREMISSAS_PADRAO) {
  const q = sem(pergunta);
  const b = base();
  const bairro = b.lista.find((x) => q.includes(sem(x.bairro)));

  if (bairro) {
    const d7 = previsao.dias.map((d) => `${d.dia_semana} ${dataBR(d.data)}: ${fmt(d.bairros.find((x) => x.bairro === bairro.bairro).previsto)} t`);
    return { texto: `${bairro.bairro} tem prioridade ${bairro.prioridade} hoje, com ${fmt(bairro.previsto)} t previstas e ${bairro.paradas} lixeiras na rota. ${bairro.informadas ? `${bairro.cheias} de ${bairro.informadas} lixeiras informadas estavam cheias.` : 'Ainda não há registros de campo hoje.'}`, itens: d7 };
  }
  if (/sensor|iot|custo|investi|vale a pena/.test(q)) {
    const c = cenariosSensores(p);
    return {
      texto: `Hoje ${pctTxt(b.taxaVazia)} das lixeiras visitadas estavam vazias. Comparando os três cenários com as premissas de custo desta tela, o melhor saldo é: ${c.melhor.titulo.toLowerCase()} (${brl(c.melhor.saldo)}/ano).`,
      itens: c.lista.map((x) => `${x.titulo}: investimento ${brl(x.investimento)}, saldo ${brl(x.saldo)}/ano${x.id !== 'app' ? `, retorno ${x.payback ? fmt(x.payback, 1) + ' anos' : 'não se paga'}` : ''}`),
    };
  }
  if (/pico|maior|segunda|frota|caminh/.test(q)) {
    return { texto: `O pico da semana é ${b.pico.dia_semana}, ${dataBR(b.pico.data)}: ${fmt(b.pico.total)} t e ${b.pico.caminhoes} caminhões recomendados.`, itens: previsao.dias.map((d) => `${d.dia_semana} ${dataBR(d.data)}: ${fmt(d.total)} t · ${d.caminhoes} caminhões`) };
  }
  if (/prioriz|critic|bairro|atencao/.test(q)) {
    const alta = b.lista.filter((x) => x.prioridade === 'alta');
    return { texto: alta.length ? `${alta.length} bairros estão com prioridade alta hoje:` : 'Nenhum bairro está fora do normal hoje.', itens: alta.map((x) => `${x.bairro}: ${x.motivos.join(' · ')}`) };
  }
  if (/evento|show|atalaia|sabado/.test(q)) {
    const ev = eventos[0];
    if (!ev) return { texto: 'Não há eventos registrados para os próximos dias.' };
    const d = previsao.dias.find((x) => x.data === ev.data);
    const be = d && d.bairros.find((x) => x.bairro === ev.bairro);
    return { texto: `${ev.tipo} em ${ev.bairro} no dia ${dataBR(ev.data)}, com ${Number(ev.publico_estimado).toLocaleString('pt-BR')} pessoas. ${be ? `A previsão do bairro sobe para ${fmt(be.previsto)} t, ${fmt(be.variacao_pct, 0)}% acima do normal.` : ''} Recomendo um caminhão dedicado e coleta na madrugada seguinte.` };
  }
  if (/confi|erro|precis|modelo|acert/.test(q)) {
    return { texto: `Nos últimos ${qualidade.dias_teste} dias, a previsão errou em média ${fmt(qualidade.mape_modelo)}% (${fmt(qualidade.mae_modelo, 2)} t por bairro e dia). Repetir a semana anterior erraria ${fmt(qualidade.mape_baseline)}%, então a previsão reduz o erro em ${fmt(qualidade.reducao_erro_pct, 0)}%.` };
  }
  if (/vazi|improdut|desperd/.test(q)) {
    const top = [...b.lista].filter((x) => x.informadas >= 3).sort((a, c) => c.taxaVazia - a.taxaVazia).slice(0, 4);
    return { texto: `${b.vazias} de ${b.informadas} lixeiras visitadas hoje estavam vazias (${pctTxt(b.taxaVazia)}). Bairros com mais paradas improdutivas:`, itens: top.map((x) => `${x.bairro}: ${x.vazias} de ${x.informadas} vazias (${pctTxt(x.taxaVazia)})`) };
  }
  return {
    texto: 'Consigo analisar a demanda, a frota, os bairros, os eventos, a confiabilidade da previsão e o custo de sensores. Tente uma destas perguntas ou cite um bairro pelo nome.',
    itens: SUGESTOES,
  };
}
