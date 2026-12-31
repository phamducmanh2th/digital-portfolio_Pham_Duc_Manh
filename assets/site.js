'use strict';
const one=(q,root=document)=>root.querySelector(q);
const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
for(const trigger of all('[data-open]')){
  trigger.onclick=()=>document.getElementById(trigger.dataset.open).showModal();
}
function closeDialog(box){
 if(box.id!=='credits'||reduce.matches||!box.animate){box.close();return;}
 if(box.dataset.closing)return;
 box.dataset.closing='true';
 box.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(9px) scale(.99)'}],
  {duration:180,easing:'ease-in',fill:'forwards'}).finished.then(()=>{box.close();delete box.dataset.closing;box.getAnimations().forEach(a=>a.cancel())},()=>{box.close();delete box.dataset.closing});
}
for (const box of all('dialog')){
 if(box.id==='credits'){
  box.querySelector('form').addEventListener('submit',e=>{e.preventDefault();closeDialog(box)});
  box.addEventListener('cancel',e=>{e.preventDefault();closeDialog(box)});
 }
  box.addEventListener('click',e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(box);
  });
}

// The background runs automatically, with a still version for reduced-motion users.
const root=document.documentElement,film=one('video'),lens=one('.lens');
const scene=document.body.classList.contains('work')?'work':document.body.classList.contains('home')?'home':'end';
const poses={
 home:[[0,0,1.025],[1.5,.3,1.09],[.4,.6,1.045]],
 work:[[0,0,1],[2,.5,1.07],[.3,1,1.025],[3,0,1.09],[.7,1.4,1.04],[2.2,.6,1.08]],
 end:[[0,0,1],[.8,.2,1.045],[1.4,.3,1.065],[.2,0,1.015],[.7,.5,1.035]]
};
function setShot(n){
 if(!lens||reduce.matches)return;
 const pose=poses[scene][n-1];
 if(!pose)return;
 const [x,y,scale]=pose;
 lens.style.scale=scale;
 lens.style.translate=x+'% '+y+'%';
}
let filmReady=false;
function sync(){
 const active=!reduce.matches&&!document.hidden&&!one('dialog[open]')&&!root.classList.contains('pdm-opening-active');
 root.classList.toggle('still',reduce.matches);
 root.classList.toggle('background-idle',!active);
 if(film){if(active&&filmReady)film.play().catch(()=>{});else film.pause();}
}
document.addEventListener('visibilitychange',sync);
all('dialog').forEach(box=>new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['open']}));
reduce.addEventListener('change',sync);
window.addEventListener('pageshow',sync);
window.addEventListener('pdm:opening-end',sync);
// Allow critical page assets to load before starting the decorative video.
const enableFilm=()=>setTimeout(()=>{filmReady=true;sync()},1000);
if(document.readyState==='complete')enableFilm();else window.addEventListener('load',enableFilm,{once:true});
sync();

const tabs=all('[role="tab"]');
if(tabs.length){
 let active=0;
 const prev=one('[data-reflect="-1"]'),next=one('[data-reflect="1"]');
 function reflect(i,focus=false){
  active=Math.max(0,Math.min(i,tabs.length-1));
  tabs.forEach((tab,j)=>{
   const isActive=j===active,panel=document.getElementById(tab.getAttribute('aria-controls'));
   tab.setAttribute('aria-selected',String(isActive));
   tab.tabIndex=isActive?0:-1;
   panel.hidden=!isActive;
   panel.classList.toggle('reveal',isActive);
  });
  prev.disabled=active===0;
  next.disabled=active===tabs.length-1;
  setShot(active+1);
  if(focus)tabs[active].focus();
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>reflect(i);
  tab.onkeydown=e=>{
   let target;
   switch(e.key){
    case 'ArrowLeft':target=(i+tabs.length-1)%tabs.length;break;
    case 'ArrowRight':target=(i+1)%tabs.length;break;
    case 'Home':target=0;break;
    case 'End':target=tabs.length-1;break;
    default:return;
   }
   e.preventDefault();reflect(target,true);
  };
 });
 prev.onclick=()=>reflect(active-1);
 next.onclick=()=>reflect(active+1);
 reflect(0);
}

