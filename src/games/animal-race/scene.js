/* 27번 의뢰서 6장: 경주 그림 (캔버스 한 장). 배경·길·문은 시범판(27_동물달리기_시범.html)의 makeBG·drawGate 를 그대로 옮김 (2027-01-01)
   더한 것: 바람 줄·「슝~」·무지개 꼬리·별 (부스터가 셀수록 많아짐). shadowBlur·filter 안 씀. 배경 4장은 화면 크기가 바뀔 때만 다시 그림 */
const INK='#3a3550',RAIN=['#ff7f9e','#ffb35c','#ffe066','#7fd88a','#7db4ff','#b79bf0'];
export function makeScene(cv,zoom=1){
const cx=cv.getContext('2d',{alpha:false});let W=0,H=0,D=1,BG=null,lanes=3,R=null;
const ell=(x,a,b,rx,ry,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill();};
const three=()=>R&&R.run.length===3;/* 2027-01-02: 셋이 달릴 때 서로 가리지 않게 조금 작게 + 줄마다 옆으로 더 벌림 */const LX=()=>three()?.68:.34;
const unit=()=>Math.min(W*.3*Math.min(zoom,1.45),H*.36*zoom)*(three()?.82:1); // zoom: 줄이 여럿인 낮은 화면에서 동물을 크게 (28번 달려라 멈춰라)
function layer(w,h,f){const c=document.createElement('canvas');c.width=Math.ceil(w*D);c.height=Math.ceil(h*D);const x=c.getContext('2d');x.scale(D,D);f(x,w,h);return{c,w,h};}

function wrap(x,w,a,r,f){for(const o of [0,-w,w])if(a+o+r>0&&a+o-r<w){x.save();x.translate(a+o,0);f();x.restore();}}
// 길: 뒤에서 앞으로 3줄. ty(lane) = 발 높이
const ROAD={top:.5,bot:.955};
function ty(l){const n=R.run.length,k=n-1-l;return ROAD.top+(ROAD.bot-ROAD.top)*((k+1)/n)-.03;} const sc=l=>1-.13*l;
function makeBG(tr){
  const w=Math.ceil(W*1.5),hz=H*ROAD.top,g=(x,h,...c)=>{const q=x.createLinearGradient(0,0,0,h);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q;},seed=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),n=R.run.length,pond=!!R.pond; /* 34번: 연못 (곤충 이어달리기) — 바다 길을 연못 색·부들·연잎으로 */
  const cloud=(x,a,b,k,c)=>{for(const q of [[-42,4,30],[-14,-12,38],[22,-6,34],[48,6,24]])ell(x,a+q[0]*k,b+q[1]*k,q[2]*k,q[2]*k*.8,c);x.fillStyle=c;x.beginPath();x.rect(a-44*k,b+4*k,94*k,20*k);x.fill();};
  BG={track:tr};
  BG.sky=layer(W,H,(x)=>{x.fillStyle=tr==='land'?g(x,hz,'#8fd3ff','#fdf3d4'):tr==='sea'?pond?g(x,hz,'#bfeaff','#e9f8dc'):g(x,H,'#8ee6f5','#3aa7dc','#1f6fb5'):g(x,H,'#6db8ff','#bfe2ff','#ffe6ef');x.fillRect(0,0,W,H);
    if(tr==='land'){ell(x,W*.8,H*.16,H*.085,H*.085,'rgba(255,255,255,.5)');ell(x,W*.8,H*.16,H*.06,H*.06,'#ffdf6b');}
    if(tr==='sea'&&!pond){x.fillStyle='rgba(255,255,255,.13)';for(let i=0;i<5;i++){x.beginPath();x.moveTo(W*(.08+i*.2),0);x.lineTo(W*(.16+i*.2),0);x.lineTo(W*(.06+i*.2),H*.7);x.lineTo(W*(-.1+i*.2),H*.7);x.fill();}}
    if(tr==='sky'){['#ff9aa8','#ffc98a','#fff0a0','#a9e6ae','#a3c8ff','#cdb2f5'].forEach((c,i)=>{x.strokeStyle=c;x.globalAlpha=.75;x.lineWidth=H*.016;x.beginPath();x.arc(W*.3,H*.62,H*(.47-i*.0158),Math.PI,0);x.stroke();});x.globalAlpha=1;}});
  BG.far=layer(w,H,(x)=>{for(let i=0;i<5;i++){const a=w*(i+.5)/5,r=w*.15;wrap(x,w,a,r*1.3,()=>{if(tr==='land'){ell(x,0,hz+H*.05,r*1.25,H*(.13+.06*(i%3)),i%2?'#a9d98c':'#98cf85');}else if(tr==='sea'){ell(x,0,hz+H*.06,r,H*(.12+.07*(i%3)),pond?(i%2?'#9bd6a0':'#86c98f'):i%2?'#3f9ccf':'#4aa8d8');}else cloud(x,0,H*(.16+.12*(i%3)),H/760,'rgba(255,255,255,.8)');});}
    if(tr==='land')for(let i=0;i<3;i++)wrap(x,w,w*(.2+i*.31),120,()=>cloud(x,0,H*(.14+.05*(i%2)),H/950,'rgba(255,255,255,.9)'));});
  BG.mid=layer(w,H,(x)=>{const N=7;for(let i=0;i<N;i++){const a=w*(i+.3+seed()*.4)/N,k=H/800*(.8+seed()*.5);wrap(x,w,a,130*k,()=>{
    if(tr==='land'){if(i%3===1){ell(x,-24*k,hz+2,34*k,26*k,'#6cb85f');ell(x,18*k,hz+4,40*k,32*k,'#7cc76b');}else{x.strokeStyle='#9a6a42';x.lineCap='round';x.lineWidth=13*k;x.beginPath();x.moveTo(0,hz+8);x.quadraticCurveTo(4*k,hz-50*k,-4*k,hz-92*k);x.moveTo(0,hz-50*k);x.lineTo(32*k,hz-90*k);x.stroke();ell(x,-20*k,hz-106*k,62*k,24*k,'#5aa85c');ell(x,32*k,hz-116*k,58*k,24*k,'#69b766');ell(x,4*k,hz-132*k,48*k,20*k,'#7cc76b');}}
    else if(pond){x.lineCap='round';for(let j=-2;j<3;j++){const h=(150-Math.abs(j)*26)*k,a=j*17*k,e=a+j*9*k;x.strokeStyle=j%2?'#5fae5a':'#4b9a55';x.lineWidth=8*k;x.beginPath();x.moveTo(a,hz+12);x.quadraticCurveTo(a,hz-h*.5,e,hz-h);x.stroke();if(i%2&&!(j%2)){x.strokeStyle='#a5673f';x.lineWidth=19*k;x.beginPath();x.moveTo(e,hz-h*.98);x.lineTo(e,hz-h*.98+32*k);x.stroke();}}}
    else if(tr==='sea'){const c=['#ff8fa8','#ffb35c','#57c79a'][i%3];x.strokeStyle=c;x.lineCap='round';if(i%3===2){x.lineWidth=12*k;for(let j=-1;j<2;j++){x.beginPath();x.moveTo(j*22*k,hz+12);x.bezierCurveTo(j*22*k+26*k,hz-40*k,j*22*k-26*k,hz-76*k,j*26*k+8*k,hz-(118-Math.abs(j)*24)*k);x.stroke();}}else{x.lineWidth=17*k;x.beginPath();x.moveTo(0,hz+12);x.lineTo(0,hz-76*k);x.moveTo(0,hz-18*k);x.quadraticCurveTo(-34*k,hz-22*k,-34*k,hz-62*k);x.moveTo(0,hz-30*k);x.quadraticCurveTo(32*k,hz-34*k,32*k,hz-80*k);x.stroke();}}
    else if(i%3===0){const y=H*(.2+.12*seed());x.strokeStyle='#8a6a8c';x.lineWidth=2.5*k;x.beginPath();x.moveTo(-22*k,y+36*k);x.lineTo(-11*k,y+76*k);x.moveTo(22*k,y+36*k);x.lineTo(11*k,y+76*k);x.stroke();ell(x,0,y,42*k,48*k,'#ff8f9f');ell(x,0,y,26*k,48*k,'#fff0c9');ell(x,0,y,10*k,48*k,'#ff8f9f');x.fillStyle='#b9814f';x.beginPath();x.roundRect?x.roundRect(-14*k,y+74*k,28*k,20*k,5*k):x.rect(-14*k,y+74*k,28*k,20*k);x.fill();}
    else cloud(x,0,hz-20*k,k*.95,'#ffffff');});}});
  BG.road=layer(w,H,(x)=>{const top=hz,bot=H,L=i=>top+(H*ROAD.bot-top)*i/n;
    if(tr==='land'){x.fillStyle='#86cc68';x.fillRect(0,top-8,w,bot-top+8);for(let i=0;i<n;i++){x.fillStyle=i%2?'#eccb92':'#f2d5a0';x.fillRect(0,L(i)+5,w,L(i+1)-L(i)-5);}x.fillStyle='#fffaf0';for(let i=1;i<n;i++)for(let a=0;a<12;a++)x.fillRect(w*a/12,L(i),w/12*.62,7);for(let i=0;i<46;i++){const r=seed()*n,a=seed()*w;ell(x,a,L(r)+8,3+seed()*4,2.4,'#d6ad6e');}x.fillStyle='#76bd5b';x.fillRect(0,H*ROAD.bot,w,H);for(let i=0;i<34;i++){const a=(i+.5)*w/34;x.beginPath();x.moveTo(a-9,H*ROAD.bot+1);x.lineTo(a-3,H*ROAD.bot-13);x.lineTo(a+2,H*ROAD.bot);x.lineTo(a+8,H*ROAD.bot-10);x.lineTo(a+12,H*ROAD.bot+1);x.fill();}}
    else if(tr==='sea'){x.fillStyle=pond?g(x,H,'#63c6c0','#63c6c0','#3c9fa6'):g(x,H,'#3aa7dc','#3aa7dc','#2a80c4');x.fillRect(0,top,w,bot-top);for(let i=0;i<n;i++){x.fillStyle=i%2?'rgba(255,255,255,.1)':'rgba(255,255,255,.2)';x.fillRect(0,L(i)+5,w,L(i+1)-L(i)-5);x.strokeStyle='rgba(255,255,255,.34)';x.lineWidth=5;x.lineCap='round';for(let j=0;j<7;j++){const a=w*(j+seed()*.6)/7,y=L(i)+(L(i+1)-L(i))*(.3+seed()*.5);x.beginPath();x.moveTo(a+20,y);x.lineTo(a+20+Math.min(70,w*.06),y);x.stroke();}}for(let i=0;i<=n-1;i++){const N=pond?14:48;for(let a=0;a<N;a++){const q=w*(a+.5)/N;if(!pond)ell(x,q,L(i)+3,w/48*.4,6,a%4<2?'#ffffff':'#ff8f7a');else{ell(x,q,L(i)+4,w/N*.34,9,'#4fa758');ell(x,q,L(i)+2,w/N*.32,7,a%2?'#8ed872':'#74c966');if(a%4===1){ell(x,q-7,L(i)-5,8,9,'#ff9dc0');ell(x,q+7,L(i)-5,8,9,'#ff9dc0');ell(x,q,L(i)-8,8,11,'#ffc4da');}}}}const mud=pond?'#8fcf6e':'#f4dca6';x.fillStyle=mud;x.fillRect(0,H*ROAD.bot,w,H);for(let i=0;i<24;i++)ell(x,w*(i+.5)/24,H*ROAD.bot+3,w/40,9,mud);}
    else{for(let i=0;i<n;i++){x.fillStyle=i%2?'rgba(255,255,255,.3)':'rgba(255,255,255,.48)';x.fillRect(0,L(i)+4,w,L(i+1)-L(i)-4);for(let a=0;a<30;a++)ell(x,w*(a+.5)/30,L(i)+5,w/30*.66,13,'rgba(255,255,255,.95)');}for(let a=0;a<22;a++)ell(x,w*(a+.5)/22,H*ROAD.bot+22,w/22*.8,36,'#ffffff');}});
}
/* 보이는 높이(y0~y1)만, 화소에 딱 맞춰 그림 — 느린 태블릿에서 가장 큰 몫이 배경이라 */
function scroll(l,off,y0,y1){const w=l.w,s=Math.max(0,Math.round(y0*D)),h=Math.min(l.c.height,Math.round(y1*D))-s;let a=Math.round((-((off%w)+w)%w)*D);cx.setTransform(1,0,0,1,0,0);for(;a<W*D;a+=l.c.width){const sx=Math.max(0,-a),q=Math.min(l.c.width-sx,Math.ceil(W*D-Math.max(0,a)));if(q>0)cx.drawImage(l.c,sx,s,q,h,a+sx,s,q,h);}cx.setTransform(D,0,0,D,0,0);}
function post(x,y,h,c){cx.fillStyle=c;cx.beginPath();cx.roundRect?cx.roundRect(x-8,y-h,16,h,8):cx.rect(x-8,y-h,16,h);cx.fill();cx.fillStyle='rgba(255,255,255,.4)';cx.fillRect(x-4,y-h+8,4,h-14);ell(cx,x,y-h,15,15,'#ffc93c');}
const GC={land:'#e5704e',sea:'#ff8f7a',sky:'#9a7fe0'};
function gateGeo(g,u){const X=W*.3+(g.x-R.cam)*u,yb=H*(ROAD.top)+6,yf=H*ROAD.bot-2;return{X,yb,yf,xb:X+u*LX()*R.run.length,h:u*1.2};}
function drawGate(g,u,front,end){const q=gateGeo(g,u);if(q.X<-u*2||q.X>W+u*2)return;const c=end?'#3a3550':GC[R.track];
  if(!front){if(end){const n=9;for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=i/n,b=(i+1)/n,xx=t=>q.X+(q.xb-q.X)*(1-t),yy=t=>q.yb+(q.yf-q.yb)*t,w=u*.13;cx.fillStyle=(i+j)%2?'#fff':'#3a3550';cx.beginPath();cx.moveTo(xx(a)+j*w,yy(a));cx.lineTo(xx(a)+(j+1)*w,yy(a));cx.lineTo(xx(b)+(j+1)*w,yy(b));cx.lineTo(xx(b)+j*w,yy(b));cx.fill();}}post(q.xb,q.yb,q.h*.72,c);return;}
  // 줄무늬 막대: 열리면 위로 올라감
  if(!end){const o=Math.min(1,g.open),L=Math.hypot(q.xb-q.X,q.yf-q.yb);if(o<1){cx.save();cx.globalAlpha=1-o*.9;cx.translate(0,-q.h*o);for(const k of [.3,.58]){cx.lineCap='round';cx.lineWidth=Math.max(7,u*.085);cx.strokeStyle='#fff';cx.beginPath();cx.moveTo(q.X,q.yf-q.h*k);cx.lineTo(q.xb,q.yb-q.h*k*.72);cx.stroke();cx.strokeStyle=c;cx.setLineDash([L/9,L/9]);cx.lineCap='butt';cx.stroke();cx.setLineDash([]);}cx.restore();}}
  post(q.X,q.yf,q.h,c);
  const bx=(q.X+q.xb)/2,t1=q.yf-q.h,t2=q.yb-q.h*.72;cx.strokeStyle=c;cx.lineWidth=7;cx.beginPath();cx.moveTo(q.X,t1);cx.lineTo(q.xb,t2);cx.stroke();const cols=['#ff7f9e','#ffc93c','#57bf6b','#4a86e8','#9561d8'];for(let i=0;i<5;i++){const t=(i+.5)/5,a=q.X+(q.xb-q.X)*t,b=t1+(t2-t1)*t,s=(1-.25*t)*Math.min(1,u/170);cx.fillStyle=cols[i];cx.beginPath();cx.moveTo(a-13*s,b);cx.lineTo(a+13*s,b);cx.lineTo(a,b+28*s);cx.fill();}
}
function star(x,y,r,c){cx.fillStyle=c;cx.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.5:r,a=-Math.PI/2+i*Math.PI/5;cx[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}cx.closePath();cx.fill();}
/* 바람: 화면 전체를 옆으로 스쳐 가는 줄 + 돌돌 말린 바람 */
function wind(m,u){const n=R.lite?4+(m.lv>>1):4+m.lv*2,sp=W*(1.5+.14*m.lv);cx.lineCap='round';
  for(let i=0;i<n;i++){const k=(i*.618)%1,len=u*(.5+.9*((i*.37)%1)),x=W+len-((R.t*sp*(.75+.5*k)+i*W*.43)%(W+len*2)),y=H*(.1+.83*((i*.414+.07)%1));cx.globalAlpha=.3+.4*k;cx.strokeStyle='#fff';cx.lineWidth=3+5*k;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+len,y);cx.stroke();}
  cx.globalAlpha=.8;cx.lineWidth=5;for(let i=0;i<Math.min(3,1+(m.lv>>1));i++){const x=W+u-((R.t*sp*.55+i*W*.5)%(W+u*2)),y=H*(.24+.2*i),r=u*.1;cx.beginPath();cx.moveTo(x+u*.75,y);cx.quadraticCurveTo(x+u*.3,y-r*.5,x,y);cx.arc(x,y-r,r,Math.PI*.5,Math.PI*1.9);cx.stroke();}
  cx.globalAlpha=1;}
