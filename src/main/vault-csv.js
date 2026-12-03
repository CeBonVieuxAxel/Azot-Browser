'use strict';
const { randomUUID } = require('node:crypto');

// Les exports Chromium utilisent des guillemets doublés et acceptent des notes multilignes.
function* csvRows(text) {
  let row = [], value = '', quoted = false, closed = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === ',' || c === '\r' || c === '\n') {
      row.push(value); value = ''; closed = false;
      if (c !== ',') {
        if (c === '\r' && text[i+1] === '\n') i++;
        yield row; row = [];
      }
    } else if (c === '"' && !value && !closed) quoted = true;
    else if (closed || c === '"') throw Error('Guillemets CSV invalides');
    else value += c;
  }
  if (quoted) throw Error('Champ CSV incomplet');
  if (row.length || value || closed) yield [...row,value];
}

module.exports = function mergeCsv(text, entries) {
  const rows = csvRows(text.replace(/^\uFEFF/, ''));
  const columns = rows.next().value?.map(s=>s.trim().toLowerCase()) || [];
  for (const key of ['name','url','username','password']) {
    if (!columns.includes(key)) throw Error('Colonnes attendues : name, url, username, password');
  }
  const identity = (url,user) => JSON.stringify([new URL(url).origin,user]);
  const seen = new Set(entries.map(e=>identity(e.url,e.username)));
  let added = 0, skipped = 0;
  for (const row of rows) {
    if (row.every(s=>s === '')) continue;
    const get = name => row[columns.indexOf(name)] ?? '';
    const url = URL.parse(get('url'));
    if (!url || !['https:','http:'].includes(url.protocol) || !get('password')) { skipped++; continue; }
    const id = identity(url,get('username'));
    if (seen.has(id)) { skipped++; continue; }
    seen.add(id);
    entries.push({id:randomUUID(),title:get('name'),url:url.href,username:get('username'),password:get('password'),notes:get('note') || get('notes')});
    added++;
  }
  return {added,skipped};
};