if(one('.desk')){
 const picker=one('.desk select'),menu=all('.list a'),articles=all('article');
 const zoom=one('#zoom'),picture=one('.picture'),full=one('img',picture);
 let current,images=[],index=0;
 function select(){
    const id=location.hash.slice(1);
    const next=articles.find(a=>a.id===id)||articles[0];
    if(next===current)return;
    current=next;
    articles.forEach(a=>{a.hidden=a!==current;a.classList.remove('reveal')});
    current.classList.add('reveal');
    if(window.refreshReveals)window.refreshReveals(current);
    menu.forEach(a=>{
       if(a.hash==='#'+current.id)a.setAttribute('aria-current','true');
       else a.removeAttribute('aria-current');
    });
    picker.value=current.id;
    setShot(current.id.slice(-1));
    document.title=one('h1',current).textContent+' · Phạm Đức Mạnh';
    if(zoom.open)zoom.close();
    const strip=one('.strip',current);
    if(strip)strip.scrollLeft=0;
    refresh();
 }
 function change(id){
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    select();
    window.scrollTo({top:0,left:0,behavior:"instant"});
 }
 picker.onchange=()=>change(picker.value);
 for (const a of menu)a.onclick=e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
    e.preventDefault();change(a.hash.slice(1));
 };
 window.addEventListener('popstate',select);
 window.addEventListener('hashchange',select);
 function geometry(strip){
    const items=all('figure',strip);
    const step=items.length>1?items[1].getBoundingClientRect().left-items[0].getBoundingClientRect().left:strip.clientWidth;
    const gap=parseFloat(getComputedStyle(strip).columnGap)||0;
    const visible=Math.max(1,Math.round((strip.clientWidth+gap)/step));
    const start=step>0?Math.round(strip.scrollLeft/step):0;
    return {step,visible,start,total:items.length};
 }
 function refresh(){
    const strip=one('.strip',current);
    if(!strip)return;
    const {start,total,visible}=geometry(strip);
    one('output',current).textContent=(start+1)+(visible>1?'–'+Math.min(total,start+visible):'')+' / '+total;
    one('[data-jump="-1"]',current).disabled=start===0;
    one('[data-jump="1"]',current).disabled=start+visible>=total;
 }
 function move(dir){
    const strip=one('.strip',current);
    const {step,start,visible}=geometry(strip);
    strip.scrollTo({left:(start+dir*(current.id==='bai-3'?visible:1))*step,behavior:reduce.matches?'instant':'smooth'});
 }
 all('[data-jump]').forEach(b=>b.onclick=()=>move(+b.dataset.jump));
 for (const strip of all('.strip')){
    strip.onscroll=refresh;
    strip.onkeydown=e=>{
       if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
    };
 }
 window.addEventListener('resize',refresh);
 function display(delta){
    index=(index+delta+images.length)%images.length;
    picture.classList.remove('big');
    full.src=images[index].src;
    full.alt=images[index].alt;
    one('.zoomnav p').textContent=images[index].closest('figure').querySelector('figcaption strong')?.textContent || full.alt;
    for(const b of all('[data-zoom]'))b.hidden=images.length===1;
    picture.scrollTo(0,0);
 }
 for(const button of all('.proof'))button.onclick=()=>{
    images=all('.proof img',current);
    index=images.indexOf(one('img',button));
    display(0);
    zoom.showModal();
 };
 all('[data-zoom]').forEach(b=>b.onclick=()=>display(+b.dataset.zoom));
 full.onclick=()=>picture.classList.toggle('big');
 zoom.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();display(e.key==='ArrowRight'?1:-1)}
 };
 select();
}

