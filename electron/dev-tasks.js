// Dev only tasks run in the game window, then the app quits (never packaged):
//   --capture=<dir>  README screenshots: each step of src/debug/capture-scenes.js returns the
//                    160 × 144 game canvas as a PNG data URL, written as <step>.png
//                    (tools/capture-screenshots.js enlarges them afterwards).
//   --preview=<species>  with --capture: the bestiary V2 preview steps for that species.
//   --trainer=<trainer>  with --capture: the battle portrait steps for that trainer.
//   --moves          with --capture: the battle move menu, four moves at a time.
//   --links          with --capture: the link screens.
//   --luminas        with --capture: the Lumina screens.
//   --ui             with --capture: every screen of the interface overhaul.
//   --recette        with --capture: visual checks of docs/RECETTE.md (palettes, dark maps, battle styles).
//   --perf           frame time measures of src/debug/perf-probe.js, printed as JSON on stdout.
const fs = require('node:fs');
const path = require('node:path');

const CAPTURE_STEPS = ['title', 'town', 'menu', 'battle'];
// Same list as PREVIEW_STEPS in src/debug/capture-scenes.js.
const PREVIEW_STEPS = ['starter', 'bestiary', 'bestiary-2', 'party', 'battle-front', 'battle-back'];
// Same list as TRAINER_STEPS in src/debug/capture-scenes.js.
const TRAINER_STEPS = ['trainer-intro', 'trainer-defeated'];
// Same list as LINK_STEPS in src/debug/capture-scenes.js.
const LINK_STEPS = ['links-page', 'links-detail', 'links-team', 'links-holders', 'links-choice', 'links-preview'];
// Same list as LUMINA_STEPS in src/debug/capture-scenes.js.
// Same list as UI_STEPS in src/debug/capture-ui.js.
const UI_STEPS = ['ui-title', 'ui-intro', 'ui-starter', 'ui-name', 'ui-start', 'ui-party', 'ui-summary-1', 'ui-summary-2', 'ui-summary-3', 'ui-summary-4', 'ui-summary-5', 'ui-summary-6', 'ui-moves', 'ui-bag', 'ui-bestiary', 'ui-bestiary-entry', 'ui-bestiary-zones', 'ui-luminas', 'ui-team-links', 'ui-shop', 'ui-storage', 'ui-map', 'ui-card', 'ui-options', 'ui-jukebox', 'ui-evolution', 'ui-hall-of-fame', 'ui-credits', 'ui-diploma'];
const LUMINA_STEPS = ['luminas-collection', 'luminas-detail', 'luminas-equip', 'luminas-add', 'luminas-move', 'luminas-over', 'luminas-summary', 'luminas-summary-detail'];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDebugTools(win) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await win.webContents.executeJavaScript('typeof window.debugCapture === "function"')) return;
    await wait(100);
  }
  throw new Error('Debug tools are missing (is the game running with --dev?)');
}

async function captureScreens(win, directory, { preview = false, trainer = false, moves = false, links = false, luminas = false, ui = false, recette = false } = {}) {
  fs.mkdirSync(directory, { recursive: true });
  await waitForDebugTools(win);
  // The move and recette steps depend on the game data: the game window lists them.
  const steps = moves ? await win.webContents.executeJavaScript('window.debugMoveSteps()')
    : recette ? await win.webContents.executeJavaScript('window.debugRecetteSteps()')
    : links ? LINK_STEPS : luminas ? LUMINA_STEPS : ui ? UI_STEPS : trainer ? TRAINER_STEPS : preview ? PREVIEW_STEPS : CAPTURE_STEPS;
  for (const step of steps) {
    const dataUrl = await win.webContents.executeJavaScript(`window.debugCapture(${JSON.stringify(step)})`);
    fs.writeFileSync(path.join(directory, `${step}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
  }
}

async function measurePerformance(win) {
  await waitForDebugTools(win);
  await wait(3000); // let the title screen settle
  const results = await win.webContents.executeJavaScript('window.debugPerf()');
  process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
}

module.exports = { captureScreens, measurePerformance };
