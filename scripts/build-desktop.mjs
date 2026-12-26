import { packager } from '@electron/packager';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
await import('./build-markdown.mjs');
const stage = await fs.mkdtemp(path.join(os.tmpdir(),'study-hub-build-'));
const files = [
  'index.html','styles.css','app.js','study-utils.js','assignment-views.js','study-classes.js','note-blocks.js','backup.js',
  'workspace-tools.js','markdown-core.js','wiki-links.js','note-graph.js','cover.svg','server/server.js','server/ical.js',
  'server/local-ai.js','desktop/main.js'
];
try {
  for (const file of files) {
    const destination = path.join(stage,file);
    await fs.mkdir(path.dirname(destination),{recursive:true});
    await fs.copyFile(path.join(root,file),destination);
  }
  await fs.cp(path.join(root,'vendor'),path.join(stage,'vendor'),{recursive:true});
  const pkg = JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
  await fs.writeFile(path.join(stage,'package.json'),JSON.stringify({
    name:'study-hub',productName:'Study Hub',version:pkg.version,main:'desktop/main.js'
  }));
  const electronVersion = JSON.parse(await fs.readFile(path.join(root,'node_modules/electron/package.json'),'utf8')).version;
  const bundles = await packager({
    dir:stage, name:'Study Hub', platform:'darwin', arch:process.arch,
    electronVersion, out:path.join(root,'dist'), overwrite:true, asar:true, prune:false,
    icon:path.join(root,'assets/StudyHub.icns'), appBundleId:'com.studyhub.desktop',
    download:{cacheRoot:path.join(os.tmpdir(),'study-hub-electron-cache')}
  });
  const bundle = path.join(bundles[0],'Study Hub.app');
  console.log('Built ' + bundle);
  if (process.argv.includes('--install')) {
    const desktop = path.join(os.homedir(),'Desktop');
    const target = path.join(desktop,'Study Hub.app');
    const temporary = path.join(desktop,'Study Hub Installing.app');
    const exists = async function (p) { try { await fs.access(p); return true; } catch { return false; } };
    if (await exists(temporary)) throw new Error('A previous Study Hub Installing.app exists. Please move it first.');
    await fs.cp(bundle,temporary,{recursive:true,verbatimSymlinks:true});
    if (await exists(target)) {
      let previous = path.join(root,'dist','Previous Study Hub.app');
      if (await exists(previous)) previous = path.join(root,'dist','Previous Study Hub ' + Date.now() + '.app');
      await fs.rename(target,previous);
      console.log('Previous app kept at ' + previous);
    }
    await fs.rename(temporary,target);
    console.log('Installed ' + target);
  }
} finally {
  await fs.rm(stage,{recursive:true,force:true});
}
