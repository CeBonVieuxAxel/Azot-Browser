const { ipcRenderer, webFrame } = require('electron');

ipcRenderer.on('memory:trim-tab', () => {
  webFrame.clearCache();
  globalThis.gc?.();
});

if (process.isMainFrame && /^https?:$/.test(location.protocol)) {
  const selector='input[type=password],input[type=email],input[autocomplete*="username" i],input[name*="user" i],input[name*="login" i],input[name*="email" i]';
  let host, anchor, request=0, verifying=false;
  function hide(){
    request++;host?.remove();host=null;anchor=null;
  }
  function position(){
    if(!host || !anchor?.isConnected)return hide();
    const rect=anchor.getBoundingClientRect();
    const width=Math.min(Math.max(rect.width,230),innerWidth-12);
    host.style.width=width+'px';
    host.style.left=Math.max(6,Math.min(rect.left,innerWidth-width-6))+'px';
    host.style.top=(rect.bottom+host.offsetHeight+6<innerHeight?rect.bottom+3:Math.max(4,rect.top-host.offsetHeight-3))+'px';
  }
  function fill(field,record){
    const inputs=[...document.querySelectorAll('input')].filter(el=>el.form===field.form && !el.disabled && !el.readOnly && el.getClientRects().length);
    const index=inputs.indexOf(field);
    if(index<0)return;
    const pass=field.type==='password'?field:inputs.slice(index+1).find(el=>el.type==='password');
    const user=field.type!=='password'?field:inputs.slice(0,index).reverse().find(el=>['text','email','tel','search'].includes(el.type));
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    for(const [el,value] of [[user,record.username],[pass,record.password]]){
      if(!el?.isConnected)continue;
      set.call(el,value);
      for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true,composed:true}));
    }
  }
  async function choose(field,id){
    const token=request;
    const record=await ipcRenderer.invoke('vault:inlineChoice',location.href,id);
    if(record && token===request && field.isConnected){fill(field,record);hide();}
  }
  function show(field,result){
    if(!result.locked && !result.accounts?.length){hide();return;}
    host?.remove();
    host=document.createElement('div');
    host.setAttribute('popover','manual');
    host.style.cssText='all:initial;position:fixed;inset:auto;margin:0;padding:0;border:0;background:transparent;color-scheme:light dark;';
    const shadow=host.attachShadow({mode:'closed'});
    const style=document.createElement('style');
    style.textContent='section{--surface:Canvas;--card:ButtonFace;--ink:CanvasText;--border:GrayText;--accent:Highlight;display:grid;max-height:180px;overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:3px}button{font:13px system-ui;text-align:left;background:var(--surface);color:var(--ink);border:1px solid transparent;border-radius:5px;padding:7px;overflow:hidden;text-overflow:ellipsis}button:hover,button:focus-visible{outline:none;background:var(--card);border-color:var(--accent)}';
    const list=document.createElement('section');
    for(const [name,value] of Object.entries(result.colors || {})) list.style.setProperty(name,value);
    shadow.append(style,list);
    function option(label,action){
      const button=document.createElement('button');button.textContent=label;
      button.onpointerdown=e=>e.preventDefault();
      button.onclick=async e=>{
        if(!e.isTrusted || !host || !field.isConnected)return;
        try{await action();}catch{hide();}
      };
      list.append(button);
    }
    if(result.locked)option(result.hello?'Déverrouiller Azot Vault (Windows Hello / PIN)':'Déverrouiller Azot Vault',async()=>{
      const token=request;
      verifying=true;
      try{
        const next=await ipcRenderer.invoke('vault:inlineUnlock',location.href,!result.hello);
        if(token!==request || !field.isConnected)return;
        if(next.accounts?.length===1)await choose(field,next.accounts[0].id);
        else show(field,next);
      }finally{verifying=false;}
    });
    else for(const account of result.accounts)option((account.username || 'Compte')+'  ••••••••',()=>choose(field,account.id));
    document.documentElement.append(host);host.showPopover();position();
  }
  async function inspect(e){
    const field=e.target;
    if(!e.isTrusted || !(field instanceof HTMLInputElement) || !field.matches(selector) ||
       field.disabled || field.readOnly || !['password','text','email','tel','search'].includes(field.type))return;
    if(field===anchor && host)return;
    hide();anchor=field;const token=request;
    try{
      const result=await ipcRenderer.invoke('vault:getSuggestionsForDomain',location.href);
      if(request===token && document.activeElement===field)show(field,result);
    }catch{if(request===token)hide();}
  }
  document.addEventListener('focusin',inspect,true);
  document.addEventListener('click',inspect,true);
  document.addEventListener('pointerdown',e=>{if(e.target!==host && e.target!==anchor)hide();},true);
  document.addEventListener('focusin',e=>{if(e.target!==anchor && e.target!==host)hide();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();},true);
  window.addEventListener('blur',()=>{if(!verifying)hide();});
  window.addEventListener('pagehide',hide);
  window.addEventListener('resize',()=>{if(host)position();});
  document.addEventListener('scroll',()=>{if(host)position();},true);
  ipcRenderer.on('vault:locked',hide);

  function activeVideo(){return [...document.querySelectorAll('video')].find(video=>!video.paused&&!video.ended&&video.readyState>=2);}
  function updatePictureInPicture(){ipcRenderer.send('media:pip-state',Boolean(activeVideo()));}
  document.addEventListener('play',updatePictureInPicture,{capture:true,passive:true});
  ipcRenderer.on('media:request-pip',()=>{const video=activeVideo();if(video?.requestPictureInPicture)video.requestPictureInPicture().catch(()=>{});});

  document.addEventListener('submit',event=>{
    if(!event.isTrusted)return;
    const form=event.target;
    const password=[...form.querySelectorAll('input[type=password]')].find(input=>input.value && !input.disabled);
    if(!password)return;
    const candidates=[...form.querySelectorAll('input')].filter(input=>input!==password&&!input.disabled&&['email','text','tel','search'].includes(input.type));
    const username=candidates.reverse().find(input=>input.value) || candidates[0];
    ipcRenderer.send('vault:save-suggestion',{title:document.title,url:location.href,username:username?.value||'',password:password.value});
  },true);
}
