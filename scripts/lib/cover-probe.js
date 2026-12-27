(()=>{
const W=innerWidth,H=innerHeight,out=[];
const vis=(e,cs)=>cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05;
const hidden=(e)=>{for(let n=e;n;n=n.parentElement){const cs=getComputedStyle(n);if(n.getAttribute&&n.getAttribute('aria-hidden')==='true')return true;if(!vis(n,cs))return true}return false};
const name=(e)=>((e.getAttribute&&e.getAttribute('aria-label'))||e.textContent||e.tagName).trim().replace(/\s+/g,' ').slice(0,18);
const ctrls=[];
const add=(sel,label)=>document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(r.width>4&&!hidden(e))ctrls.push({e,label,r})});
add('[aria-label="게임방으로"]','집 버튼');add('[data-listen]','듣기 버튼');add('[aria-label*="지도로"],[aria-label="놀이터로"]','지도 버튼');
document.querySelectorAll('[aria-live="polite"]').forEach(e=>{if(/comp/.test(e.className)&&/on/.test(e.className)){const r=e.getBoundingClientRect();if(r.width>4)ctrls.push({e,label:'칭찬 친구',r})}});
const content=[];
const collect=(doc,dx,dy)=>{
  doc.querySelectorAll('button,[role=button],img,svg,canvas,[data-opt],h1,h2,h3,p,span,b,label,div').forEach(e=>{
    if(e.tagName==='DIV'||e.tagName==='SPAN'){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return}
    if(e.closest&&e.closest('svg')&&e.tagName!=='svg'&&e.tagName!=='SVG')return;
    let r0=e.getBoundingClientRect();
    const tn=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());
    if(tn.length&&!/^(BUTTON|IMG|SVG|CANVAS)$/i.test(e.tagName)&&!e.matches('[role=button],[data-opt]')){const rg=doc.createRange();rg.setStartBefore(tn[0]);rg.setEndAfter(tn[tn.length-1]);r0=rg.getBoundingClientRect()}
    if(r0.width<10||r0.height<10)return;
    if(r0.width*r0.height>W*H*0.35)return;
    if(hidden(e))return;
    content.push({e,r:{left:r0.left+dx,top:r0.top+dy,right:r0.right+dx,bottom:r0.bottom+dy},txt:[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())});
  });
  doc.querySelectorAll('iframe').forEach(f=>{try{const r=f.getBoundingClientRect();if(f.contentDocument)collect(f.contentDocument,dx+r.left,dy+r.top)}catch{}});
};
collect(document,0,0);
const ov=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>6&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>6;
for(const c of ctrls)for(const x of content){if(c.e.contains(x.e)||x.e.contains(c.e))continue;if(ov(c.r,x.r))out.push(c.label+' ↔ '+name(x.e))}
/* 글자가 화면 밖으로 (옆으로 넘기는 줄 안은 빼고) */
for(const x of content){if(!x.txt)continue;const r=x.r;if(r.left<-6||r.right>W+6){let sc=false;for(let n=x.e.parentElement;n;n=n.parentElement){const o=getComputedStyle(n).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'){sc=true;break}}if(!sc)out.push('화면 밖 ↔ '+name(x.e))}}
return [...new Set(out)]})()