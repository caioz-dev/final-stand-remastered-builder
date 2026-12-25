(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.FSCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STATS = ['healthMax', 'kiMax', 'meleeDmg', 'kiDmg', 'kiResistance', 'meleeResistance', 'speed'];

  const RACE_BONUS = {
    acrosian: { every: 2, stats: 'all' },
    namekian: { every: 2, stats: 'all' },
    android: { every: 1, stats: 'all' },
    bio_android: { every: 3, stats: 'all' },
    human: { every: 2, stats: 'all' },
    jiren: { every: 2, stats: 'all' },
    majin: { every: 2, stats: 'all' },
    saiyan: { every: 3, stats: 'all' },
    tuffle: { every: 2, stats: 'all' },
    alien: {
      appule: { perLevel: { meleeDmg: 0.75, meleeResistance: 0.25 }, every: 2 },
      beerus: { perLevel: { kiDmg: 0.75, kiResistance: 0.25 }, every: 2 },
      burter: { perLevel: { speed: 0.75, meleeDmg: 0.25 }, every: 2 },
      dodoria: { perLevel: { meleeResistance: 0.75, kiResistance: 0.75, meleeDmg: 0.25, kiDmg: 0.25 }, every: 2 },
      pikon: { perLevel: { kiMax: 0.75, speed: 0.25 }, every: 2 },
      worm: { base: 5, perLevel: {}, every: 0 }
    }
  };

  const TRANSFORMS = {
    acrosian: [
      { id: 'second_form', name: 'Second Form', kiDmg: 90, kiResistance: 34, meleeDmg: 45, meleeResistance: 34, speed: 45 },
      { id: 'third_form', name: 'Third Form', kiDmg: 165, kiResistance: 79, meleeDmg: 105, meleeResistance: 79, speed: 165 },
      { id: 'final_form', name: 'Final Form', kiDmg: 195, kiResistance: 113, meleeDmg: 195, meleeResistance: 113, speed: 195 },
      { id: 'chrome_form', name: 'Chrome Form', kiDmg: 0, kiResistance: 203, meleeDmg: 300, meleeResistance: 203, speed: 120 },
      { id: 'golden_form', name: 'Golden Form', kiDmg: 450, kiResistance: 281, meleeDmg: 375, meleeResistance: 281, speed: 375 }
    ],
    namekian: [
      { id: 'potential', name: 'Potential Unleashed', kiDmg: 113, kiResistance: 113, meleeDmg: 113, meleeResistance: 113, speed: 113 },
      { id: 'ultimate_namekian', name: 'Ultimate Namekian', kiDmg: 165, kiResistance: 165, meleeDmg: 165, meleeResistance: 165, speed: 165 },
      { id: 'orange_namekian', name: 'Orange Namekian', special: 'orange_namekian', addAfter: { kiDmg: 38, kiResistance: 38, meleeDmg: 38, meleeResistance: 38, speed: 38 } }
    ],
    alien: [
      { id: 'kaioken', name: 'Kaioken', multiplier: { kiDmg: 2.5, meleeDmg: 2.5, speed: 2.5 } },
      { id: 'potential', name: 'Potential Unleashed', kiDmg: 113, kiResistance: 113, meleeDmg: 113, meleeResistance: 113, speed: 113 },
      { id: 'mystic', name: 'Mystic', kiDmg: 195, kiResistance: 195, meleeDmg: 195, meleeResistance: 195, speed: 195 },
      { id: 'fear', name: 'Fear', kiDmg: 330, kiResistance: 150, meleeDmg: 330, meleeResistance: 330, speed: 330 }
    ],
    android: [],
    // As formas se acumulam no jogo (+75, +150 e +75): cada valor já inclui as anteriores
    bio_android: [
      { id: 'imperfect_form', name: 'Imperfect Form', kiDmg: 75, kiResistance: 75, meleeDmg: 75, meleeResistance: 75, speed: 75 },
      { id: 'semi_perfect_form', name: 'Semi-Perfect Form', kiDmg: 225, kiResistance: 225, meleeDmg: 225, meleeResistance: 225, speed: 225 },
      { id: 'perfect_form', name: 'Perfect Form', kiDmg: 300, kiResistance: 300, meleeDmg: 300, meleeResistance: 300, speed: 300 }
    ],
    human: [
      { id: 'kaioken', name: 'Kaioken', multiplier: { kiDmg: 2.5, meleeDmg: 2.5, speed: 2.5 } },
      { id: 'kaioken_x2', name: 'Kaioken x2', multiplier: { kiDmg: 4, meleeDmg: 4, speed: 4 } },
      { id: 'kaioken_x4', name: 'Kaioken x4', multiplier: { kiDmg: 7, meleeDmg: 7, speed: 7 } },
      { id: 'mystic', name: 'Mystic', kiDmg: 195, kiResistance: 195, meleeDmg: 195, meleeResistance: 195, speed: 195 },
      { id: 'mystic_kaioken', name: 'Mystic Kaioken', kiDmg: 390, kiResistance: 390, meleeDmg: 390, meleeResistance: 390, speed: 390 }
    ],
    jiren: [
      { id: 'emotion', name: 'Emotion', kiDmg: 30, kiResistance: 30, meleeDmg: 30, meleeResistance: 30, speed: 30 },
      { id: 'half_emotion', name: 'Half Emotion', kiDmg: 60, kiResistance: 60, meleeDmg: 60, meleeResistance: 60, speed: 60 },
      { id: 'full_emotion', name: 'Full Emotion', kiDmg: 150, kiResistance: 150, meleeDmg: 150, meleeResistance: 150, speed: 150 },
      { id: 'fear', name: 'Fear', kiDmg: 330, kiResistance: 150, meleeDmg: 330, meleeResistance: 330, speed: 330 }
    ],
    majin: [
      { id: 'purification', name: 'Purification', kiDmg: 120, kiResistance: 120, meleeDmg: 120, meleeResistance: 120, speed: 120 },
      { id: 'true_anger', name: 'True Anger', kiDmg: 338, kiResistance: 225, meleeDmg: 338, meleeResistance: 225, speed: 225 }
    ],
    saiyan: [
      { id: 'ssj', name: 'SSJ', kiDmg: 75, kiResistance: 75, meleeDmg: 75, meleeResistance: 75, speed: 75 },
      { id: 'ssj_grade2', name: 'SSJ Grade 2', kiDmg: 113, kiResistance: 113, meleeDmg: 113, meleeResistance: 113, speedMult: 1.5 },
      { id: 'ssj2', name: 'SSJ 2', kiDmg: 150, kiResistance: 150, meleeDmg: 150, meleeResistance: 150, speed: 150 },
      { id: 'ssj3', name: 'SSJ 3', kiDmg: 225, kiResistance: 225, meleeDmg: 225, meleeResistance: 225, speed: 225 },
      { id: 'lssj', name: 'LSSJ', kiDmg: 300, kiResistance: 300, meleeDmg: 300, meleeResistance: 300, speed: 300 },
      { id: 'ssjg', name: 'SSJG', special: 'ssjg', addAfter: { kiDmg: 8, kiResistance: 8, meleeDmg: 8, meleeResistance: 8, speed: 9 } }
    ],
    tuffle: []
  };

  function zeroStats() {
    const out = {};
    for (const s of STATS) out[s] = 0;
    return out;
  }

  function calcRaceStats(race, subrace, level) {
    const stats = zeroStats();

    if (race === 'alien' && subrace === 'worm') {
      for (const s of STATS) stats[s] = 5;
      return stats;
    }

    if (level === 1) {
      return stats;
    }

    if (race === 'alien' && subrace) {
      const alienData = RACE_BONUS.alien[subrace] || {};
      const perLevel = alienData.perLevel || {};
      const every = alienData.every || 0;
      const everyBonus = every > 0 ? Math.floor(level / every) : 0;

      for (const stat of STATS) {
        if (!perLevel[stat]) {
          stats[stat] += everyBonus;
        }
      }

      for (const [stat, val] of Object.entries(perLevel)) {
        stats[stat] += val * (level - 1);
      }

      return stats;
    }

    const config = RACE_BONUS[race];
    if (!config) return stats;

    const bonus = config.every === 1 ? level : Math.floor(level / config.every);
    for (const stat of STATS) stats[stat] += bonus;
    return stats;
  }

  function getTotalPoints(race, level) {
    let total = level + 1;
    if (race === 'namekian') {
      if (level >= 35) total += 20;
      if (level >= 100) total += 20;
    }
    return total;
  }

  function getPointsBreakdown(race, level) {
    const base = level + 1;
    let level35 = 0, level100 = 0;
    if (race === 'namekian') {
      if (level >= 35) level35 = 20;
      if (level >= 100) level100 = 20;
    }
    return { base, level35, level100, total: base + level35 + level100 };
  }

  function getDefaultDistribution() {
    return zeroStats();
  }

  function getTuffleTransforms() {
    const forbidden = [
      'ssjg',
      'orange_namekian',
      'golden_form',
      'purification',
      'true_anger',
      'imperfect_form',
      'semi_perfect_form',
      'perfect_form'
    ];

    const unique = {};

    for (const raceKey in TRANSFORMS) {
      for (const tr of TRANSFORMS[raceKey]) {
        if (forbidden.includes(tr.id)) continue;
        if (!unique[tr.id]) {
          unique[tr.id] = tr;
        }
      }
    }

    return Object.values(unique);
  }

  function applyTransform(stats, race, transformId) {
    const list = race === 'tuffle' ? getTuffleTransforms() : (TRANSFORMS[race] || []);
    const tr = list.find(x => x.id === transformId);

    if (!tr) return stats;

    const out = { ...stats };

    if (tr.special === 'orange_namekian' || tr.special === 'ssjg') {
      const statsToDouble = ['kiDmg', 'kiResistance', 'meleeDmg', 'meleeResistance'];

      for (const [stat, val] of Object.entries(tr.addAfter || {})) {
        out[stat] = (out[stat] || stats[stat]) + val;
      }

      for (const s of statsToDouble) {
        out[s] = (out[s] || stats[s]) * 2;
      }

      return out;
    }

    if (tr.multiplier) {
      for (const [stat, mult] of Object.entries(tr.multiplier)) {
        out[stat] = Math.round(stats[stat] * mult);
      }
    }

    for (const stat of ['kiDmg', 'kiResistance', 'meleeDmg', 'meleeResistance', 'speed']) {
      if (tr[stat] != null) out[stat] += tr[stat];
      if (tr.speedMult != null && stat === 'speed') {
        out[stat] = Math.round(stats[stat] * tr.speedMult);
      }
    }

    return out;
  }

  function roundStats(stats) {
    const out = {};
    for (const [k, v] of Object.entries(stats)) {
      out[k] = Math.floor(v);
    }
    return out;
  }

  function computeBuild(options) {
    const race = options.race || '';
    const subrace = options.subrace || null;
    const level = options.level || 1;
    const points = options.points || {};
    const transformId = options.transformId || 'none';
    const bestAccessories = !!options.bestAccessories;
    const burningFighter = !!options.burningFighter;

    const raceBase = calcRaceStats(race, race === 'alien' ? subrace : null, level);

    const pointStats = zeroStats();
    for (const s of STATS) pointStats[s] = points[s] || 0;

    const accessories = zeroStats();
    if (bestAccessories) {
      accessories.meleeDmg += 60;
      accessories.kiDmg += 10;
    }

    const base = {};
    for (const s of STATS) base[s] = raceBase[s] + pointStats[s] + accessories[s];

    const transform = zeroStats();
    if (transformId && transformId !== 'none') {
      const afterTransform = applyTransform(base, race, transformId);
      for (const s of STATS) transform[s] = afterTransform[s] - base[s];
    }

    const burning = zeroStats();
    if (transformId && transformId !== 'none' && burningFighter) {
      for (const s of STATS) burning[s] = transform[s] * 0.10;
    }

    const rawTotal = {};
    for (const s of STATS) rawTotal[s] = base[s] + transform[s] + burning[s];

    const total = roundStats(rawTotal);

    return { raceBase, points: pointStats, accessories, transform, burning, total };
  }

  return {
    STATS,
    RACE_BONUS,
    TRANSFORMS,
    calcRaceStats,
    getTotalPoints,
    getPointsBreakdown,
    getDefaultDistribution,
    getTuffleTransforms,
    applyTransform,
    roundStats,
    computeBuild
  };
});
