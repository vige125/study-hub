const test = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../server/server');

test('desktop server serves the workspace and its scripts locally', async function () {
  await new Promise(function (resolve,reject) {
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const status = await fetch(base + '/api/status');
    assert.deepEqual(await status.json(),{app:'study-hub'});
    const page = await fetch(base + '/');
    assert.match(await page.text(),/Study Hub/);
    for (const file of ['app.js','assignment-views.js','study-classes.js','note-graph.js','note-blocks.js','backup.js','workspace-tools.js','styles.css']) {
      assert.equal((await fetch(base + '/' + file)).status,200);
    }
    assert.equal((await fetch(base + '/.env')).status,404);
  } finally {
    await new Promise(function (resolve) { server.close(resolve); });
  }
});
