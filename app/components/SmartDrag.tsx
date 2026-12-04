"use client";
import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from "react";
export type DragSlot={group:string;index:number};
export type DragPreview={id:number;slot:DragSlot;height:number};
type Options={accept:(id:number,slot:DragSlot)=>boolean;drop:(id:number,slot:DragSlot)=>void};
// The data stays untouched until a valid pointer-up. Pointer events also support touch.
export function useSmartDrag(options:Options){
 const latest=useRef(options);latest.current=options;
 const [preview,setPreview]=useState<DragPreview|null>(null);
 const cleanup=useRef<(()=>void)|null>(null);
 const animationRoot=useRef<HTMLElement|null>(null);const before=useRef(new Map<string,DOMRect>());
 const capture=(root:HTMLElement)=>{animationRoot.current=root;before.current.clear();root.querySelectorAll<HTMLElement>('[data-rs-card]').forEach(el=>{const inner=el.firstElementChild as HTMLElement|null;if(inner&&el.dataset.rsId)before.current.set(el.dataset.rsId,inner.getBoundingClientRect());});};
 useLayoutEffect(()=>{const root=animationRoot.current;if(!root)return;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;root.querySelectorAll<HTMLElement>('[data-rs-card]').forEach(el=>{const inner=el.firstElementChild as HTMLElement|null;const previous=before.current.get(el.dataset.rsId||'');if(!inner||!previous||reduced)return;inner.getAnimations?.().forEach(a=>a.cancel());const now=inner.getBoundingClientRect();const dx=previous.left-now.left,dy=previous.top-now.top;if((dx||dy)&&typeof inner.animate==='function')inner.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:160,easing:'ease-out'});});before.current.clear();},[preview]);
 const cancel=()=>cleanup.current?.();
 useEffect(()=>()=>cleanup.current?.(),[]);
 const start=(e:ReactPointerEvent<HTMLElement>,id:number,initial:DragSlot)=>{
  if(e.button!==0||!e.isPrimary||cleanup.current)return;
  const card=e.currentTarget.closest<HTMLElement>('[data-rs-card]');const root=e.currentTarget.closest<HTMLElement>('[data-rs-drag-root]');if(!card||!root)return;
  e.preventDefault();e.stopPropagation();
  const rect=card.getBoundingClientRect(),px=e.clientX,py=e.clientY,pointer=e.pointerId;
  let x=px,y=py,active=false,slot=initial,valid=false,ghost:HTMLElement|null=null,frame=0,closed=false;
  const previousSelection=document.body.style.userSelect;
  const hit=()=>document.elementFromPoint(x,y);
  const locate=()=>{
   const target=hit();const list=target?.closest<HTMLElement>('[data-rs-group]');
   if(!list||!root.contains(list)){valid=false;return;}
   const group=list.dataset.rsGroup!;
   if(target?.closest('[data-rs-gap]')&&group===slot.group){valid=latest.current.accept(id,slot);return;}
   const cards=Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-rs-card]')).filter(el=>el.dataset.rsId!==String(id));
   let index=cards.length;
   for(let i=0;i<cards.length;i++){const r=cards[i].getBoundingClientRect();if(y<r.top+r.height/2){index=i;break;}}
   const next={group,index};valid=latest.current.accept(id,next);
   if(valid&&(next.group!==slot.group||next.index!==slot.index)){capture(root);slot=next;setPreview({id,slot,height:rect.height});}
  };
  const scroll=()=>{
   if(!active||closed)return;
   const target=hit();let el=target instanceof HTMLElement?target:null;
   const edge=(v:number,a:number,b:number)=>v<a+42?-Math.ceil((a+42-v)/5):v>b-42?Math.ceil((v-b+42)/5):0;
   let sy=false,sx=false;
   while(el&&el!==document.body){const r=el.getBoundingClientRect(),cs=getComputedStyle(el);if(!sy&&/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight){const d=edge(y,r.top,r.bottom);if(d){const old=el.scrollTop;el.scrollTop+=d;sy=old!==el.scrollTop;}}if(!sx&&/(auto|scroll)/.test(cs.overflowX)&&el.scrollWidth>el.clientWidth){const d=edge(x,r.left,r.right);if(d){const old=el.scrollLeft;el.scrollLeft+=d;sx=old!==el.scrollLeft;}}el=el.parentElement;}
   const dy=sy?0:edge(y,0,window.innerHeight),dx=sx?0:edge(x,0,window.innerWidth);if(dx||dy)window.scrollBy(dx,dy);
   if(sy||sx||dx||dy)locate();frame=requestAnimationFrame(scroll);
  };
  const move=(ev:PointerEvent)=>{
   if(ev.pointerId!==pointer)return;x=ev.clientX;y=ev.clientY;
   if(!active&&Math.hypot(x-px,y-py)<5)return;
   ev.preventDefault();
   if(!active){active=true;document.body.style.userSelect='none';ghost=card.cloneNode(true) as HTMLElement;ghost.removeAttribute('id');ghost.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));ghost.setAttribute('aria-hidden','true');ghost.setAttribute('inert','');Object.assign(ghost.style,{position:'fixed',left:'0',top:'0',width:`${rect.width}px`,height:`${rect.height}px`,margin:'0',zIndex:'2147483646',pointerEvents:'none',opacity:'.96',boxShadow:'0 12px 32px #17255440',border:'2px solid #6366f1',borderRadius:'12px',background:'#fff',boxSizing:'border-box',transition:'none'});document.body.appendChild(ghost);capture(root);setPreview({id,slot,height:rect.height});frame=requestAnimationFrame(scroll);}
   if(ghost)ghost.style.transform=`translate3d(${x-(px-rect.left)}px,${y-(py-rect.top)}px,0)`;
   locate();
  };
  const finish=(commit:boolean)=>{if(closed)return;closed=true;cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',abort);window.removeEventListener('keydown',key);window.removeEventListener('blur',blur);root.removeEventListener('lostpointercapture',abort);if(root.hasPointerCapture(pointer))root.releasePointerCapture(pointer);ghost?.remove();document.body.style.userSelect=previousSelection;cleanup.current=null;capture(root);setPreview(null);if(commit&&active&&valid&&latest.current.accept(id,slot))latest.current.drop(id,slot);};
  const up=(ev:PointerEvent)=>{if(ev.pointerId!==pointer)return;x=ev.clientX;y=ev.clientY;if(active){ev.preventDefault();locate();}finish(true);};
  const abort=(ev:PointerEvent)=>{if(ev.pointerId===pointer)finish(false);};const blur=()=>finish(false);const key=(ev:KeyboardEvent)=>{if(ev.key==='Escape'){ev.preventDefault();finish(false);}};
  cleanup.current=()=>finish(false);try{root.setPointerCapture(pointer);}catch{};
  window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',up);window.addEventListener('pointercancel',abort);window.addEventListener('keydown',key);window.addEventListener('blur',blur);root.addEventListener('lostpointercapture',abort);
 };
 return {preview,start,cancel};
}
export function SmartGap({height}:{height:number}){return <div data-rs-gap="" aria-label="Soltar chamado aqui" style={{height:Math.max(height,48),minHeight:48,boxSizing:'border-box',border:'2px dashed #818cf8',background:'#eef2ff',borderRadius:12,display:'grid',placeItems:'center',color:'#4338ca',fontSize:12,fontWeight:700,margin:0,transition:'background 140ms ease'}}><span>Soltar chamado aqui</span></div>}
export function insertAt<T>(items:T[],item:T,index:number){const next=[...items];next.splice(Math.max(0,Math.min(index,next.length)),0,item);return next;}
