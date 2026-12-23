(function () {
  'use strict';

  const { STATS, TRANSFORMS, getTotalPoints, getPointsBreakdown, getDefaultDistribution, getTuffleTransforms, computeBuild } = FSCalc;

  const STAT_CLASSES = { kiMax: 'ki', kiDmg: 'ki', kiResistance: 'ki', meleeDmg: 'melee', meleeResistance: 'melee' };

  const I18N = {
    pt: {
      subtitle: 'Calculadora de Status',
      card1Title: '1. Raça',
      raceLabel: 'Escolha sua raça',
      selectDefault: '-- Selecione --',
      subraceCardTitle: '1.1 Subraça (Alien)',
      subraceLabel: 'Escolha a subraça alien',
      levelCardTitle: '2. Level',
      pointsCardTitle: '3. Distribua seus pontos',
      pointsInfo: 'Todos os status começam em <strong>0</strong>. No level 1 você tem <strong>2 pontos extras</strong> (level + 1). Escolha onde colocar cada ponto:',
      pointsRemaining: 'Pontos restantes: {n}',
      pointsExcess: 'Pontos excedidos: {n}',
      pointsOrigin: 'Origem dos pontos:',
      basePoints: 'Base (level + 1): {n}',
      bonus35: 'Bônus Level 35 (Namekian): +20',
      bonus100: 'Bônus Level 100 (Namekian): +20',
      transformCardTitle: '4. Transformação',
      transformLabel: 'Escolha sua transformação',
      transformNone: 'Nenhuma',
      transformSpecialNote: 'Lembrete: SSJG e Orange Namekian têm um pequeno ganho de status, mas têm uma passiva que dobra todos os atributos de combate e defesa.',
      capsulesCardTitle: '5. Cápsulas',
      capsulesBest: 'Melhores Acessórios + Power Capsule',
      capsulesBurning: 'Cápsula Burning Fighter',
      summaryCardTitle: '6. Resumo do cálculo',
      summaryNote: 'A Burning Fighter só vale com uma transformação: ela adiciona 10% do ganho da transformação a cada status.',
      summaryCaption: 'Origem de cada status final',
      summaryStat: 'Status',
      summaryRace: 'Raça',
      summaryPoints: 'Pontos',
      summaryAccessories: 'Acessórios',
      summaryTransform: 'Transformação',
      summaryBurning: 'Burning Fighter',
      summaryTotal: 'Total',
      summaryRounding: 'O total final é arredondado para baixo.',
      decreaseStat: 'Diminuir {stat}',
      increaseStat: 'Aumentar {stat}',
      stat_healthMax: 'Vida Máxima',
      stat_kiMax: 'Ki Máximo',
      stat_meleeDmg: 'Dano Corpo a Corpo',
      stat_kiDmg: 'Dano de Ki',
      stat_kiResistance: 'Resistência a Ki',
      stat_meleeResistance: 'Resistência Corpo a Corpo',
      stat_speed: 'Velocidade'
    },
    en: {
      subtitle: 'Status Calculator',
      card1Title: '1. Race',
      raceLabel: 'Choose your race',
      selectDefault: '-- Select --',
      subraceCardTitle: '1.1 Subrace (Alien)',
      subraceLabel: 'Choose the alien subrace',
      levelCardTitle: '2. Level',
      pointsCardTitle: '3. Distribute your points',
      pointsInfo: 'All stats start at <strong>0</strong>. At level 1 you have <strong>2 extra points</strong> (level + 1). Choose where to place each point:',
      pointsRemaining: 'Points remaining: {n}',
      pointsExcess: 'Points over limit: {n}',
      pointsOrigin: 'Points origin:',
      basePoints: 'Base (level + 1): {n}',
      bonus35: 'Level 35 Bonus (Namekian): +20',
      bonus100: 'Level 100 Bonus (Namekian): +20',
      transformCardTitle: '4. Transformation',
      transformLabel: 'Choose your transformation',
      transformNone: 'None',
      transformSpecialNote: 'Reminder: SSJG and Orange Namekian have a small stat gain, but they have a passive that doubles all combat and defense stats.',
      capsulesCardTitle: '5. Capsules',
      capsulesBest: 'Best Accessories + Power Capsule',
      capsulesBurning: 'Burning Fighter Capsule',
      summaryCardTitle: '6. Calculation Summary',
      summaryNote: 'Burning Fighter only applies with a transformation: it adds 10% of the transformation gain to each stat.',
      summaryCaption: 'Where each final stat comes from',
      summaryStat: 'Stat',
      summaryRace: 'Race',
      summaryPoints: 'Points',
      summaryAccessories: 'Accessories',
      summaryTransform: 'Transformation',
      summaryBurning: 'Burning Fighter',
      summaryTotal: 'Total',
      summaryRounding: 'The final total is rounded down.',
      decreaseStat: 'Decrease {stat}',
      increaseStat: 'Increase {stat}',
      stat_healthMax: 'Health Max',
      stat_kiMax: 'Ki Max',
      stat_meleeDmg: 'Melee Damage',
      stat_kiDmg: 'Ki Damage',
      stat_kiResistance: 'Ki Resistance',
      stat_meleeResistance: 'Melee Resistance',
      stat_speed: 'Speed'
    }
  };

  let currentLang = localStorage.getItem('lang') || 'pt';
  let distributedPoints = {};
  let lastPointsLevel = 0;

  function revealCard(el) {
    if (!el || !el.classList.contains('hidden')) return;
    el.classList.remove('hidden');
    el.classList.add('card-enter');
    el.addEventListener('animationend', () => el.classList.remove('card-enter'), { once: true });
  }
  function hideCard(el) {
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('card-enter');
  }
  function flashEl(el) {
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    el.addEventListener('animationend', () => el.classList.remove('flash'), { once: true });
  }

  function t(key, params) {
    let s = (I18N[currentLang] && I18N[currentLang][key]) || I18N.pt[key] || key;
    if (params) {
      for (const k in params) s = s.replace('{' + k + '}', params[k]);
    }
    return s;
  }

  function applyLanguage() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (el.tagName === 'OPTION') {
        el.textContent = val;
      } else if (val.includes('<')) {
        el.innerText = '';
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });
    document.documentElement.lang = currentLang === 'pt' ? 'pt-BR' : 'en';
    const btn = document.getElementById('langToggle');
    if (btn) btn.textContent = currentLang === 'pt' ? 'EN' : 'PT';
    update();
  }

  function toggleLang() {
    currentLang = currentLang === 'pt' ? 'en' : 'pt';
    localStorage.setItem('lang', currentLang);
    const race = document.getElementById('race').value;
    const level = parseInt(document.getElementById('level').value, 10) || 1;
    lastPointsLevel = race + '-' + level;
    buildPointsUI(race, level, true);
    applyLanguage();
  }

  function formatValue(value) {
    if (!Number.isFinite(value)) return String(value);
    if (Number.isInteger(value)) return String(value);
    return String(Math.round(value * 100) / 100);
  }

  function getTransforms(race) {
    return race === 'tuffle' ? getTuffleTransforms() : (TRANSFORMS[race] || []);
  }

  function updatePointsRemaining(total) {
    const sum = STATS.reduce((s, k) => s + (distributedPoints[k] || 0), 0);
    const el = document.getElementById('points-remaining');
    el.textContent = sum > total
      ? t('pointsExcess', {n: sum - total})
      : t('pointsRemaining', {n: total - sum});
    el.classList.toggle('warning', sum > total);
  }

  function buildPointsUI(race, level, preservePoints) {
    const total = getTotalPoints(race, level);
    const breakdown = getPointsBreakdown(race, level);
    const breakdownKey = race + '-' + level;
    if (!preservePoints) {
      if (lastPointsLevel !== breakdownKey) {
        lastPointsLevel = breakdownKey;
        distributedPoints = getDefaultDistribution(level);
      }
      const current = Object.values(distributedPoints).reduce((a, b) => a + b, 0);
      if (current !== total) {
        distributedPoints = getDefaultDistribution(level);
      }
    }
    const bdEl = document.getElementById('points-breakdown');
    const parts = [t('basePoints', {n: breakdown.base})];
    if (breakdown.level35) parts.push(t('bonus35'));
    if (breakdown.level100) parts.push(t('bonus100'));
    bdEl.innerHTML = '<span><strong>' + t('pointsOrigin') + '</strong></span>' + parts.map(p => '<span>' + p + '</span>').join(' · ');

    const container = document.getElementById('points-distribution');
    container.innerHTML = '';
    for (const stat of STATS) {
      const statName = t('stat_' + stat);
      const row = document.createElement('div');
      row.className = 'stat-input-row';

      const lbl = document.createElement('label');
      lbl.textContent = statName;
      lbl.htmlFor = 'points-' + stat;

      const inp = document.createElement('input');
      inp.type = 'number';
      inp.id = 'points-' + stat;
      inp.min = 0;
      inp.max = total;
      inp.value = distributedPoints[stat] || 0;
      inp.dataset.stat = stat;

      const btnMinus = document.createElement('button');
      btnMinus.type = 'button';
      btnMinus.className = 'btn';
      btnMinus.textContent = '−';
      btnMinus.dataset.stat = stat;
      btnMinus.setAttribute('aria-label', t('decreaseStat', {stat: statName}));
      btnMinus.title = t('decreaseStat', {stat: statName});

      const btnPlus = document.createElement('button');
      btnPlus.type = 'button';
      btnPlus.className = 'btn';
      btnPlus.textContent = '+';
      btnPlus.dataset.stat = stat;
      btnPlus.setAttribute('aria-label', t('increaseStat', {stat: statName}));
      btnPlus.title = t('increaseStat', {stat: statName});

      const updateBtns = () => {
        const val = parseInt(inp.value, 10) || 0;
        const used = STATS.reduce((s, k) => s + (k === stat ? val : (distributedPoints[k] || 0)), 0);
        btnMinus.disabled = val <= 0;
        btnPlus.disabled = used >= total;
      };
      const sync = () => {
        updatePointsRemaining(total);
        update();
      };
      inp.addEventListener('input', () => {
        let v = parseInt(inp.value, 10) || 0;
        v = Math.max(0, Math.min(total, v));
        inp.value = v;
        distributedPoints[stat] = v;
        updateBtns();
        sync();
      });
      btnMinus.addEventListener('click', () => {
        const v = Math.max(0, (distributedPoints[stat] || 0) - 1);
        distributedPoints[stat] = v;
        inp.value = v;
        updateBtns();
        sync();
      });
      btnPlus.addEventListener('click', () => {
        const used = STATS.reduce((s, k) => s + (distributedPoints[k] || 0), 0);
        if (used >= total) return;
        const v = (distributedPoints[stat] || 0) + 1;
        distributedPoints[stat] = v;
        inp.value = v;
        updateBtns();
        sync();
      });
      updateBtns();

      const finalSpan = document.createElement('span');
      finalSpan.className = 'stat-value final-value';
      finalSpan.id = 'final-' + stat;
      finalSpan.textContent = '0';
      finalSpan.style.minWidth = '3ch';
      finalSpan.style.textAlign = 'right';

      row.appendChild(lbl);
      row.appendChild(btnMinus);
      row.appendChild(inp);
      row.appendChild(btnPlus);
      row.appendChild(finalSpan);
      container.appendChild(row);
    }
    updatePointsRemaining(total);
  }

  function renderSummary(build) {
    const card = document.getElementById('summary-card');
    const race = document.getElementById('race').value;
    if (!race) {
      hideCard(card);
      return;
    }
    revealCard(card);

    const tbody = document.getElementById('summary-body');
    const stages = [
      build.raceBase,
      build.points,
      build.accessories,
      build.transform,
      build.burning
    ];
    const cells = [
      'final-raceBase',
      'final-points',
      'final-accessories',
      'final-transform',
      'final-burning'
    ];
    const labels = [
      t('summaryRace'),
      t('summaryPoints'),
      t('summaryAccessories'),
      t('summaryTransform'),
      t('summaryBurning')
    ];

    tbody.innerHTML = '';
    for (const stat of STATS) {
      const cls = STAT_CLASSES[stat] || '';
      const tr = document.createElement('tr');
      tr.setAttribute('role', 'row');

      const th = document.createElement('th');
      th.scope = 'row';
      th.setAttribute('role', 'rowheader');
      th.textContent = t('stat_' + stat);
      tr.appendChild(th);

      for (let i = 0; i < stages.length; i++) {
        const td = document.createElement('td');
        td.className = cls;
        td.id = cells[i] + '-' + stat;
        td.setAttribute('role', 'cell');
        td.dataset.label = labels[i];
        td.textContent = formatValue(stages[i][stat]);
        tr.appendChild(td);
      }

      const totalTd = document.createElement('td');
      totalTd.className = ('total ' + cls).trim();
      totalTd.id = 'summary-total-' + stat;
      totalTd.setAttribute('role', 'cell');
      totalTd.dataset.label = t('summaryTotal');
      totalTd.textContent = String(build.total[stat]);
      tr.appendChild(totalTd);

      tbody.appendChild(tr);
    }
  }

  function update() {
    const race = document.getElementById('race').value;
    const subrace = document.getElementById('subrace').value;
    const level = parseInt(document.getElementById('level').value, 10) || 1;
    const bestAccessories = document.getElementById('bestAccessories')?.checked;
    const burningFighter = document.getElementById('burningFighter')?.checked;

    const subraceCard = document.getElementById('subrace-card');
    if (race === 'alien') revealCard(subraceCard); else hideCard(subraceCard);
    document.getElementById('level-num').value = level;

    if (lastPointsLevel !== race + '-' + level) buildPointsUI(race, level);

    const transforms = getTransforms(race);
    const transformSelect = document.getElementById('transform');
    const transformCard = document.getElementById('transform-card');
    const currentValue = transformSelect.value;

    transformSelect.innerHTML = '';
    const noneOption = document.createElement('option');
    noneOption.value = 'none';
    noneOption.textContent = t('transformNone');
    transformSelect.appendChild(noneOption);

    const showTransformCard = !!race && race !== 'android' && race !== 'tuffle' && !(race === 'alien' && !subrace);
    if (!showTransformCard) {
      hideCard(transformCard);
    } else {
      revealCard(transformCard);
      for (const tr of transforms) {
        const option = document.createElement('option');
        option.value = tr.id;
        option.textContent = tr.name;
        transformSelect.appendChild(option);
      }
    }

    if (showTransformCard && transforms.some(tr => tr.id === currentValue)) {
      transformSelect.value = currentValue;
    } else {
      transformSelect.value = 'none';
    }

    const showNote = transformSelect.value === 'ssjg' || transformSelect.value === 'orange_namekian';
    document.getElementById('transform-note').classList.toggle('hidden', !showNote);

    const build = computeBuild({
      race,
      subrace: race === 'alien' ? subrace : null,
      level,
      points: distributedPoints,
      transformId: transformSelect.value,
      bestAccessories,
      burningFighter
    });

    for (const stat of STATS) {
      const el = document.getElementById('final-' + stat);
      if (el) {
        const next = String(build.total[stat]);
        const changed = el.textContent !== next;
        el.textContent = next;
        el.className = 'stat-value final-value ' + (STAT_CLASSES[stat] || '');
        if (changed) flashEl(el);
      }
    }

    renderSummary(build);
  }

  document.getElementById('langToggle').addEventListener('click', toggleLang);
  document.getElementById('race').addEventListener('change', () => {
    document.getElementById('subrace').value = '';
    lastPointsLevel = '';
    update();
  });
  document.getElementById('subrace').addEventListener('change', update);
  document.getElementById('level').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    document.getElementById('level-num').value = v;
    lastPointsLevel = '';
    update();
  });
  document.getElementById('level-num').addEventListener('input', (e) => {
    let v = parseInt(e.target.value, 10) || 1;
    v = Math.max(1, Math.min(320, v));
    document.getElementById('level').value = v;
    e.target.value = v;
    lastPointsLevel = '';
    update();
  });
  document.getElementById('transform').addEventListener('change', update);
  document.getElementById('bestAccessories').addEventListener('change', update);
  document.getElementById('burningFighter').addEventListener('change', update);

  applyLanguage();
})();
