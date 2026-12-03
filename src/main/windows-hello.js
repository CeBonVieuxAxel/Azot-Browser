const {safeStorage} = require('electron');
const {execFile} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
let pending = false;
async function verify(owner) {
  if (process.platform !== 'win32' || !safeStorage.isEncryptionAvailable() || !owner || owner.isDestroyed() || pending) throw Error('Windows Hello indisponible');
  owner.focus();
  const handle = owner.getNativeWindowHandle();
  const hwnd = (handle.length === 8 ? handle.readBigInt64LE(0) : handle.readInt32LE(0)).toString();
  const source = fs.readFileSync(path.join(__dirname,'hello.ps1'),'utf8');
  const command = Buffer.from('& {\n'+source+'\n} '+hwnd,'utf16le').toString('base64');
  pending = true;
  try {
    await new Promise((resolve,reject)=>execFile(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
      ['-Sta','-NoProfile','-NonInteractive','-EncodedCommand',command],{windowsHide:true,timeout:90000},(error,stdout)=>{
        const states=stdout.trim().split(/\r?\n/).filter(line=>/^(Hello|CredUI) [A-Za-z0-9-]+$/.test(line));
        for(const state of states) console.info('[Azot Vault]',state);
        const last=states.at(-1);
        if (!error && !owner.isDestroyed() && /^(Hello|CredUI) Verified$/.test(last)) return resolve();
        if (!states.length || error?.killed) console.warn('[Azot Vault]',error?.killed?'VerificationTimeout':'HelperUnavailable');
        reject(Error(last?.endsWith(' Canceled')?'Vérification annulée.':'Vérification Windows indisponible. Utilisez le mot de passe maître.'));
      }));
  } finally { pending=false; }
}
module.exports = {verify};
