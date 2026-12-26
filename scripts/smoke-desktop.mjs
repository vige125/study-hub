import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bundle = path.join(root,'dist','Study Hub-darwin-' + process.arch,'Study Hub.app');
const temporary = await fs.mkdtemp(path.join(os.tmpdir(),'study-hub-report-'));
const report = path.join(temporary,'report.json');
try {
  // Launch through macOS so the test exercises the packaged application.
  const code = await new Promise(function (resolve,reject) {
    const child = spawn('/usr/bin/open',['-W','-n',bundle,'--args','--smoke-test','--smoke-report=' + report],{stdio:'inherit'});
    const timer = setTimeout(function () { child.kill(); reject(new Error('Desktop launch timed out.')); },30000);
    child.on('error',function (error) { clearTimeout(timer); reject(error); });
    child.on('exit',function (exitCode) { clearTimeout(timer); resolve(exitCode); });
  });
  if (code !== 0) throw new Error('macOS could not launch the app.');
  const result = JSON.parse(await fs.readFile(report,'utf8'));
  if (!result.ok) throw new Error(result.error || 'Desktop test failed.');
  console.log('Desktop smoke test passed:',result.result);
} finally {
  await fs.rm(temporary,{recursive:true,force:true});
}
