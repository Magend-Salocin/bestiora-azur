// Save files on disk (main process): one file and its backup per slot (manual: save.json and
// save.bak.json, automatic: autosave.json and autosave.bak.json), atomic writes.
// Only raw text goes through here; parsing, migration and the choice of file are in
// src/save/save-format.js (renderer).
const fs = require('node:fs');
const path = require('node:path');

const SLOTS = {
  manual: { main: 'save.json', backup: 'save.bak.json' },
  auto: { main: 'autosave.json', backup: 'autosave.bak.json' },
};
const MAIN_FILE = SLOTS.manual.main;
const BACKUP_FILE = SLOTS.manual.backup;

function slotFiles(slot = 'manual') {
  const files = SLOTS[slot];
  if (!files) throw new Error(`Unknown save slot: ${slot}`);
  return files;
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function isJson(text) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

/** Writes `text` to `file` through a temporary file: the target is either the old or the new content. */
function writeAtomic(file, text, { beforeRename } = {}) {
  const temporary = `${file}.tmp`;
  const handle = fs.openSync(temporary, 'w');
  try {
    fs.writeSync(handle, text, null, 'utf8');
    fs.fsyncSync(handle);
  } finally {
    fs.closeSync(handle);
  }
  beforeRename?.();
  fs.renameSync(temporary, file);
}

/**
 * Writes a save in `slot` ('manual' or 'auto'). The slot's current file becomes its backup first,
 * unless it is unreadable (a good backup is never replaced by a broken file).
 * `beforeRename` exists for crash tests.
 */
function writeSave(directory, json, { beforeRename, slot } = {}) {
  const files = slotFiles(slot);
  if (!isJson(json)) throw new Error('Save content is not JSON');
  fs.mkdirSync(directory, { recursive: true });
  const main = path.join(directory, files.main);
  const current = readText(main);
  if (current !== null && isJson(current)) writeAtomic(path.join(directory, files.backup), current);
  writeAtomic(main, json, { beforeRename });
}

/** Deletes every slot, the backups and their temporary files (TOUT EFFACER). */
function deleteSave(directory) {
  for (const files of Object.values(SLOTS)) {
    for (const name of [files.main, files.backup]) {
      for (const file of [name, `${name}.tmp`]) fs.rmSync(path.join(directory, file), { force: true });
    }
  }
}

/** Raw texts of the slot's file and backup, null when a file does not exist. */
function readSave(directory, slot) {
  const files = slotFiles(slot);
  return {
    main: readText(path.join(directory, files.main)),
    backup: readText(path.join(directory, files.backup)),
  };
}

module.exports = { MAIN_FILE, BACKUP_FILE, SLOTS, writeSave, readSave, writeAtomic, deleteSave };
