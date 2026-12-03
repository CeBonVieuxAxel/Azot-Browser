'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { app, clipboard, dialog, safeStorage } = require('electron');
const file = () => path.join(app.getPath('userData'), 'azot-vault.enc');
const derive = (password, salt) => crypto.pbkdf2Sync(password, salt, 310000, 32, 'sha512');
let key, timer, copyTimer, copiedHash, generation=0, domains;
const helloFile=()=>file()+'.hello';
const metadataFile=()=>file()+'.meta';
const indexFile=()=>file()+'.sites';
const lookupKey=crypto.randomBytes(32);
const siteToken=origin=>crypto.createHmac('sha256',lookupKey).update(origin).digest('hex');
function canProtectSites(){
  return safeStorage.isEncryptionAvailable() &&
    (process.platform!=='linux' || safeStorage.getSelectedStorageBackend()!=='basic_text');
}
function indexSites(entries) {
  const origins=[...new Set(entries.map(record=>new URL(record.url).origin))];
  domains=new Set(origins.map(siteToken));
  // L'index est facultatif. Le coffre principal reste utilisable sans profil DPAPI chargé.
  try {
    if(!canProtectSites())return;
    fs.writeFileSync(indexFile()+'.tmp',safeStorage.encryptString(JSON.stringify(origins)));
    fs.renameSync(indexFile()+'.tmp',indexFile());
  } catch {
    for(const suffix of ['', '.tmp']) {
      try {fs.rmSync(indexFile()+suffix,{force:true});} catch { /* Stockage indisponible. */ }
    }
  }
}
function hasSite(origin) {
  if(!domains && fs.existsSync(indexFile()) && canProtectSites()) {
    try {domains=new Set(JSON.parse(safeStorage.decryptString(fs.readFileSync(indexFile()))).map(siteToken));} catch {return false;}
  }
  return domains?.has(siteToken(origin)) || false;
}
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
function clearCopy() {
  clearTimeout(copyTimer);
  if (copiedHash && hash(clipboard.readText()) === copiedHash) clipboard.clear();
  copiedHash = null;
}
function decrypt(blob, secret) {
  if (!blob.subarray(0,4).equals(Buffer.from('AZV1'))) throw Error('Format de coffre inconnu');
  const cipher = crypto.createDecipheriv('aes-256-gcm', secret, blob.subarray(20,32));
  cipher.setAuthTag(blob.subarray(32,48));
  const plain = cipher.update(blob.subarray(48));
  try { cipher.final(); return JSON.parse(plain.toString()); } finally { plain.fill(0); }
}
function persist(entries, salt, secret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', secret, iv);
  const plain = Buffer.from(JSON.stringify(entries));
  try {
    const data = Buffer.concat([cipher.update(plain), cipher.final()]);
    fs.writeFileSync(file()+'.tmp', Buffer.concat([Buffer.from('AZV1'),salt,iv,cipher.getAuthTag(),data]), {mode:0o600});
    fs.renameSync(file()+'.tmp',file());
    indexSites(entries);
  } finally { plain.fill(0); }
}
function lock() { generation++; clearTimeout(timer); key?.fill(0); key = null; clearCopy(); }
function readMetadata() {
  try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(metadataFile()))); }
  catch (_) { return {helloEnabled:fs.existsSync(helloFile())}; }
}
function writeMetadata(metadata) {
  const encrypted=safeStorage.encryptString(JSON.stringify(metadata));
  fs.writeFileSync(metadataFile()+'.tmp',encrypted,{mode:0o600});
  fs.renameSync(metadataFile()+'.tmp',metadataFile());
}
module.exports = function createVault(window, active, notifyLock) {
  function locked() { lock(); notifyLock(); }
  function touch() { clearTimeout(timer); if (key) timer = setTimeout(locked,300000); }
  async function run(action, data = {}, stillValid = ()=>true) {
    const exists = fs.existsSync(file());
    if (action === 'status') return {exists, unlocked:!!key, windows:process.platform==='win32', hello:readMetadata().helloEnabled === true};
    if(action==='helloEnable' || action==='helloUnlock'){
      if(process.platform!=='win32' || (action==='helloEnable' ? !key : !fs.existsSync(helloFile()))) throw Error('Windows Hello indisponible');
      const epoch=generation;
      await require('./windows-hello').verify(window());
      if(!stillValid() || epoch!==generation || window()?.isDestroyed() || !window()) throw Error('Demande expirée');
      if(action==='helloEnable'){
        fs.writeFileSync(helloFile()+'.tmp',safeStorage.encryptString(key.toString('base64')));
        fs.renameSync(helloFile()+'.tmp',helloFile());
        writeMetadata({...readMetadata(),helloEnabled:true});
        indexSites(decrypt(fs.readFileSync(file()),key));
      }else{
        const candidate=Buffer.from(safeStorage.decryptString(fs.readFileSync(helloFile())),'base64');
        try {indexSites(decrypt(fs.readFileSync(file()),candidate));}
        catch(error){candidate.fill(0);throw error;}
        if(!fs.existsSync(metadataFile())) writeMetadata({helloEnabled:true});
        lock();key=candidate;
      }
      touch();return;
    }
    if(action==='helloDisable' && key){generation++;fs.rmSync(helloFile(),{force:true});writeMetadata({...readMetadata(),helloEnabled:false});return;}
    if (action === 'lock') return locked();
    if (action === 'unlock' || action === 'create') {
      if (!data.password || (action === 'create') === exists) throw Error('Vérifiez le mot de passe et le coffre');
      const blob = exists && fs.readFileSync(file());
      const salt = exists ? blob.subarray(4,20) : crypto.randomBytes(16);
      const candidate = derive(data.password,salt);
      try {
        if (exists) indexSites(decrypt(blob,candidate)); else persist([],salt,candidate);
      } catch { candidate.fill(0); throw Error('Déverrouillage impossible'); }
      lock(); key = candidate; touch(); return;
    }
    if (action === 'match') {
      const url = active()?.view?.webContents.getURL();
      if (!key || !/^https?:/.test(url)) return false;
      const origin = new URL(url).origin;
      return decrypt(fs.readFileSync(file()),key).some(e=>new URL(e.url).origin===origin);
    }
    if (!key) throw Error('Coffre verrouillé');
    touch();
    if (action === 'touch') return;
    if (action === 'importCsv') {
      const sessionKey = key;
      const {filePaths} = await dialog.showOpenDialog(window(),{properties:['openFile'],filters:[{name:'Export CSV',extensions:['csv']}]});
      if (!filePaths.length) return null;
      if (key !== sessionKey) throw Error('Coffre verrouillé');
      const current = fs.readFileSync(file());
      const entries = decrypt(current,key);
      const source = fs.readFileSync(filePaths[0]);
      try {
        const result = require('./vault-csv')(source.toString('utf8'),entries);
        if (result.added) persist(entries,current.subarray(4,20),key);
        return result;
      } finally { source.fill(0); }
    }
    if (action === 'export' || action === 'import') {
      const sessionKey = key;
      if (action === 'export') {
        const {filePath} = await dialog.showSaveDialog(window(),{defaultPath:'azot-vault-backup.enc'});
        if (filePath && key === sessionKey) fs.copyFileSync(file(),filePath);
      } else {
        const {filePaths} = await dialog.showOpenDialog(window(),{properties:['openFile']});
        if (!filePaths.length || key !== sessionKey) return;
        const backup = fs.readFileSync(filePaths[0]);
        const candidate = derive(data.password,backup.subarray(4,20));
        try {
          const records = decrypt(backup,candidate);
          if (!Array.isArray(records) || records.some(r=>!r || ['id','url','username','password','notes'].some(k=>typeof r[k] !== 'string'))) throw Error('Archive invalide');
          const current = fs.readFileSync(file());
          const latest = decrypt(current,key);
          persist([...latest,...records.filter(r=>!latest.some(e=>e.id===r.id))],current.subarray(4,20),key);
        } finally { candidate.fill(0); }
      }
      return;
    }
    const blob = fs.readFileSync(file());
    const entries = decrypt(blob,key);
    const item = entries.find(record => record.id === data.id);
    if (action === 'list') return entries.map(({id,title,url,username})=>({id,title,url,username}));
    if (action === 'edit') return item;
    if (action === 'save') {
      const url = new URL(data.url);
      if (!['https:','http:'].includes(url.protocol)) throw Error('URL HTTP(S) requise');
      const record = {id:item?.id || crypto.randomUUID(),title:String(data.title ?? item?.title ?? ''),url:url.href,username:String(data.username),password:String(data.password),notes:String(data.notes)};
      persist([...entries.filter(entry=>entry !== item),record],blob.subarray(4,20),key);
    }
    if (action === 'delete') persist(entries.filter(entry=>entry !== item),blob.subarray(4,20),key);
    if (action === 'copy' && item) {
      clearCopy(); clipboard.writeText(item.password); copiedHash = hash(item.password);
      copyTimer = setTimeout(clearCopy,20000);
    }
    if (action === 'generate') {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'+(data.symbols?'!#$%&()*+,-./:;<=>?@[]^_{}~':'');
      return Array.from({length:Math.max(12,Math.min(128,Number(data.length)||24))},()=>alphabet[crypto.randomInt(alphabet.length)]).join('');
    }
    if (action === 'fill' || action === 'detect') {
      const wc = active()?.view?.webContents;
      if (!wc || !/^https?:/.test(wc.getURL())) return false;
      const origin = new URL(wc.getURL()).origin;
      if (action === 'fill' && (!item || new URL(item.url).origin !== origin)) throw Error('Origine différente');
      return wc.executeJavaScriptInIsolatedWorld(1001,[{code:'('+fillForm.toString()+')('+JSON.stringify(origin)+','+JSON.stringify(action === 'fill' ? [item.username,item.password] : null)+')'}]);
    }

  }
  function suggestions(origin){
    if(!hasSite(origin)) return {accounts:[]};
    if(!key) return {locked:true,hello:process.platform==='win32' && readMetadata().helloEnabled === true};
    const accounts=decrypt(fs.readFileSync(file()),key).filter(r=>new URL(r.url).origin===origin);
    return {accounts:accounts.map(({id,username})=>({id,username}))};
  }
  function credential(origin,id){
    if(!key) return null;
    const record=decrypt(fs.readFileSync(file()),key).find(r=>r.id===id && new URL(r.url).origin===origin);
    if(!record)return null;
    touch();return {username:record.username,password:record.password};
  }
  return {run,lock:locked,suggestions,credential};
};
function fillForm(origin, values) {
  if (location.origin !== origin) return false;
  const password = [...document.querySelectorAll('input[type=password]')].find(input=>input.offsetWidth && !input.disabled && !input.readOnly);
  if (!password) return false;
  if (values) {
    const candidates = document.querySelectorAll('input[type=email],input[type=text],input:not([type]),input[name*="user" i],input[name*="login" i]');
    const username = [...candidates].reverse().find(input=>
      input.form === password.form && input.offsetWidth && !input.disabled && !input.readOnly &&
      ['email','text','tel','search'].includes(input.type) &&
      Boolean(input.compareDocumentPosition(password) & Node.DOCUMENT_POSITION_FOLLOWING));
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    for (const [field,value] of [[username,values[0]],[password,values[1]]]) {
      if (!field) continue;
      setValue.call(field,value);
      for (const name of ['input','change']) field.dispatchEvent(new Event(name,{bubbles:true,composed:true}));
    }
  }
  return true;
}
