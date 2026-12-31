(()=>{'use strict';
 const root=document.documentElement, layer=document.getElementById('pdm-opening');
 const skip=document.getElementById('pdm-opening-skip');
 if(!layer||!skip)return;
 if(!root.classList.contains('pdm-opening-active')){layer.remove();return;}
 const drum=layer.querySelector('.drum'), cine=layer.querySelector('.cine'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let done=false, revealTimer=0, endTimer=0, hiddenSiblings=[];
 const contentReveal=()=>{if(root.classList.contains('pdm-opening-hold-content')){root.classList.remove('pdm-opening-hold-content');window.dispatchEvent(new Event('pdm:opening-reveal'));}};
 const finish=()=>{
  if(done)return;done=true;clearTimeout(revealTimer);clearTimeout(endTimer);clearTimeout(window.pdmOpeningGuard);
  contentReveal();root.classList.remove('pdm-opening-active','pdm-opening-preparing','pdm-opening-playing');
  hiddenSiblings.forEach(el=>el.inert=false);layer.setAttribute('aria-hidden','true');skip.tabIndex=-1;
  if(document.activeElement===skip)document.activeElement.blur();
  layer.remove();window.dispatchEvent(new Event('pdm:opening-end'));
 };
 try{
  layer.removeAttribute('aria-hidden');skip.tabIndex=0;
  hiddenSiblings=Array.from(document.body.children).filter(el=>el!==layer&&el.tagName!=='SCRIPT'&&!el.inert);
  hiddenSiblings.forEach(el=>el.inert=true);
  skip.addEventListener('click',finish);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!done){e.preventDefault();finish()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
  window.addEventListener('pagehide',finish,{once:true});
  if(reduce.addEventListener)reduce.addEventListener('change',()=>{if(reduce.matches)finish()});
  cine.addEventListener('animationend',e=>{if(e.target===cine&&e.animationName==='pdm-intro-stage-phase')finish()});
  (async()=>{
   if(reduce.matches||document.hidden){finish();return}
   let timer;
   const source=layer.querySelector('source');if(source)source.srcset=source.dataset.srcset;drum.src=drum.dataset.src;
   const ready=typeof drum.decode==='function'?drum.decode().then(()=>true,()=>false):Promise.resolve(drum.complete&&drum.naturalWidth>0);
   const ok=await Promise.race([ready,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),900)})]);clearTimeout(timer);
   if(done)return;if(!ok||!root.classList.contains('pdm-opening-active')){finish();return}
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(done)return;if(!root.classList.contains('pdm-opening-active')){finish();return}
    clearTimeout(window.pdmOpeningGuard);
    root.classList.remove('pdm-opening-preparing');root.classList.add('pdm-opening-playing');
    revealTimer=setTimeout(contentReveal,2130);endTimer=setTimeout(finish,3200);
   }));
  })().catch(finish);
 }catch{finish()}
})();