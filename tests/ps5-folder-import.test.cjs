// PS5 folder import tests — Node's built-in test runner.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { scanFolder } = require('../main/scanner');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ps5-library-'));
}

function makePs5Folder(root, name, metadata = {}) {
  const dir = path.join(root, name);
  fs.mkdirSync(path.join(dir, 'sce_sys'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'sce_sys', 'param.json'), JSON.stringify(metadata));
  fs.writeFileSync(path.join(dir, 'eboot.bin'), Buffer.from([0, 1, 2, 3]));
  return dir;
}

test('recognises a selected extracted PS5 game folder and reads its title metadata', async () => {
  const root = tempDir();
  try {
    makePs5Folder(root, 'game-folder', { titleName: 'Example PS5 Title', contentId: 'PPSA00001' });
    const games = await scanFolder(root);
    assert.equal(games.length, 1);
    assert.equal(games[0].name, 'Example PS5 Title');
    assert.equal(games[0].platform, 'ps5');
    assert.equal(games[0].contentId, 'PPSA00001');
    assert.equal(games[0].launch.type, 'ps5-folder');
    assert.equal(games[0].ps5Import.format, 'extracted-folder');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('finds PS5 game folders inside a library root without scanning their contents as PC games', async () => {
  const root = tempDir();
  try {
    makePs5Folder(root, 'Imported Title', { title: 'Imported Title' });
    const games = await scanFolder(root);
    assert.equal(games.length, 1);
    assert.equal(games[0].platform, 'ps5');
    assert.equal(games[0].name, 'Imported Title');
    assert.equal(games[0].exe, undefined);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('ignores folders that lack PS5 metadata or eboot.bin', async () => {
  const root = tempDir();
  try {
    fs.mkdirSync(path.join(root, 'sce_sys'), { recursive: true });
    fs.writeFileSync(path.join(root, 'sce_sys', 'param.json'), JSON.stringify({ titleName: 'Incomplete' }));
    assert.deepEqual(await scanFolder(root), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
