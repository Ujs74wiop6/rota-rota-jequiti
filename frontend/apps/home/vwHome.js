const modulos = [
  ['Pastos', '/pasto', '/apps/pasto/pasto.html'],
  ['Piquetes', '/piquete', '/apps/piquete/piquete.html'],
  ['Animais', '/animal', '/apps/animal/animal.html'],
  ['Alocações', '/alocado', '/apps/alocado/alocado.html'],
];

function hoje() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function situacao(alocacao, dataHoje) {
  if (alocacao.datainicio > dataHoje) return 'agendada';
  if (alocacao.datafinal && alocacao.datafinal <= dataHoje) return 'concluida';
  return 'andamento';
}

function desenharPizza(alocacoes, dataHoje) {
  const pizza = document.getElementById('pizza');
  const legenda = document.getElementById('legenda');
  const total = alocacoes.length;

  if (total === 0) {
    pizza.style.background = 'var(--cinza)';
    legenda.innerHTML = '<li>Nenhuma alocação cadastrada.</li>';
    return;
  }

  const andamento = alocacoes.filter((a) => situacao(a, dataHoje) === 'andamento').length;
  const agendadas = alocacoes.filter((a) => situacao(a, dataHoje) === 'agendada').length;
  const concluidas = total - andamento - agendadas;

  const pctAndamento = Math.round((andamento / total) * 100);
  const pctAgendadas = Math.round((agendadas / total) * 100);
  const pctConcluidas = 100 - pctAndamento - pctAgendadas;

  const fimAndamento = (andamento / total) * 100;
  const fimAgendadas = fimAndamento + (agendadas / total) * 100;

  pizza.style.background =
    `conic-gradient(var(--destaque) 0% ${fimAndamento}%, ` +
    `var(--agendada) ${fimAndamento}% ${fimAgendadas}%, ` +
    `var(--cinza) ${fimAgendadas}% 100%)`;

  legenda.innerHTML = `
    <li><span class="cor" style="background: var(--destaque)"></span>Em andamento: <strong>${andamento}</strong> (${pctAndamento}%)</li>
    <li><span class="cor" style="background: var(--agendada)"></span>Agendadas: <strong>${agendadas}</strong> (${pctAgendadas}%)</li>
    <li><span class="cor" style="background: var(--cinza)"></span>Concluídas: <strong>${concluidas}</strong> (${pctConcluidas}%)</li>`;
}

// KPIs calculados a partir das listas que a home já busca
function desenharKpis(pastos, piquetes, animais, alocacoes, dataHoje) {
  const ativas = alocacoes.filter((a) => situacao(a, dataHoje) === 'andamento');
  const animaisAlocados = new Set(ativas.map((a) => a.animalidifk));
  const piquetesOcupados = new Set(ativas.map((a) => a.piqueteidfk));

  const area = pastos.reduce((soma, p) => soma + p.areatotal, 0);
  const qtdOcupados = piquetes.filter((p) => piquetesOcupados.has(p.piqueteid)).length;
  const qtdAlocados = animais.filter((a) => animaisAlocados.has(a.animalid)).length;

  const kpis = [
    [area.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + ' ha', 'Área total de pastos'],
    [`${qtdOcupados} de ${piquetes.length}`, 'Piquetes ocupados'],
    [qtdAlocados, 'Animais em piquetes agora'],
    [animais.length - qtdAlocados, 'Animais sem piquete agora'],
  ];

  document.getElementById('kpis').innerHTML = kpis
    .map(([valor, rotulo]) => `<div class="kpi">
      <div class="kpi-valor">${valor}</div><div class="kpi-rotulo">${rotulo}</div></div>`)
    .join('');
}

async function carregarHome() {
  const caixa = document.getElementById('cartoes');
  caixa.innerHTML = modulos
    .map(([nome, , url], i) => `<a class="cartao" href="${url}">
      <div class="numero" id="qtd${i}">…</div><div>${nome}</div></a>`)
    .join('');
  try {
    const listas = await Promise.all(modulos.map(([, rota]) => apiFetch(rota)));
    listas.forEach((lista, i) => {
      document.getElementById('qtd' + i).textContent = lista.length;
    });
    const [pastos, piquetes, animais, alocacoes] = listas;
    const dataHoje = hoje();
    desenharPizza(alocacoes, dataHoje);
    desenharKpis(pastos, piquetes, animais, alocacoes, dataHoje);
  } catch (e) {
    const aviso = document.getElementById('aviso');
    aviso.textContent = e.message;
    aviso.hidden = false;
  }
}

if (Auth.token()) carregarHome();