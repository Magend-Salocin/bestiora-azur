// Route of the autoplay pilot, from NOUVELLE PARTIE to the credits.
// Each step: { name, until?, attempts?, run(pilot) }. `until(state)` makes a step idempotent: it is skipped
// when already true, and must be true after `run` (otherwise the pilot retries, then reports).
// Goals only: the pilot finds the way (navigator.js), fights who stands in it and heals at Haltes.
import { hasBadge, hasFlag, hasItem } from '../../src/state/game-state.js';

const flag = (name) => (state) => hasFlag(state, name);
const badge = (name) => (state) => hasBadge(state, name);
const item = (name) => (state) => hasItem(state, name);
const trainer = (id) => (state) => hasFlag(state, `trainer_${id}`);

const talk = (map, npc, until) => ({ name: `parler à ${npc} (${map})`, until, run: (p) => p.talk(map, npc) });
const reach = (map, x, y, until, name) => ({ name: name ?? `aller en ${map} (${x},${y})`, until, run: (p) => p.reach(map, x, y) });
const fight = (id) => ({ name: `combattre ${id}`, until: trainer(id), run: (p) => p.fightTrainer(id) });
const visit = (map) => ({ name: `aller à ${map}`, until: (state) => state.position.map === map, run: (p) => p.goToMap(map) });

/** Arena: its trainers (when listed), then the champion. */
const arena = (map, champion, badgeId, trainers = []) => [
  ...trainers.map(fight),
  talk(map, champion, badge(badgeId)),
];