// Progressive enhancement: content stays readable without scripts or reduced motion.
(function(){
 const items=all('[data-enter]');
 if(!('IntersectionObserver' in window)||reduce.matches)return;
 root.classList.add('motion-ready');
 const reveal=new IntersectionObserver(entries=>{
  if(root.classList.contains('pdm-opening-hold-content'))return;
  for(const e of entries)if(e.isIntersecting){e.target.classList.add('entered-view');reveal.unobserve(e.target);}
 },{threshold:0,rootMargin:'0px 0px -24px 0px'});
 window.refreshReveals=(scope=document)=>all('[data-enter]',scope).forEach(el=>{reveal.unobserve(el);reveal.observe(el)});
 window.refreshReveals();
 window.addEventListener('pdm:opening-reveal',()=>window.refreshReveals());
 const scenes=all('[data-scene]');
 const links=all('.section-nav a');
 const chapterObserver=new IntersectionObserver(entries=>{
  if(scene==='end')return; // reflection uses the stable, sticky-header-aware navigation below
  const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
  if(!visible)return;
  setShot(Number(visible.target.dataset.scene));
  links.forEach(a=>{if(a.hash==='#'+visible.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 },{rootMargin:'-22% 0px -43% 0px',threshold:0});
 scenes.forEach(el=>chapterObserver.observe(el));
 reduce.addEventListener('change',()=>{if(reduce.matches){root.classList.remove('motion-ready');lens.style.scale='';lens.style.translate='';}});
})();

// Reflection navigation: one active chapter, measured below both sticky bars.
(() => {
 const nav=one('.reflection-nav');
 if(!nav)return;
 const links=all('a[href^="#"]',nav);
 const sections=links.map(link=>document.getElementById(link.hash.slice(1)));
 if(sections.some(section=>!section))return;
 const header=one('header');
 let active=-1,frame=0,locked=null,settleTimer=0;
 function offset(){return (header?header.offsetHeight:0)+nav.offsetHeight+14}
 function topOf(el){
  let y=0;
  for(let node=el;node;node=node.offsetParent)y+=node.offsetTop;
  return y;
 }
 function select(index){
  if(index===active)return;
  active=index;
  links.forEach((link,i)=>i===index?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
  if(index>=0)setShot(Number(sections[index].dataset.scene));
 }
 function update(){
  frame=0;
  if(locked!==null)return;
  const line=window.scrollY+offset()+12;
  let current=-1;
  sections.forEach((section,i)=>{if(topOf(section)<=line)current=i});
  select(current);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 function unlock(){locked=null;clearTimeout(settleTimer);schedule()}
 function settle(){
  clearTimeout(settleTimer);
  settleTimer=setTimeout(()=>{
   if(locked===null)return;
   // Keep the requested chapter active until scrolling has actually stopped.
   locked=null;schedule();
  },180);
 }
 function go(index,writeHash){
  const section=sections[index];
  locked=index;
  select(index);
  if(writeHash && location.hash!==links[index].hash)history.pushState(null,'',links[index].hash);
  window.scrollTo({top:Math.max(0,topOf(section)-offset()),behavior:reduce.matches?'instant':'smooth'});
  settle();
 }
 links.forEach((link,i)=>link.addEventListener('click',event=>{
  if(event.button!==0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)return;
  event.preventDefault();go(i,true);
 }));
 window.addEventListener('scroll',()=>{if(locked!==null)settle();else schedule()},{passive:true});
 window.addEventListener('wheel',unlock,{passive:true});
 window.addEventListener('touchstart',unlock,{passive:true});
 window.addEventListener('keydown',event=>{
  if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)&&!event.target.closest('button,a,input,textarea,select,summary'))unlock();
 });
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('hashchange',()=>{
  const i=links.findIndex(link=>link.hash===location.hash);
  if(i>=0)go(i,false);else unlock();
 });
 const initial=links.findIndex(link=>link.hash===location.hash);
 if(initial>=0)requestAnimationFrame(()=>go(initial,false));else schedule();
})();

if(!reduce.matches && 'IntersectionObserver' in window){
 const stats=one('.summary-stats');
 if(stats){
  const obs=new IntersectionObserver(entries=>{if(!entries.some(e=>e.isIntersecting))return;
   obs.disconnect();const values=all('strong',stats).map(el=>[el,+el.textContent]);const start=performance.now();
   function frame(now){const t=Math.min(1,(now-start)/650);values.forEach(([el,n])=>el.textContent=Math.max(1,Math.ceil(n*t)));if(t<1)requestAnimationFrame(frame)}
   requestAnimationFrame(frame);
  },{threshold:.5});obs.observe(stats)
 }
}

// Keep the poem animation tied to its explicit open/close control.
const poem=one('.poem-fold');
if(poem){
 poem.addEventListener('toggle',()=>{
  if(poem.open&&!reduce.matches){
   poem.querySelectorAll('.stanza,.poet').forEach((el,i)=>el.animate(
    [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:550,delay:i*135,fill:'backwards',easing:'ease-out'}));
  }
 });
}

// V7 — Hào quang Đông Sơn và chim Lạc. Một canvas, hai lớp họa tiết lưu sẵn,
// giới hạn DPR và số chim; không có vòng lặp khi cửa sổ đóng.
(()=>{
 const dialog=one('#wish-dialog');
 if(!dialog)return;
 const canvas=one('#wish-art-canvas',dialog),message=one('#wish-message',dialog),next=one('.wish-next',dialog);
 const ctx=canvas.getContext('2d',{alpha:true});
 const wishes=[
  'Chúc bạn luôn giữ được niềm tin vào bản thân và nhiệt huyết trên con đường mình đã chọn.',
  'Mong những cố gắng thầm lặng hôm nay sẽ trở thành niềm tự hào của ngày mai.',
  'Chúc bạn đủ bản lĩnh để theo đuổi ước mơ, đủ kiên trì để trưởng thành và đủ bình yên để tận hưởng hành trình ấy.',
  'Cảm ơn bạn đã ghé thăm. Chúc bạn luôn bình an, học tập hiệu quả và vững bước trên hành trình của mình.',
  'Chúc bạn luôn giữ sự tò mò, tư duy độc lập và niềm vui khi khám phá những điều mới.'
 ].map(s=>s.normalize('NFC'));
 let index=-1,frame=0,playing=false,start=0,shown=false,w=0,h=0,dpr=1,outer=null,inner=null;
 const TAU=Math.PI*2,DURATION=3000;
 const ease=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
 // Hình chim cách điệu từ mô típ chim mỏ dài trên trống đồng, không dùng glyph font.
 function bird(c,x,y,scale,angle,flap=0,color='#f5d28a'){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.3;
  c.beginPath();c.moveTo(-17,2);c.lineTo(-7,-2);c.lineTo(2,-3);c.lineTo(7,-13);
  c.quadraticCurveTo(10,-18,15,-15);c.lineTo(26,-12);c.lineTo(15,-10);
  c.lineTo(11,-4);c.quadraticCurveTo(8,4,1,5);c.lineTo(-9,5);c.closePath();c.fill();
  c.beginPath();c.moveTo(-1,0);c.lineTo(-18,-16-flap);c.lineTo(-32,-22-flap);
  c.lineTo(-23,-8);c.lineTo(-13,3);c.lineTo(-2,4);c.closePath();c.fill();
  c.beginPath();c.moveTo(-6,3);c.lineTo(-23,11);c.lineTo(-34,10);c.lineTo(-19,2);c.closePath();c.fill();
  c.strokeStyle='#80531e';c.lineWidth=.85;c.beginPath();c.moveTo(-5,1);c.lineTo(-24,-16-flap);
  c.moveTo(-11,2);c.lineTo(-24,-9-flap);c.stroke();
  c.fillStyle='#173334';c.beginPath();c.arc(12,-14,1.05,0,TAU);c.fill();
  c.restore();
 }
 // Vòng nhạc cụ phong cách Đông Sơn: sao nhiều cánh, răng cưa, vòng chấm, chim.
 function layer(which){
  const c=document.createElement('canvas');c.width=c.height=640;const g=c.getContext('2d');if(!g)return c;
  g.translate(320,320);
  const ring=(r,color,width=2)=>{g.beginPath();g.arc(0,0,r,0,TAU);g.strokeStyle=color;g.lineWidth=width;g.stroke()};
  if(which==='outer'){
   const grad=g.createRadialGradient(0,0,145,0,0,300);grad.addColorStop(0,'#68441e');grad.addColorStop(.6,'#b37a30');grad.addColorStop(1,'#e5b95e');
   g.beginPath();g.arc(0,0,300,0,TAU);g.arc(0,0,151,0,TAU,true);g.fillStyle=grad;g.fill('evenodd');
   [152,163,178,229,241,255,283,295,299].forEach((r,i)=>ring(r,i%2?'#3c2813':'#ffe1a0',i===8?3:1.5));
   for(let i=0;i<60;i++){g.save();g.rotate(i*TAU/60);g.strokeStyle='#62431b';g.lineWidth=2;g.beginPath();g.moveTo(-5,-282);g.lineTo(0,-257);g.lineTo(5,-282);g.stroke();g.restore()}
   for(let i=0;i<48;i++){g.save();g.rotate(i*TAU/48);g.fillStyle='#f6d28a';g.beginPath();g.arc(0,-235,1.8,0,TAU);g.fill();g.restore()}
   for(let i=0;i<14;i++){g.save();g.rotate(i*TAU/14);bird(g,0,-204,1.29,0,0,'#ffdfa0');g.restore()}
  }else{
   const grad=g.createRadialGradient(0,0,6,0,0,158);grad.addColorStop(0,'#ffecaf');grad.addColorStop(.32,'#c99138');grad.addColorStop(.85,'#83521e');grad.addColorStop(1,'#c59b4f');
   g.fillStyle=grad;g.beginPath();g.arc(0,0,158,0,TAU);g.fill();
   [25,99,106,117,130,143,150,156].forEach((r,i)=>ring(r,i%2?'#f7d78c':'#694318',1.7));
   for(let n=0;n<36;n++){g.save();g.rotate(n*TAU/36);g.strokeStyle='#ffdf98';g.lineWidth=1.6;g.beginPath();g.moveTo(0,-129);g.lineTo(-4,-140);g.lineTo(4,-140);g.closePath();g.stroke();g.restore()}
   g.beginPath();for(let j=0;j<24;j++){const a=j*TAU/24-Math.PI/2,r=j%2?35:96;const x=Math.cos(a)*r,y=Math.sin(a)*r;j?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fillStyle='#ffe8a1';g.fill();g.strokeStyle='#6a4117';g.lineWidth=2;g.stroke();
   ring(17,'#80521d',2);g.fillStyle='#fff3c8';g.beginPath();g.arc(0,0,10,0,TAU);g.fill();
  }return c;
 }
 function resize(){
  if(!ctx||!dialog.open)return;
  const r=canvas.getBoundingClientRect();w=r.width;h=r.height;
  if(w<1||h<1)return;
  dpr=Math.min(window.devicePixelRatio||1,w<480?1.25:1.6);
  const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(!playing&&outer&&inner)draw(1);
 }
 function draw(progress){
  if(!ctx||!outer||!inner||w<1||h<1)return;
  const t=Math.max(0,Math.min(1,progress)),p=ease(t),cx=w/2,cy=h*.52;
  const radius=Math.min(h*.45,w*.26),size=radius*2/.9375;
  ctx.clearRect(0,0,w,h);
  const glow=ctx.createRadialGradient(cx,cy,2,cx,cy,radius*1.8);
  const pulse=t>=1?.23:.20+.30*Math.sin(Math.PI*t);
  glow.addColorStop(0,'rgba(255,224,153,'+pulse+')');glow.addColorStop(.4,'rgba(217,155,57,.13)');glow.addColorStop(1,'rgba(217,155,57,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(cx,cy);const scale=.80+.20*ease(t*3);ctx.scale(scale,scale);
  ctx.globalAlpha=.25+.75*ease(t*4);
  ctx.rotate(p*.52);ctx.drawImage(outer,-size/2,-size/2,size,size);
  ctx.rotate(-p*1.05);ctx.drawImage(inner,-size/2,-size/2,size,size);
  ctx.restore();
  // Hai luồng chim bay ra theo quỹ đạo cung, biến mất trước khi lời chúc ổn định.
  const count=w<480?4:6;
  for(let i=0;i<count;i++){
   const u=(t-.24-i*.043)/.58;if(u<=0||u>=1)continue;
   const sign=i%2===0?-1:1,k=Math.floor(i/2),v=ease(u);
   const x=cx+sign*(radius*.55+(w*.46-radius*.55)*v);
   const y=cy+radius*.35-radius*(.65+k*.17)*Math.sin(v*Math.PI*.70)-(k*8);
   const alpha=Math.min(1,u*6,(1-u)*5);
   ctx.save();ctx.globalAlpha=alpha*.65;
   const trail=ctx.createLinearGradient(x-sign*45,y+8,x,y);
   trail.addColorStop(0,'rgba(243,185,70,0)');trail.addColorStop(1,'#ffd783');
   ctx.strokeStyle=trail;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-sign*48,y+13);ctx.quadraticCurveTo(x-sign*20,y+2,x,y);ctx.stroke();ctx.restore();
   ctx.save();ctx.globalAlpha=alpha;bird(ctx,x,y,w<480?.65:.94,sign<0?Math.PI+.14:-.14,Math.sin(u*TAU*2)*3);ctx.restore();
  }
  // Một vòng bắt sáng duy nhất, không hạt pháo hoa hoặc hoa trang trí.
  if(t<.8){ctx.save();ctx.globalAlpha=.28*Math.sin(Math.PI*t/.8);ctx.strokeStyle='#ffdf9c';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,radius*(1+.65*p),0,TAU);ctx.stroke();ctx.restore();}
 }
 function reveal(){
  if(shown)return;shown=true;message.textContent=wishes[index];message.classList.remove('wish-reveal');void message.offsetWidth;message.classList.add('wish-reveal');
 }
 function finish(){if(frame)cancelAnimationFrame(frame);frame=0;playing=false;reveal();next.disabled=false;if(ctx&&dialog.open)draw(1);}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;playing=false;next.disabled=false;}
 function tick(now){
  if(!dialog.open){stop();return;}
  const t=Math.min(1,(now-start)/DURATION);draw(t);
  if(t>=.64)reveal();
  if(t<1)frame=requestAnimationFrame(tick);else finish();
 }
 function begin(){
  if(playing||!dialog.open)return;
  index=(index+1)%wishes.length;shown=false;message.classList.remove('wish-reveal');
  if(!ctx){reveal();return;}
  if(!outer){outer=layer('outer');inner=layer('inner');}
  resize();
  if(reduce.matches||document.hidden){finish();return;}
  message.textContent='';playing=true;next.disabled=true;start=performance.now();draw(0);frame=requestAnimationFrame(tick);
 }
 next.addEventListener('click',begin);
 new MutationObserver(()=>{if(dialog.open)begin();else stop()}).observe(dialog,{attributes:true,attributeFilter:['open']});
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
 dialog.addEventListener('close',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)finish()});
 reduce.addEventListener('change',()=>{if(reduce.matches&&playing)finish()});
})();

// V9: a home link inside the same site must not replay the new entrance.
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const a=event.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download'))return;
 try{const to=new URL(a.href,location.href),here=new URL(location.href);
 if(to.origin===here.origin&&to.pathname.replace(/[^/]*$/,'')===here.pathname.replace(/[^/]*$/,'')&&/index\.html$/.test(to.pathname)&&!to.hash){
 sessionStorage.setItem('pdm-v9-nav-home',JSON.stringify({time:Date.now(),href:to.href}));
 }}catch{}
});
