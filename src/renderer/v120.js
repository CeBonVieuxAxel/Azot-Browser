(() => {
  const run = api.vault.run;
  function button(parent, label, action) {
    const node = document.createElement('button');
    node.textContent = label;
    node.onclick = async () => {
      try { await action(); } catch (error) { const status = document.querySelector('.feature-status'); if (status) status.textContent = error.message; }
    };
    parent.append(node);
    return node;
  }
  let panel;
  function dismiss() {
    if (!panel) return;
    panel.close(); panel.remove(); panel = null;
    api.overlay.set($('#page').classList.contains('open'));
  }
  function open(title) {
    dismiss(); closePage();
    panel = document.createElement('dialog');
    panel.className = 'feature-dialog';
    panel.innerHTML = '<header><h2></h2></header><main></main><output class="feature-status" role="status"></output>';
    panel.setAttribute('aria-label',title);
    panel.querySelector('h2').textContent = title;
    button(panel.querySelector('header'),'Fermer',dismiss);
    panel.oncancel = e=>{e.preventDefault(); dismiss();};
    panel.onkeydown = e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}};
    document.body.append(panel); panel.showModal(); api.overlay.set(true);
    return panel.querySelector('main');
  }
  function field(parent,label,type,value='') {
    const wrap = document.createElement('label');
    wrap.textContent = label;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    if(type !== 'textarea') input.type = type; input.value = value; input.autocomplete = 'off';
    wrap.append(input); parent.append(wrap); return input;
  }
  async function vault(message = '') {
    const body = open('Azot Vault');
    body.className = 'vault-body';
    const {exists,unlocked,windows,hello} = await run('status');
    if (!unlocked) {
      const master = field(body,'Mot de passe maître','password');
      const submit = button(body,exists?'Déverrouiller':'Créer le coffre',async ()=>{
        await run(exists?'unlock':'create',{password:master.value}); master.value=''; if(body.isConnected) await vault();
      });
      if(hello && windows) {
        const helloButton=button(body,'Déverrouiller avec Windows Hello',async()=>{await run('helloUnlock');if(body.isConnected)await vault();});
        queueMicrotask(()=>{if(body.isConnected && !helloButton.disabled) helloButton.click();});
      }
      master.onkeydown = e=>{if(e.key==='Enter')submit.click();}; master.focus(); return;
    }
    let last = 0;
    body.oninput = ()=>{if(Date.now()-last>1000){last=Date.now();run('touch').catch(()=>{});}};
    const entries = await run('list');
    const active = state.tabs.find(t=>t.id===state.activeTabId);
    if (!body.isConnected) return;
    refreshHint();
    const header = panel.querySelector('header');
    const actions = document.createElement('nav');
    header.insertBefore(actions,header.lastChild);
    panel.querySelector('output').textContent=message;
    const search=field(body,'Rechercher dans le coffre','search');
    const list=document.createElement('div'); list.className='credential-list'; body.append(list);
    function editor(record={}) {
      actions.remove(); body.replaceChildren();
      const name=field(body,'Titre','text',record.title || '');
      const url = field(body,'Site / URL','url',record.url || (/^https?:/.test(active?.url)?active.url:''));
      const user = field(body,'Identifiant','text',record.username);
      const password = field(body,'Mot de passe','password',record.password);
      const notes = field(body,'Notes','textarea',record.notes);
      const length = field(body,'Longueur','number','24'); length.min=12; length.max=128;
      const symbols = field(body,'Inclure les symboles','checkbox'); symbols.checked=true;
      button(body,'Générer',async()=>{password.value=await run('generate',{length:length.value,symbols:symbols.checked});});
      button(body,'Enregistrer',async()=>{await run('save',{id:record.id,title:name.value,url:url.value,username:user.value,password:password.value,notes:notes.value}); await vault();});
      button(body,'Annuler',vault);
    }
    button(actions,'+ Ajouter',()=>editor());
    button(actions,'Importer CSV',async()=>{
      const result=await run('importCsv');
      if(result && body.isConnected) await vault(result.added+' mot'+(result.added>1?'s':'')+' de passe importé'+(result.added>1?'s':'')+' · '+result.skipped+' ligne'+(result.skipped>1?'s ignorées':' ignorée'));
    });
    button(actions,'Exporter',()=>run('export'));
    button(actions,'Verrouiller',()=>run('lock'));
    function draw() {
      list.replaceChildren();
      const query=search.value.trim().toLocaleLowerCase();
      for (const entry of entries) {
        const site=new URL(entry.url);
        if (![entry.title,site.host,entry.username].some(value=>value?.toLocaleLowerCase().includes(query))) continue;
        const row=document.createElement('article'); list.append(row);
        const icon=document.createElement('span'); icon.className='domain-icon'; icon.ariaHidden='true'; icon.textContent=site.hostname[0].toLocaleUpperCase(); row.append(icon);
        const info=button(row,entry.title || site.host,async()=>editor(await run('edit',{id:entry.id})));
        info.title='Modifier cet identifiant'; info.className='entry-label';
        const detail=document.createElement('small'); detail.textContent=site.host+' · '+entry.username; info.append(detail);
        const fill=button(row,'Remplir',async()=>{
          if(await run('fill',{id:entry.id})) dismiss();
          else throw Error('Aucun formulaire de connexion disponible');
        });
        fill.disabled=!active || site.origin!==URL.parse(active.url)?.origin;
        button(row,'Copier MDP',async()=>{await run('copy',{id:entry.id});if(body.isConnected)panel.querySelector('output').textContent='Copié pour 20 secondes';});
        button(row,'Supprimer',async()=>{if(confirm('Supprimer cet identifiant ?')){await run('delete',{id:entry.id});await vault();}});
      }
      if (!list.children.length) list.textContent=query?'Aucun résultat':'Aucun identifiant enregistré';
    }
    search.oninput=draw;draw();search.focus();
    if(windows) button(body,hello?'Désactiver Windows Hello':'Activer Windows Hello',async()=>{
      await run(hello?'helloDisable':'helloEnable');if(body.isConnected)await vault();
    }).className='restore-backup';
    button(body,'Restaurer une sauvegarde chiffrée',()=>{
      actions.remove();body.replaceChildren();const password=field(body,'Mot de passe maître de la sauvegarde','password');
      button(body,'Choisir la sauvegarde',async()=>{await run('import',{password:password.value});if(body.isConnected)await vault();});
    }).className='restore-backup';
  }
  api.vault.onLock(()=>{refreshHint();if(panel?.querySelector('.vault-body')) dismiss();});
  function commands(split=false) {
    if(split && state.splitId) {api.split(null);return;}
    if(split) return splitPicker();
    const body = open('Palette de commandes');
    const search=field(body,'Rechercher','search');
    const list=document.createElement('section');body.append(list);
    const actions=state.tabs.map(t=>[t.title+(t.sleeping?' · en veille':''),()=>api.tabs.select(t.id)]);
    actions.push(['Azot Vault',vault],['Démarrer Azot Host',async()=>{const folder=await api.host.chooseFolder();if(folder)await api.host.start(folder,'local');$('#host').click();}],['Hibernation extrême',()=>$('#hibernate').click()],['Nouvel onglet privé',()=>api.tabs.createPrivate()],...['obsidian','paper','cobalt','rose','emerald','amber'].map(name=>['Thème · '+name,()=>api.settings.save({interfaceTheme:name,customAccent:null,customColors:null})]));
    function draw() {
      list.replaceChildren();
      for(const [label,action] of actions.filter(([s])=>s.toLowerCase().includes(search.value.toLowerCase()))) button(list,label,async()=>{dismiss();await action();});
      if(!list.children.length) list.textContent='Aucun résultat';
    }
    body.onkeydown=e=>{
      const items=[...list.querySelectorAll('button')]; const i=items.indexOf(document.activeElement);
      if(!items.length)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const next=e.key==='ArrowDown'?i+1:(i<0?items.length-1:i-1);items[(next+items.length)%items.length].focus();}
      if(e.key==='Enter' && e.target===search)items[0].click();
    };
    search.oninput=draw;draw();search.focus();
  }
  function splitPicker() {
    const body=open('Vue scindée');
    const list=document.createElement('div'); list.className='split-tabs'; body.append(list);
    for(const tab of state.tabs.filter(t=>t.id!==state.activeTabId)){
      const row=button(list,'',async()=>{await api.split(tab.id);dismiss();});
      const icon=document.createElement('span'); icon.textContent='◫';
      if(!tab.isPrivate && /^(https?:|data:image\/)/i.test(tab.favicon || '')){
        const image=document.createElement('img'); image.alt='';image.referrerPolicy='no-referrer';image.src=tab.favicon;image.onerror=()=>image.remove();icon.append(image);
      }
      const text=document.createElement('span');text.textContent=tab.title || 'Nouvel onglet';
      const url=document.createElement('small');url.textContent=tab.url===HOME_URL?'Accueil':tab.url;row.title=url.textContent;
      text.append(url);row.append(icon,text);
    }
    if(!list.children.length)list.textContent='Aucun autre onglet ouvert';
    const form=document.createElement('form'); form.className='split-address';body.append(form);
    const input=field(form,'Adresse ou recherche','search');
    const submit=document.createElement('button');submit.textContent='Ouvrir à droite';form.append(submit);
    form.onsubmit=async e=>{
      e.preventDefault();if(!input.value.trim() || submit.disabled)return;
      submit.disabled=true;
      try{await api.splitOpen(input.value);if(body.isConnected)dismiss();}
      catch(error){if(body.isConnected)panel.querySelector('output').textContent=error.message;}
      finally{submit.disabled=false;}
    };
    input.focus();
  }
  function shortcut(key) {if(key==='k')commands(); if(key==='v')vault(); if(key==='\\')commands(true);}
  api.windowControls.onShortcut(shortcut);
  window.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey))return;
    const k=e.key.toLowerCase();
    if((!e.shiftKey && ['k','\\'].includes(k)) || (e.shiftKey && k==='v')) {e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)shortcut(k);}
  },true);
  const dock=$('#host').parentNode;
  const shield=button(dock,'',vault);shield.title=shield.ariaLabel='Azot Vault (Ctrl+Shift+V)';
  shield.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l8 3v6q0 7-8 11Q4 18 4 11V5z"/><path d="M12 9v5"/></svg>';
  const splitButton=button($('#reload').parentNode,'◫',()=>commands(true)); splitButton.title=splitButton.ariaLabel='Vue scindée (Ctrl+\\)';
  shield.className=splitButton.className='azot-btn';
  let lastPage='',hintRequest=0;
  async function refreshHint(){
    const request=++hintRequest;
    const match=await run('match');
    if(request!==hintRequest)return;
    shield.classList.toggle('has-match',match);
    shield.title=shield.ariaLabel=match?'Identifiant disponible · Azot Vault (Ctrl+Shift+V)':'Azot Vault (Ctrl+Shift+V)';
  }
  function hintState(s){
    const tab=s.tabs.find(t=>t.id===s.activeTabId);
    const page=tab?.id+' '+tab?.url;
    if(page!==lastPage){lastPage=page;refreshHint();}
  }
  api.tabs.onState(hintState);api.tabs.get().then(hintState);
  const frame=$('#viewport-frame');
  const handle=document.createElement('div');handle.className='split-handle';frame.append(handle);
  function splitState(s) {
    handle.hidden=!s.splitId;
    handle.style.left='calc('+s.splitRatio*100+'% - '+(s.splitRatio*4)+'px)';
    $('#view-home').style.width=s.splitId ? handle.style.left : '';
    let home=frame.querySelector('.split-home');
    const partner=s.tabs?.find(t=>t.id===s.splitId);
    if(!partner || partner.url!==HOME_URL){home?.remove();return;}
    if(!home){
      home=document.createElement('form');home.className='split-home';
      const input=field(home,'Nouvel onglet','search');input.placeholder='Rechercher ou saisir une URL';
      home.onsubmit=async e=>{
        e.preventDefault();const query=input.value.trim();
        if(query){await api.tabs.select(state.splitId);await api.navigate('go',query);}
      };
      frame.append(home);
    }
    home.style.left='calc('+handle.style.left.slice(5,-1)+' + 4px)';
  }
  api.tabs.onState(splitState);api.tabs.get().then(splitState);
  handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);};
  handle.onpointermove=e=>{if(handle.hasPointerCapture(e.pointerId)){const r=frame.getBoundingClientRect(); const ratio=Math.min(.85,Math.max(.15,(e.clientX-r.left)/r.width)); splitState({...state,splitRatio:ratio});api.split(state.splitId,ratio);}};
  function showRelease(update){
    if(!update?.available)return;
    let badge=$('#release-badge');
    if(!badge){badge=button($('#hibernate').parentNode,'',()=>api.updates.open(update.url));badge.id='release-badge';badge.className='azot-btn';}
    badge.onclick=()=>api.updates.open(update.url);
    badge.textContent=update.version+' disponible';
  }
  api.updates.onAvailable(showRelease); api.updates.latest().then(showRelease);
})();