export const ROUTE = [
  // ---- Hameau-de-Lys, starter, rival 1 ---------------------------------------------------------
  reach('hameau_de_lys', 9, 2, flag('rival_1_done'), 'sortie nord : Pr Morvan, starter et rivale 1'),
  talk('maison_joueur_1f', 'maman', item('chaussures')),

  // ---- Colis de Bourg-Sablon, Bestiaire ---------------------------------------------------------
  reach('comptoir_bourg_sablon', 3, 5, flag('parcel_received'), 'colis au Comptoir de Bourg-Sablon'),
  talk('labo_morvan', 'morvan', flag('has_bestiary')),
  { name: 'premiers achats', run: (p) => p.talk('comptoir_bourg_sablon', 'vendeur') },

  // ---- Arène 1 Roche -------------------------------------------------------------------------
  reach('arene_roche', 9, 10, flag('arene_roche_plaque_1'), 'plaque 1 de l\'arène Roche'),
  reach('arene_roche', 9, 8, flag('arene_roche_plaque_2'), 'plaque 2 de l\'arène Roche'),
  reach('arene_roche', 1, 4, flag('arene_roche_plaque_3'), 'plaque 3 de l\'arène Roche'),
  ...arena('arene_roche', 'garance', 'roche'),

  // ---- Bois Murmurant, Grotte des Cascades, rivale 2 ------------------------------------------
  reach('bois_murmurant', 20, 5, flag('bois_syndicat_vaincu'), 'Syndicat du Bois Murmurant'),
  visit('route_3'),
  visit('grotte_des_cascades'),
  reach('grotte_des_cascades_2', 16, 10, flag('rival_2_done'), 'rivale 2 à la sortie de la grotte'),
  visit('port_ondine'),

  // ---- Arène 2 Eau, Machette ------------------------------------------------------------------
  ...arena('arene_eau', 'mael', 'eau'),
  talk('maison_route_5', 'jardinier', item('machette')),

  // ---- Vireval : usine Opale, arène 3 Foudre, Lanterne -----------------------------------------
  talk('usine_opale_2', 'brisac', flag('usine_opale_cleared')),
  reach('arene_foudre', 1, 9, flag('arene_foudre_plaque_1'), 'plaque 1 de l\'arène Foudre'),
  reach('arene_foudre', 10, 5, flag('arene_foudre_plaque_2'), 'plaque 2 de l\'arène Foudre'),
  ...arena('arene_foudre', 'selene', 'foudre'),
  talk('vireval', 'ingenieure', item('lanterne')),

  // ---- Tunnel Obscur, Cendrelune, arène 4 Flore --------------------------------------------------
  visit('cendrelune'),
  ...arena('arene_flore', 'aubin', 'flore'),

  // ---- Tour de la Mémoire : rivale 3, Gerfaut, Grappin ------------------------------------------
  reach('tour_memoire_1', 6, 9, flag('rival_3_done'), 'rivale 3 au pied de la Tour'),
  reach('tour_memoire_5', 6, 6, flag('tour_memoire_liberee'), 'lieutenant Gerfaut au sommet'),
  talk('tour_memoire_5', 'gardien', item('grappin')),

  // ---- Falaises de Bise, Haute-Bise, arène 5 Vent, Gants de force ---------------------------------
  reach('falaises_de_bise', 18, 7, flag('rival_4_done'), 'rivale 4 sur les Falaises'),
  visit('haute_bise'),
  ...arena('arene_vent', 'ysolde', 'vent'),
  talk('maison_haute_bise_1', 'ancien', item('gants_de_force')),

  // ---- Marais Gris (Bouée), Ombrecourt, arène 6 Ombre --------------------------------------------
  talk('maison_marais_gris', 'pecheur', item('bouee')),
  visit('ombrecourt'),
  talk('arene_ombre', 'brasero_1', flag('ombre_brasero_1')),
  talk('arene_ombre', 'brasero_2', flag('ombre_brasero_2')),
  talk('arene_ombre', 'brasero_3', flag('ombre_brasero_3')),
  talk('arene_ombre', 'brasero_4', flag('ombre_brasero_4')),
  ...arena('arene_ombre', 'lazare', 'ombre'),

  // ---- Casino, QG Opale : rivale 5, Corvin, Cerf-volant ------------------------------------------
  talk('casino_ombrecourt', 'garde_fond', flag('casino_passage_ouvert')),
  reach('qg_opale_2', 11, 3, flag('rival_5_done'), 'rivale 5 dans le QG'),
  reach('qg_opale_3', 6, 5, flag('qg_opale_cleared'), 'Corvin au fond du QG'),

  // ---- Routes maritimes, Forge-Ardente, arène 7 Feu, Cœur de la Forge -----------------------------
  visit('forge_ardente'),
  ...arena('arene_feu', 'brune', 'feu'),
  reach('coeur_de_la_forge', 14, 15, flag('corvin_forge_done'), 'Corvin au Cœur de la Forge'),

  // ---- Téléphérique, Givremont, arène 8 Arcane --------------------------------------------------
  talk('telepherique_haute_bise', 'conducteur', (state) => state.position.map === 'telepherique_givremont' || state.position.map === 'givremont'),
  visit('givremont'),
  // Givremont is reached by the cable car only: its Halte must be the return point after a loss.
  {
    name: 'Halte de Givremont (point de retour)',
    until: (state) => state.lastHalte?.map === 'halte_givremont',
    run: (p) => p.healAtHalte(),
  },
  ...arena('arene_arcane', 'oswin', 'arcane'),

  // ---- Col des Échos, Citadelle d'Azur, rivale 6 -------------------------------------------------
  visit('citadelle_azur'),
  reach('citadelle_azur', 16, 10, flag('rival_6_done'), 'rivale 6 devant la Citadelle'),
  {
    // One run: a lost battle sends the player back to the Halte, and the League starts over.
    name: 'Ligue : 4 Gardiens, le Maître, puis les crédits',
    until: flag('ligue_terminee'),
    attempts: 30,
    run: async (p) => {
      await p.healAtHalte();
      await p.talk('comptoir_citadelle', 'vendeur');
      const inLeague = () => p.position().map.startsWith('ligue_');
      await p.reach('citadelle_azur', 16, 5, { stopIf: inLeague });
      for (const room of [1, 2, 3, 4]) {
        if (p.position().map !== `ligue_salle_${room}`) return;
        p.useItemsOnParty();
        await p.reach(`ligue_salle_${room}`, 6, 6, { stopIf: () => !inLeague() || p.state.flags[`ligue_g${room}`] });
        if (!p.state.flags[`ligue_g${room}`] || !inLeague()) return;
        await p.goToMap(room < 4 ? `ligue_salle_${room + 1}` : 'ligue_maitre');
      }
      p.useItemsOnParty();
      await p.reach('ligue_maitre', 6, 8, { stopIf: () => !inLeague() });
    },
  },
];
