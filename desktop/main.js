const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { server } = require('../server/server');

const PORT = 18765;
const smokeTest = process.argv.includes('--smoke-test');
const reportArg = process.argv.find(function (arg) { return arg.startsWith('--smoke-report='); });
const reportPath = reportArg && reportArg.slice('--smoke-report='.length);
function smokeReport(result) {
  if (smokeTest && reportPath) fs.writeFileSync(reportPath,JSON.stringify(result));
}
let localPort = PORT;
let window = null;
let listening = false;
app.setName('Study Hub');
const profile = smokeTest ? fs.mkdtempSync(path.join(os.tmpdir(),'study-hub-smoke-')) :
  path.join(app.getPath('appData'),'Study Hub');
fs.mkdirSync(profile,{recursive:true});
app.setPath('userData',profile);
if (smokeTest && app.dock) app.dock.hide();
const primary = app.requestSingleInstanceLock();
if (!primary) app.quit();

function createWindow() {
  if (window && !window.isDestroyed()) { window.focus(); return; }
  window = new BrowserWindow({
    width:1200,height:820,minWidth:360,minHeight:500,
    title:'Study Hub',show:!smokeTest,backgroundColor:'#ffffff'
  });
  window.webContents.setWindowOpenHandler(function ({url}) {
    if (url.startsWith('https://')) shell.openExternal(url);
    return {action:'deny'};
  });
  window.on('closed',function () { window = null; });
  window.loadURL('http://127.0.0.1:' + localPort).then(async function () {
    if (!smokeTest) return;
    const result = await window.webContents.executeJavaScript(
      "({title:document.title, links:document.querySelectorAll('#navigation a').length, main:document.querySelector('main')?.textContent.includes('Study Hub')})"
    );
    if (result.title !== 'Study Hub' || result.links < 7 || !result.main) throw new Error('Workspace did not render.');
    smokeReport({ok:true,result:result});
    console.log('Desktop smoke test passed:', JSON.stringify(result));
    server.close(function () { app.exit(0); });
  }).catch(function (error) {
    if (smokeTest) { smokeReport({ok:false,error:error.message}); console.error(error.message); app.exit(1); return; }
    dialog.showErrorBox('Study Hub','The local workspace could not be opened.');
  });
}
if (primary) {
  app.on('second-instance',function () { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(function () {
    const localEnv = path.join(app.getPath('userData'),'.env');
    if (!smokeTest && fs.existsSync(localEnv) && process.loadEnvFile) process.loadEnvFile(localEnv);
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:'Study Hub',submenu:[{role:'about'},{type:'separator'},{role:'quit'}]},
      {label:'Edit',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
      {label:'Window',submenu:[{role:'minimize'},{role:'zoom'},{role:'front'}]}
    ]));
    server.once('error',function () {
      dialog.showErrorBox('Study Hub could not start',
        'The local workspace port is already in use. Quit other Study Hub desktop windows and try again.');
      app.quit();
    });
    server.listen(smokeTest ? 0 : PORT,'127.0.0.1',function () {
      listening = true; localPort = server.address().port; createWindow();
    });
  });
  app.on('activate',function () { if (listening) createWindow(); });
  app.on('window-all-closed',function () { if (process.platform !== 'darwin') app.quit(); });
  app.on('before-quit',function () { if (listening) server.close(); });
}
