/* Lightweight Golden Ripple. Never delays or intercepts the native action. */
(() => {
 'use strict';
 const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
 const selectors = 'nav a, .list a, .skill-map a, .actions a, a.cta, a.outline, a.download, a.scroll-cue, button:not(.opening-skip), summary';
 let active = null;
 function clear() {
   if (!active) return;
   active.remove();
   active = null;
 }
 function targetOf(event) {
   if (!(event.target instanceof Element)) return null;
   const el = event.target.closest(selectors);
   if (!el || el.matches(':disabled,[aria-disabled="true"]') || el.closest('[inert]')) return null;
   return el;
 }
 function flash(el, x, y) {
   if (motion.matches || document.documentElement.classList.contains('pdm-opening-active') || !el.isConnected) return;
   const {left, top, width, height} = el.getBoundingClientRect();
   if (!(width > 0 && height > 0)) return;
   clear();
   const withinX = Math.max(0, Math.min(width, x - left));
   const withinY = Math.max(0, Math.min(height, y - top));
   const overlay = document.createElement('span');
   const nav = !!el.closest('nav');
   overlay.className = 'golden-feedback' + (nav ? ' golden-feedback-nav' : '');
   overlay.setAttribute('aria-hidden','true');
   overlay.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;border-radius:${getComputedStyle(el).borderRadius};`;
   const effect = document.createElement('span');
   effect.className = 'golden-feedback-wave';
   if (!nav) {
     const radius = Math.hypot(Math.max(withinX,width-withinX), Math.max(withinY,height-withinY));
     const diameter = Math.max(24, radius*2);
     effect.style.cssText = `width:${diameter}px;height:${diameter}px;left:${withinX}px;top:${withinY}px;`;
   }
   overlay.appendChild(effect);
   (el.closest('dialog[open]') || document.body).appendChild(overlay);
   active = overlay;
   const done = () => { overlay.remove(); if (active === overlay) active = null; };
   effect.addEventListener('animationend',done,{once:true});
   setTimeout(done,400);
 }
 document.addEventListener('pointerdown',event => {
   if (!event.isPrimary || event.button !== 0) return;
   const el=targetOf(event);
   if(el) flash(el,event.clientX,event.clientY);
 },{passive:true});
 // Keyboard / assistive technology activation receives the same light feedback.
 document.addEventListener('click',event => {
   if(event.detail!==0) return;
   const el=targetOf(event);
   if(el) { const r=el.getBoundingClientRect(); flash(el,r.left+r.width/2,r.top+r.height/2); }
 });
 // Animate just the folder's newly revealed contents; preserve the poem's existing animation.
 document.addEventListener('toggle',event => {
   const d=event.target;
   if(motion.matches || !(d instanceof HTMLDetailsElement) || !d.open || d.classList.contains('poem-fold')) return;
   if(!d.closest('.folder-tree') && !d.closest('.assignment')) return;
   const children=Array.from(d.children).filter(child=>child.tagName!=='SUMMARY');
   children.forEach(child=>{
     if(typeof child.animate==='function') child.animate([{opacity:.15,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'ease-out'});
   });
 },true);
 window.addEventListener('scroll',clear,{passive:true,capture:true});
 window.addEventListener('resize',clear,{passive:true});
 window.addEventListener('pagehide',clear);
 if (motion.addEventListener) motion.addEventListener('change',clear);
})();
