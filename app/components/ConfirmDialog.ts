'use client';
export type ConfirmOptions={title?:string;detail?:string;ticket?:string;branch?:string;subject?:string;confirmLabel?:string;tone?:'success'|'warning'|'danger'|'primary'};
let active=false;
export function confirmRotaSmart(message:string,options:ConfirmOptions={}):Promise<boolean>{
 if(typeof document==='undefined'||active)return Promise.resolve(false);
 active=true;
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='rs-confirm-dialog';dialog.setAttribute('aria-labelledby','rs-confirm-title');
  const previous=document.activeElement as HTMLElement|null;
  function add(tag:string,text:string,cls='',parent:HTMLElement=dialog){const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.appendChild(el);return el;}
  const brand=add('div','RotaSmart','rs-confirm-brand');brand.setAttribute('aria-hidden','true');
  const title=add('h2',options.title||(/excluir|cancelar|substituir/i.test(message)?'Confirmar alteração':'Confirmar ação'));title.id='rs-confirm-title';
  if(options.ticket){const card=add('div','','rs-confirm-ticket');add('strong','#'+options.ticket+' · '+(options.branch||'Filial não informada'),'',card);add('p',options.subject||'Sem título','',card);}
  add('p',message,'rs-confirm-message');if(options.detail)add('small',options.detail,'rs-confirm-detail');
  const actions=add('div','','rs-confirm-actions');const cancel=add('button','Cancelar','rs-confirm-cancel',actions) as HTMLButtonElement;const ok=add('button',options.confirmLabel||'Confirmar','rs-confirm-ok '+(options.tone||(/excluir|cancelar|substituir/i.test(message)?'danger':'primary')),actions) as HTMLButtonElement;
  let settled=false;const finish=(result:boolean)=>{if(settled)return;settled=true;active=false;dialog.close();dialog.remove();if(previous?.isConnected)previous.focus();resolve(result);};
  cancel.onclick=()=>finish(false);ok.onclick=()=>finish(true);dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});dialog.addEventListener('close',()=>finish(false));document.body.appendChild(dialog);try{dialog.showModal();cancel.focus()}catch{finish(false)}
 });
}
