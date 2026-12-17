"use client";
import {confirmRotaSmart} from "./ConfirmDialog";
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {useAuth} from "./AuthProvider";
import {getSupabaseBrowserClient} from "../lib/supabase/client";
import {useAppData,validateBackup,type BackupPayload} from "../data/AppDataContext";
const KEY="rotasmart_v9_beta2_workspace";
type Snapshot={revision:string;backup:BackupPayload};
const msg=(e:unknown)=>String((e as {message?:string})?.message||e);
// JSONB does not preserve object key order. Arrays (including route order) do.
export function canonicalJSON(value:unknown):string {return JSON.stringify(value,(_key,v:unknown)=>{if(v&&typeof v==="object"&&!Array.isArray(v)){const obj=v as Record<string,unknown>;return Object.fromEntries(Object.keys(obj).sort().map(k=>[k,obj[k]]));}return v;});}
const digest=(b:BackupPayload)=>canonicalJSON([b.tickets,b.technicians,b.branches,b.routeStartPoints,b.analysts]);
function parse(v:unknown):Snapshot{const x=v as Snapshot;if(!x||typeof x.revision!=="string"||!validateBackup(x.backup))throw Error("Carteira online incompatível. Não será sobrescrita.");return x;}
type Draft={base:string|null;backup:BackupPayload};
function readDraft(key:string):Draft|null{try{const d=JSON.parse(sessionStorage.getItem(key)||"null");return d&&validateBackup(d.backup)&&(d.base===null||typeof d.base==="string")?d:null}catch{return null}}
type Workspace={draftKey:string;restored:boolean;snapshot:Snapshot|null;remoteRevision:string|null;error:string;busy:boolean;save:(b:BackupPayload)=>Promise<void>;reload:()=>Promise<void>;reschedule:(ticket:string,oldDate:string,newDate:string,tech:string,revision:string)=>Promise<void>;};
const C=createContext<Workspace|null>(null);
export function SharedWorkspace({render}:{render:(backup:BackupPayload|undefined,revision:string,dataRevision:number)=>ReactNode}){
 const auth=useAuth(); const [snapshot,setSnapshot]=useState<Snapshot|null>(null);const [remoteRevision,setRemote]=useState<string|null>(null);const [loaded,setLoaded]=useState(false);const [error,setError]=useState("");const [busy,setBusy]=useState(false);const lock=useRef(false);const [mount,setMount]=useState(0);const [dataRevision,setDataRevision]=useState(0);
 const client=getSupabaseBrowserClient()!;const draftKey=`rotasmart-beta32-draft-${auth.user!.id}`;const [draft,setDraft]=useState<Draft|null>(null);const [restored,setRestored]=useState(false);
 async function read(){const {data,error}=await client.from("app_settings").select("value").eq("key",KEY).maybeSingle();if(error)throw error;return data?parse(data.value):null;}
 async function reload(initial=false){if(lock.current)return;lock.current=true;setBusy(true);try{const next=await read();const d=initial?readDraft(draftKey):null;if(!initial)sessionStorage.removeItem(draftKey);setDraft(d);setRestored(!!d&&d.base===(next?.revision??null));setSnapshot(next);setRemote(next?.revision??null);setMount(n=>n+1);setLoaded(true);setError("");}catch(e){setError(msg(e));}finally{lock.current=false;setBusy(false);}}
 useEffect(()=>{void reload(true);let alive=true;const timer=setInterval(async()=>{if(lock.current)return;lock.current=true;try{const next=await read();if(alive){setRemote(next?.revision??null);setError("");}}catch(e){if(alive)setError(msg(e));}finally{lock.current=false;}},5000);return()=>{alive=false;clearInterval(timer);};},[]);
 async function save(backup:BackupPayload){if(lock.current)throw Error("Consulta em andamento. Tente novamente.");if(!validateBackup(backup))throw Error("Backup inválido.");lock.current=true;setBusy(true);try{const next={revision:crypto.randomUUID(),backup};let result;if(snapshot){result=await client.from("app_settings").update({value:next}).eq("key",KEY).eq("value->>revision",snapshot.revision).select("value").maybeSingle();}else{result=await client.from("app_settings").insert({key:KEY,value:next}).select("value").single();}if(result.error)throw result.error;if(!result.data)throw Error("Conflito: outra sessão publicou primeiro. Exporte seu rascunho antes de receber a versão online.");const saved=parse(result.data.value);setSnapshot(saved);setRemote(saved.revision);setDraft(null);setRestored(false);setError("");}catch(e){setError(msg(e));throw e;}finally{lock.current=false;setBusy(false);}}
 async function reschedule(ticket:string,oldDate:string,newDate:string,tech:string,revision:string){
  if(lock.current||!snapshot||snapshot.revision!==revision||remoteRevision!==revision)throw Error("Carteira em sincronização ou alterada. Tente novamente.");
  lock.current=true;setBusy(true);
  try{const r=await client.rpc("rs_reschedule_v516",{p_ticket:ticket,p_old_date:oldDate,p_new_date:newDate,p_tech:tech,p_revision:revision});if(r.error)throw r.error;
   setRemote(String(r.data));
   const next=await read();if(!next)throw Error("Reagendamento enviado; não foi possível recarregar a carteira. Atualize antes de repetir.");
   sessionStorage.removeItem(draftKey);setDraft(null);setRestored(false);setSnapshot(next);setRemote(next.revision);setDataRevision(n=>n+1);setError("");
  }finally{lock.current=false;setBusy(false);}
 }
 if(!loaded)return <main style={{padding:24}}><h2>RotaSmart V9.0 Beta 5.1.10</h2><p>{error||"Carregando carteira compartilhada…"}</p><button className="btn secondary" disabled={busy} onClick={()=>void reload(true)}>Tentar novamente</button> <button className="btn secondary" onClick={()=>void auth.signOut()}>Sair</button></main>;
 if(draft&&draft.base!==(snapshot?.revision??null)&&!restored)return <main style={{padding:24}} role="alert"><h2>Rascunho de outra revisão</h2><p>A carteira online mudou. Exporte o rascunho anterior antes de continuar. Nenhuma alteração será mesclada automaticamente.</p><button className="btn secondary" onClick={()=>downloadDraft(draft.backup)}>Exportar rascunho anterior</button> <button className="btn secondary" onClick={()=>{if(confirm("Continuar com a versão online e descartar o rascunho desta aba?")){sessionStorage.removeItem(draftKey);setDraft(null)}}}>Continuar com versão online</button></main>;
 return <C.Provider value={{draftKey,restored,snapshot,remoteRevision,error,busy,save,reload:()=>reload(),reschedule}}>{render(restored?draft?.backup:snapshot?.backup,`workspace-${mount}`,dataRevision)}</C.Provider>;
}
function downloadDraft(backup:BackupPayload){const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="rotasmart-beta32-rascunho.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function usePublishedRevision(){const c=useContext(C);const {createBackup}=useAppData();return c?.snapshot&&!c.busy&&!c.error&&c.remoteRevision===c.snapshot.revision&&digest(createBackup())===digest(c.snapshot.backup)?c.snapshot.revision:null;}
export function useRescheduleWorkspace(){return useContext(C)?.reschedule;}
export function usePublishedWorkspace(){return !!usePublishedRevision();}
export function SharedWorkspaceBar(){
 const c=useContext(C)!;const {createBackup}=useAppData();const backup=createBackup();const current=digest(backup);const initialBaseline=useRef(c.restored?"unpublished":current);const dirty=current!==(c.snapshot?digest(c.snapshot.backup):initialBaseline.current);const changed=c.remoteRevision!==(c.snapshot?.revision??null);const [note,setNote]=useState("");const [working,setWorking]=useState(false);const failed=useRef("");const [retry,setRetry]=useState(0);
 useLayoutEffect(()=>{try{if(!dirty){sessionStorage.removeItem(c.draftKey);return;}sessionStorage.setItem(c.draftKey,JSON.stringify({base:c.snapshot?.revision??null,backup}));}catch{setNote("Não foi possível salvar rascunho no navegador. Exporte antes de sair.");}},[current,dirty,c.draftKey,c.snapshot?.revision]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue="";}};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 // Save only a stable local revision, using the existing server-side compare-and-swap.
 useEffect(()=>{if(!dirty||changed||c.busy||working||failed.current===current)return;const timer=setTimeout(()=>{setWorking(true);setNote("");void c.save(backup).catch(e=>{if(!msg(e).includes("Consulta em andamento")){failed.current=current;setNote(msg(e));}else setRetry(n=>n+1);}).finally(()=>setWorking(false));},1000);return()=>clearTimeout(timer);},[current,dirty,changed,c.busy,working,retry,c.snapshot?.revision]);

 function exportDraft(){const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="rotasmart-beta32-rascunho.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <div className="rs-sync-bar" style={{position:"sticky",top:0,zIndex:15,background:"#eef2ff",borderBottom:"1px solid #c7d2fe",padding:"8px 14px",display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",color:"#172554",fontSize:12}}><strong>V9.0 Beta 5.1.10 · {changed?"Conflito / nova revisão online":working||c.busy?"Sincronizando…":dirty?"Alterações aguardando salvamento":c.snapshot?"Carteira salva na nuvem":"Carteira de teste vazia"}</strong>{dirty&&failed.current===current&&!changed&&<button className="btn primary" disabled={working||c.busy} onClick={()=>{failed.current="";setRetry(n=>n+1)}}>Tentar salvar novamente</button>}{changed&&<button className="btn secondary" disabled={working||c.busy} onClick={async ()=>{if(!dirty||await confirmRotaSmart("Exporte o rascunho antes de descartar alterações locais. Receber a versão online?"))void c.reload()}}>Receber versão online</button>}<button className="btn secondary" onClick={exportDraft}>Exportar rascunho</button><span>{note||c.error||"Somente administrador · estoque online · use dados fictícios"}</span></div>;
}