/* 부스터 꼬리: 줄 → 무지개 */
function trail(m,u){const x=W*.3+(m.x-R.cam)*u-u*.3,y=H*ty(0)-u*.44-m.y*u,L=u*(.7+.16*R.lv)*Math.min(1,R.boost*2.5),n=R.lv>=3?RAIN.length:3,h=u*(R.lv>=3?.075:.06);cx.lineCap='round';cx.lineWidth=h;
  for(let i=0;i<n;i++){const o=(i-(n-1)/2)*h*(R.lv>=3?.98:2.6),w=Math.sin(R.t*16+i*.5)*u*.03;const g=cx.createLinearGradient(x-L,0,x,0);const c=R.lv>=3?RAIN[i]:'#ffffff';g.addColorStop(0,c+'00');g.addColorStop(.6,c);cx.strokeStyle=g;cx.beginPath();cx.moveTo(x-L,y+o-w);cx.quadraticCurveTo(x-L*.5,y+o+w*2,x,y+o);cx.stroke();}}
/* 31번: 수 징검다리. 밟은 돌은 노란색 + 수, 남은 돌은 흰색 + ? */
function drawStones(z,u){const y=H*ty(0)+u*.04;cx.textAlign='center';cx.textBaseline='middle';
  for(let k=0;k<=z.n;k++){const x=W*.3+(z.x+z.gap*k-R.cam)*u;if(x<-u||x>W+u)continue;const on=k<=z.at;
    ell(cx,x,y+u*.05,u*.6,u*.15,'rgba(58,53,80,.28)');ell(cx,x,y,u*.6,u*.15,on?'#e9a900':'#cfc8e0');ell(cx,x,y-u*.03,u*.57,u*.135,on?'#ffd95a':'#ffffff');
    cx.fillStyle=on?'#7a5200':'#8d86a3';cx.font=Math.round(u*.24)+'px Jua, sans-serif';cx.fillText(on?z.text[k]||'':'?',x,y-u*.02);}
  cx.textBaseline='alphabetic';}
