// Link catalogue and parameters (docs/design/LIENS.md). Texts are checked in texts.js.

function checkConfig(config, errors) {
  const { linksPerCreature, startLevel, maxLevel, minValue, maxValue, xpToNext, battleXp, regenerationInterval } = config;
  if (!Number.isInteger(regenerationInterval) || regenerationInterval < 1) errors.push(`liens : regenerationInterval invalide (${regenerationInterval})`);
  if (!Number.isInteger(linksPerCreature) || linksPerCreature < 1) errors.push(`liens : linksPerCreature invalide (${linksPerCreature})`);
  if (!Number.isInteger(startLevel) || startLevel < 1 || startLevel > maxLevel) errors.push(`liens : startLevel ${startLevel} hors de 1-${maxLevel}`);
  if (!(minValue > 0 && minValue <= maxValue)) errors.push(`liens : bornes ${minValue}-${maxValue} % invalides`);
  if (xpToNext.length !== maxLevel - 1) errors.push(`liens : xpToNext doit avoir ${maxLevel - 1} valeurs`);
  if (xpToNext.some((xp) => !Number.isInteger(xp) || xp <= 0)) errors.push('liens : xpToNext doit contenir des entiers positifs');
  for (const [key, value] of Object.entries(battleXp)) {
    if (!Number.isInteger(value) || value < 0) errors.push(`liens : battleXp.${key} invalide (${value})`);
  }
}

function checkCurves(curves, config, errors) {
  for (const [name, values] of Object.entries(curves)) {
    if (values.length !== config.maxLevel) errors.push(`courbe ${name} : ${values.length} valeurs au lieu de ${config.maxLevel}`);
    if (values.some((value) => value < config.minValue || value > config.maxValue)) {
      errors.push(`courbe ${name} : valeur hors de ${config.minValue}-${config.maxValue} %`);
    }
    if (values.some((value, index) => index > 0 && value < values[index - 1])) errors.push(`courbe ${name} : doit être croissante`);
  }
}

function checkDefinition(definition, data, errors) {
  const label = `lien ${definition.id}`;
  if (!data.linkCategories[definition.category]) errors.push(`${label} : catégorie inconnue « ${definition.category} »`);
  if (!data.linkEffects[definition.effect]) errors.push(`${label} : effet inconnu « ${definition.effect} »`);
  if (!data.linkCurves[definition.curve]) errors.push(`${label} : courbe inconnue « ${definition.curve} »`);
  if (typeof definition.weight !== 'number' || definition.weight < 0) errors.push(`${label} : poids invalide`);
  if (typeof definition.enabled !== 'boolean') errors.push(`${label} : enabled doit être un booléen`);
  if (definition.effect === 'stat' && !data.linkStats.includes(definition.params?.stat)) errors.push(`${label} : stat invalide`);
  if (definition.effect.startsWith('element_') && !data.types[definition.params?.type]) errors.push(`${label} : type inconnu`);
}

export function checkLinks(data) {
  const errors = [];
  checkConfig(data.linkConfig, errors);
  checkCurves(data.linkCurves, data.linkConfig, errors);
  for (const definition of data.links) checkDefinition(definition, data, errors);

  const eligible = data.links.filter((definition) => definition.enabled && definition.weight > 0).length;
  if (eligible < data.linkConfig.linksPerCreature) errors.push(`liens : ${eligible} liens tirables, ${data.linkConfig.linksPerCreature} requis`);

  for (const type of Object.keys(data.types)) {
    for (const effect of ['element_resistance', 'element_affinity']) {
      if (!data.links.some((definition) => definition.effect === effect && definition.params?.type === type)) {
        errors.push(`liens : ${effect} manquant pour le type ${type}`);
      }
    }
  }
  for (const effect of Object.keys(data.linkEffects)) {
    if (!data.links.some((definition) => definition.effect === effect)) errors.push(`effet de lien ${effect} : utilisé par aucun lien`);
  }
  return errors;
}