/* 31번 로봇: 발 앞에서 굴러가는 공 */
function drawBall(b,u){const k=sc(b.l),r=u*.15*k,x=W*.3+(b.x-R.cam)*u+u*.34*b.l,y=H*ty(b.l)+u*.03;
  ell(cx,x,y+2,r*1.05,r*.22,'rgba(58,53,80,.25)');cx.save();cx.translate(x,y-r);cx.rotate(b.f/.15);ell(cx,0,0,r,r,'#ef4f4f');cx.fillStyle='rgba(255,255,255,.92)';cx.beginPath();cx.moveTo(0,0);cx.arc(0,0,r,-.5,.5);cx.fill();cx.beginPath();cx.moveTo(0,0);cx.arc(0,0,r,Math.PI-.5,Math.PI+.5);cx.fill();cx.restore();ell(cx,x-r*.35,y-r*1.4,r*.26,r*.16,'rgba(255,255,255,.7)');}
function draw(){
  const u=unit();cx.setTransform(D,0,0,D,0,0);const off=R.still?0:R.cam*u,hz=H*ROAD.top,air=R.track==='sky',low=air?H*.7:hz;scroll(BG.sky,0,0,air?H:hz);scroll(BG.far,off*.12,0,low);scroll(BG.mid,off*.4,0,air?low:hz+2);scroll(BG.road,off,hz-(air?16:8),H);
  const gs=R.gates.map(g=>[g,0]).concat([[{x:R.end},1]]),m=R.run[0],fx=!R.plain&&R.boost>0;gs.forEach(([g,e])=>drawGate(g,u,false,e));
  if(fx)wind(R,u);
  const sea=R.track!=='land';
  if(R.stones)drawStones(R.stones,u);
  for(let l=R.run.length-1;l>=0;l--){const r=R.run[l],k=sc(l),s=u*k,x=W*.3+(r.x-R.cam)*u+u*LX()*l,y=H*ty(l),go=r.v>.25||r.y>0||r.over,sh=go?r.go:r.idle;if(!sh)continue;const i=Math.floor(r.f*sh.n)%sh.n,z=s*400/280,fl=sea?-s*.03:0;
    if(!l&&fx)trail(m,u);
    ell(cx,x,y+2,s*.33*(1-Math.min(.5,r.y*.6)),s*.035,sea?'rgba(30,50,110,.14)':'rgba(90,50,30,.22)');
    cx.drawImage(sh.canvas,i*sh.size,0,sh.size,sh.size,x-z/2,y-z*(318/400)-r.y*s+fl,z,z);}
  if(R.ball)drawBall(R.ball,u);
  const X=x=>W*.3+(x-R.cam)*u,Y=h=>H*ty(0)-h*u;
  for(const s of R.stars){if(s.got)continue;const x=X(s.x);if(x<-40)continue;if(x>W+40)break;const y=Y(.4+s.h)+Math.sin(R.t*4+s.x)*u*.02;star(x,y,u*.1,'#ffffff');star(x,y,u*.08,'#ffc21f');}
  for(const d of R.sparks){cx.globalAlpha=Math.max(0,d.a);const lane=Math.floor(d.y),x=X(d.x),y=d.k==='star'?Y(d.y):H*ty(Math.min(lanes-1,lane))-(d.y-lane)*u;
    if(d.k==='star')star(x,y,d.r*u,d.c);else if(R.track==='sea'){cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.arc(x,y,d.r*u,0,7);cx.stroke();}else ell(cx,x,y,d.r*u,d.r*u*.8,R.track==='land'?'#fff3da':'#ffffff');}
  cx.globalAlpha=1;gs.forEach(([g,e])=>drawGate(g,u,true,e));
  /* 슝~ */
  if(fx&&!R.fair&&R.mode==='run'){const k=(R.t*.9)%1,x=X(m.x)-u*(.55+k*.9),y=Y(1.05+.25*k);cx.globalAlpha=Math.sin(k*Math.PI);cx.font=Math.round(u*(.2+.03*R.lv))+'px Jua, sans-serif';cx.textAlign='center';cx.lineJoin='round';cx.lineWidth=9;cx.strokeStyle='rgba(58,53,80,.45)';cx.strokeText(R.lv>=3?'슝슝~':'슝~',x,y);cx.fillStyle='#fff';cx.fillText(R.lv>=3?'슝슝~':'슝~',x,y);cx.globalAlpha=1;}
}
return {
  size(race){R=race;const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;const d=Math.min(1.5,devicePixelRatio||1);if(r.width!==W||r.height!==H||d!==D||!BG||BG.track!==R.track||lanes!==R.run.length){W=r.width;H=r.height;D=d;lanes=R.run.length;cv.width=W*D;cv.height=H*D;makeBG(R.track);}},
  draw(race){R=race;if(BG&&W)draw();},
  /** 구워 둘 그림 한 칸의 크기 */
  px:()=>Math.round(Math.min(340,Math.max(180,unit()*1.43*D))),
  clear(){for(const l of BG?[BG.sky,BG.far,BG.mid,BG.road]:[])l.c.width=l.c.height=0;BG=null;cv.width=cv.height=0;W=0;},
};
}
