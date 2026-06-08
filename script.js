const TOTAL=13;let cur=0;
function initNav(){const d=document.getElementById('dots');for(let i=0;i<TOTAL;i++){const e=document.createElement('div');e.className='dot'+(i===0?' on':'');e.onclick=()=>goTo(i);d.appendChild(e)}}
function goTo(n){if(n<0||n>=TOTAL)return;document.querySelectorAll('.slide').forEach((s,i)=>s.classList.toggle('on',i===n));document.querySelectorAll('.dot').forEach((d,i)=>d.classList.toggle('on',i===n));cur=n;document.getElementById('cnt').textContent=(n+1)+'/'+TOTAL;document.getElementById('fill').style.width=((n+1)/TOTAL*100)+'%';if(n===7)drawDiagram('svgStatic',null,-1);if(n===9){drawDiagram('svgSim',simData[simIdx].state,simData[simIdx].tIdx);renderTape()}}
function go(d){goTo(cur+d)}
document.addEventListener('DOMContentLoaded',()=>{initNav();document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1)});buildSim();drawDiagram('svgStatic',null,-1);drawDiagram('svgSim','q0',-1);renderTape()});

/* ============ SVG STATE DIAGRAM ============ */
const SP={q0:{x:100,y:130},q1:{x:280,y:130},q2:{x:470,y:180},q3:{x:650,y:180},q4:{x:820,y:180},q5:{x:470,y:400},q6:{x:100,y:400},qa:{x:280,y:400}};
const R=30;
const SCOL={q0:'#00e5ff',q1:'#ffffff',q2:'#c060ff',q3:'#c060ff',q4:'#c060ff',q5:'#c060ff',q6:'#ffffff',qa:'#00ff88'};
const TRANS=[
{f:'q0',t:'q1',label:'1|B,R'},
{f:'q1',t:'q1',label:'1|1,R',self:true,sa:-90},
{f:'q1',t:'q2',label:'0|0,R'},
{f:'q2',t:'q3',label:'1|Y,R'},
{f:'q3',t:'q3',label:'0|0,R\n1|1,R',self:true,sa:-90},
{f:'q3',t:'q4',label:'B|1,L'},
{f:'q4',t:'q4',label:'0|0,L\n1|1,L',self:true,sa:0},
{f:'q4',t:'q2',label:'Y|Y,R',curve:-70},
{f:'q2',t:'q5',label:'0|0,L'},
{f:'q5',t:'q5',label:'Y|1,L\n1|1,L\n0|0,L',self:true,sa:180},
{f:'q5',t:'q0',label:'B|B,R',curve:-120},
{f:'q0',t:'q6',label:'0|B,R'},
{f:'q6',t:'q6',label:'1|B,R',self:true,sa:180},
{f:'q6',t:'qa',label:'0|B,R'}
];

let flowAnimId=0;
function drawDiagram(svgId,activeState,activeTrans){
  const svg=document.getElementById(svgId);if(!svg)return;svg.innerHTML='';
  const ns='http://www.w3.org/2000/svg';
  // Defs
  const defs=el('defs');
  // Glow filter
  const glow=el('filter',{id:'glow',x:'-50%',y:'-50%',width:'200%',height:'200%'});
  glow.appendChild(el('feGaussianBlur',{in:'SourceGraphic',stdDeviation:'4',result:'blur'}));
  glow.appendChild(el('feComposite',{in:'SourceGraphic',in2:'blur',operator:'over'}));
  defs.appendChild(glow);
  // Strong glow
  const sg=el('filter',{id:'sglow',x:'-50%',y:'-50%',width:'200%',height:'200%'});
  sg.appendChild(el('feGaussianBlur',{in:'SourceGraphic',stdDeviation:'8',result:'blur'}));
  sg.appendChild(el('feComposite',{in:'SourceGraphic',in2:'blur',operator:'over'}));
  defs.appendChild(sg);
  // Arrow markers
  ['ah','ahA','ahP'].forEach((id,i)=>{
    const cols=['rgba(255,255,255,.4)','#00e5ff','#c060ff'];
    const mk=el('marker',{id,viewBox:'0 0 12 8',refX:'11',refY:'4',markerWidth:i===1?10:8,markerHeight:i===1?8:6,orient:'auto-start-reverse'});
    mk.appendChild(el('path',{d:'M0 0 L12 4 L0 8 Z',fill:cols[i]}));
    defs.appendChild(mk);
  });
  // Flow particle gradient
  const lg=el('linearGradient',{id:'flowGrad',x1:'0%',y1:'0%',x2:'100%',y2:'0%'});
  ['0%','40%','50%','60%','100%'].forEach((o,i)=>{
    const c=i>=1&&i<=3?'rgba(0,229,255,.9)':'rgba(0,229,255,0)';
    const an=el('animate',{attributeName:'offset',values:i===0?'0;0':i===1?'0;.35':i===2?'0;.5':i===3?'0;.65':'0;1',dur:'1.5s',repeatCount:'indefinite'});
    const s=el('stop',{offset:o,'stop-color':c});s.appendChild(an);lg.appendChild(s);
  });
  defs.appendChild(lg);
  svg.appendChild(defs);

  // Subroutine box
  const pad=60;
  const sxs=[SP.q2.x,SP.q3.x,SP.q4.x,SP.q5.x],sys=[SP.q2.y,SP.q3.y,SP.q4.y,SP.q5.y];
  const bx=Math.min(...sxs)-pad,by=Math.min(...sys)-pad,bw=Math.max(...sxs)-Math.min(...sxs)+pad*2,bh=Math.max(...sys)-Math.min(...sys)+pad*2;
  // Box glow
  svg.appendChild(el('rect',{x:bx-2,y:by-2,width:bw+4,height:bh+4,fill:'none',stroke:'rgba(192,96,255,.08)',rx:'20','stroke-width':'6',filter:'url(#glow)'}));
  svg.appendChild(el('rect',{x:bx,y:by,width:bw,height:bh,fill:'rgba(192,96,255,.03)',stroke:'rgba(192,96,255,.18)',rx:'18','stroke-width':'1.5'}));
  const stxt=el('text',{x:bx+16,y:by+20,fill:'rgba(192,96,255,.5)','font-size':'12','font-family':'Inter','font-weight':'700','letter-spacing':'2'});
  stxt.textContent='COPY SUBROUTINE';svg.appendChild(stxt);

  // Draw transitions
  TRANS.forEach((t,i)=>{
    const isAct=i===activeTrans;
    const from=SP[t.f],to=SP[t.t];
    const isSub=t.f.match(/q[2-5]/)||t.t.match(/q[2-5]/);
    if(t.self)drawSelf(svg,from.x,from.y,t.sa,t.label,isAct,isSub);
    else if(t.curve!==undefined)drawCurve(svg,from,to,t.curve,t.label,isAct,isSub);
    else drawLine(svg,from,to,t.label,isAct,isSub);
  });

  // Start arrow
  const sa=el('path',{d:`M${SP.q0.x-R-45} ${SP.q0.y} L${SP.q0.x-R-2} ${SP.q0.y}`,stroke:'rgba(255,255,255,.5)','stroke-width':'2.5','marker-end':'url(#ah)',fill:'none'});
  svg.appendChild(sa);
  const stL=el('text',{x:SP.q0.x-R-32,y:SP.q0.y-12,fill:'rgba(255,255,255,.4)','font-size':'10','font-family':'Inter','font-weight':'600','text-anchor':'middle'});
  stL.textContent='start';svg.appendChild(stL);

  // States
  Object.keys(SP).forEach(key=>{
    const p=SP[key],isAct=key===activeState||(key==='qa'&&activeState==='qaccept'),col=SCOL[key];
    const isSub=/q[2-5]/.test(key);
    // Outer glow ring for active
    if(isAct){
      const gr=el('circle',{cx:p.x,cy:p.y,r:R+8,fill:'none',stroke:col,'stroke-width':'2',opacity:'.3'});
      gr.appendChild(el('animate',{attributeName:'r',values:(R+6)+';'+(R+14)+';'+(R+6),dur:'2s',repeatCount:'indefinite'}));
      gr.appendChild(el('animate',{attributeName:'opacity',values:'.3;.1;.3',dur:'2s',repeatCount:'indefinite'}));
      svg.appendChild(gr);
      // Rotating glow
      const rg=el('circle',{cx:p.x,cy:p.y,r:R+4,fill:'none',stroke:col,'stroke-width':'1.5',opacity:'.2','stroke-dasharray':'8 20'});
      rg.appendChild(el('animateTransform',{attributeName:'transform',type:'rotate',values:`0 ${p.x} ${p.y};360 ${p.x} ${p.y}`,dur:'4s',repeatCount:'indefinite'}));
      svg.appendChild(rg);
    }
    // Main circle shadow
    svg.appendChild(el('circle',{cx:p.x,cy:p.y,r:R,fill:'rgba(14,14,24,.95)',stroke:isAct?col:isSub?'rgba(192,96,255,.4)':'rgba(255,255,255,.2)','stroke-width':isAct?'3':'2',filter:isAct?'url(#sglow)':'none'}));
    // Accept double circle
    if(key==='qa'){svg.appendChild(el('circle',{cx:p.x,cy:p.y,r:R-6,fill:'none',stroke:isAct?col:'rgba(0,255,136,.3)','stroke-width':isAct?'2.5':'1.5',filter:isAct?'url(#glow)':'none'}))}
    // Inner gradient fill for active
    if(isAct){svg.appendChild(el('circle',{cx:p.x,cy:p.y,r:R-1,fill:key==='qa'?'rgba(0,255,136,.08)':'rgba(0,229,255,.1)',stroke:'none'}))}
    // Label
    const txt=el('text',{x:p.x,y:p.y+1,'font-family':'JetBrains Mono,monospace','font-size':key==='qa'?'13':'16','font-weight':'700',fill:isAct?col:'#e8e8f4','text-anchor':'middle','dominant-baseline':'central','pointer-events':'none'});
    txt.textContent=key==='qa'?'q_acc':key;svg.appendChild(txt);
  });
}

function drawLine(svg,from,to,label,active,isSub){
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.sqrt(dx*dx+dy*dy),ux=dx/d,uy=dy/d;
  const x1=from.x+ux*(R+2),y1=from.y+uy*(R+2),x2=to.x-ux*(R+8),y2=to.y-uy*(R+8);
  const mk=active?'url(#ahA)':isSub?'url(#ahP)':'url(#ah)';
  // Glow under-line for active
  if(active){svg.appendChild(el('line',{x1,y1,x2,y2,stroke:'rgba(0,229,255,.2)','stroke-width':'8',fill:'none',filter:'url(#glow)'}))}
  svg.appendChild(el('line',{x1,y1,x2,y2,stroke:active?'#00e5ff':isSub?'rgba(192,96,255,.3)':'rgba(255,255,255,.18)','stroke-width':active?'3':'2','marker-end':mk,fill:'none',filter:active?'url(#glow)':'none'}));
  // Flow particles on active
  if(active)addFlowParticles(svg,`M${x1} ${y1} L${x2} ${y2}`);
  addLabel(svg,(x1+x2)/2-uy*18,(y1+y2)/2+ux*18,label,active);
}

function drawCurve(svg,from,to,bend,label,active,isSub){
  const mx=(from.x+to.x)/2,my=(from.y+to.y)/2;
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.sqrt(dx*dx+dy*dy);
  const nx=-dy/d,ny=dx/d,cpx=mx+nx*bend,cpy=my+ny*bend;
  const a1=Math.atan2(cpy-from.y,cpx-from.x),a2=Math.atan2(cpy-to.y,cpx-to.x);
  const x1=from.x+Math.cos(a1)*(R+2),y1=from.y+Math.sin(a1)*(R+2);
  const x2=to.x+Math.cos(a2)*(R+8),y2=to.y+Math.sin(a2)*(R+8);
  const pathD=`M${x1} ${y1} Q${cpx} ${cpy} ${x2} ${y2}`;
  const mk=active?'url(#ahA)':isSub?'url(#ahP)':'url(#ah)';
  if(active){svg.appendChild(el('path',{d:pathD,stroke:'rgba(0,229,255,.2)','stroke-width':'8',fill:'none',filter:'url(#glow)'}))}
  svg.appendChild(el('path',{d:pathD,stroke:active?'#00e5ff':isSub?'rgba(192,96,255,.3)':'rgba(255,255,255,.18)','stroke-width':active?'3':'2','marker-end':mk,fill:'none',filter:active?'url(#glow)':'none'}));
  if(active)addFlowParticles(svg,pathD);
  addLabel(svg,cpx,cpy-16,label,active);
}

function drawSelf(svg,cx,cy,angleDeg,label,active,isSub){
  const a=angleDeg*Math.PI/180,lr=R*.85;
  const lcx=cx+Math.cos(a)*(R+lr),lcy=cy+Math.sin(a)*(R+lr);
  const col=active?'#00e5ff':isSub?'rgba(192,96,255,.3)':'rgba(255,255,255,.18)';
  if(active){svg.appendChild(el('circle',{cx:lcx,cy:lcy,r:lr,fill:'none',stroke:'rgba(0,229,255,.15)','stroke-width':'6',filter:'url(#glow)'}))}
  svg.appendChild(el('circle',{cx:lcx,cy:lcy,r:lr,fill:'none',stroke:col,'stroke-width':active?'3':'2',filter:active?'url(#glow)':'none'}));
  // Self-loop arrowhead
  const aa=a+Math.PI/3;
  const ax=lcx+Math.cos(aa)*lr,ay=lcy+Math.sin(aa)*lr;
  const sz=active?7:5;
  const pa=aa+Math.PI/2;
  svg.appendChild(el('polygon',{points:`${ax},${ay} ${ax+Math.cos(pa+.4)*sz},${ay+Math.sin(pa+.4)*sz} ${ax+Math.cos(pa-.4)*sz},${ay+Math.sin(pa-.4)*sz}`,fill:col}));
  addLabel(svg,lcx+Math.cos(a)*(lr+14),lcy+Math.sin(a)*(lr+14),label,active);
}

function addFlowParticles(svg,pathD){
  for(let i=0;i<3;i++){
    const c=el('circle',{r:'3',fill:'#00e5ff',opacity:'0'});
    const mp=el('animateMotion',{dur:'1.2s',repeatCount:'indefinite',begin:(i*0.4)+'s',path:pathD});
    c.appendChild(mp);
    c.appendChild(el('animate',{attributeName:'opacity',values:'0;.8;0',dur:'1.2s',repeatCount:'indefinite',begin:(i*0.4)+'s'}));
    c.appendChild(el('animate',{attributeName:'r',values:'2;4;2',dur:'1.2s',repeatCount:'indefinite',begin:(i*0.4)+'s'}));
    svg.appendChild(c);
  }
}

function addLabel(svg,x,y,label,active){
  const lines=label.split('\n');
  const lh=14,totalH=lines.length*lh;
  const maxW=Math.max(...lines.map(l=>l.length))*7+16;
  // Background chip
  //svg.appendChild(el('rect',{x:x-maxW/2,y:y-totalH/2-4,width:maxW,height:totalH+6,rx:'6',fill:active?'rgba(0,20,30,.9)':'rgba(10,10,20,.85)',stroke:active?'rgba(0,229,255,.3)':'rgba(255,255,255,.06)','stroke-width':'1'}));
  lines.forEach((line,i)=>{
    const t=el('text',{x,y:y+i*lh-(lines.length-1)*lh/2+1,'font-family':'JetBrains Mono,monospace','font-size':'10','font-weight':'600',fill:active?'#00e5ff':'rgba(255,255,255,.55)','text-anchor':'middle','dominant-baseline':'central',filter:active?'url(#glow)':'none'});
    t.textContent=line;svg.appendChild(t);
  });
}

function el(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);if(attrs)Object.keys(attrs).forEach(k=>e.setAttribute(k,attrs[k]));return e}

/* ============ TM ENGINE ============ */
const TM={
  q0:{'1':['q1','B','R'],'0':['q6','B','R']},
  q1:{'1':['q1','1','R'],'0':['q2','0','R']},
  q2:{'1':['q3','Y','R'],'0':['q5','0','L']},
  q3:{'0':['q3','0','R'],'1':['q3','1','R'],'B':['q4','1','L']},
  q4:{'0':['q4','0','L'],'1':['q4','1','L'],'Y':['q2','Y','R']},
  q5:{'Y':['q5','1','L'],'1':['q5','1','L'],'0':['q5','0','L'],'B':['q0','B','R']},
  q6:{'1':['q6','B','R'],'0':['qaccept','B','R'],'B':['qaccept','B','R']}
};

function findTI(from,to,rd,wr,mv){
  const lbl=rd+'|'+wr+','+mv;
  for(let i=0;i<TRANS.length;i++){
    const t=TRANS[i],tt=t.t==='qa'?'qaccept':t.t;
    if(t.f===from&&tt===to){for(const l of t.label.split('\n'))if(l.trim()===lbl)return i}
  }
  return -1;
}

function getPhase(state){
  if(state==='q0')return{name:'Main Controller',color:'#00e5ff'};
  if(state==='q1')return{name:'Scanning Right',color:'#ffffff'};
  if(state==='q2'||state==='q3'||state==='q4')return{name:'Copy Subroutine',color:'#c060ff'};
  if(state==='q5')return{name:'Restoring Markers',color:'#c060ff'};
  if(state==='q6')return{name:'Cleanup Phase',color:'#ffd740'};
  if(state==='qaccept')return{name:'✓ Accepted',color:'#00ff88'};
  return{name:'Running',color:'#fff'};
}

/* ============ SIMULATION ============ */
let simData=[],simIdx=0,autoTmr=null,simSpeed=600;

function buildSim(){
  simData=[];
  let tape=['1','1','0','1','1','1','0','B','B','B','B','B','B','B'];
  let head=0,state='q0',step=0;
  simData.push({tape:[...tape],head,state,step:0,rd:tape[0],wr:'—',mv:'—',tIdx:-1,desc:'Initial configuration. Head at position 0, state q0.',action:'Ready to begin multiplication of 2 × 3'});
  while(state!=='qaccept'&&step<300){
    const sym=head>=0&&head<tape.length?tape[head]:'B';
    const tr=TM[state];if(!tr||!tr[sym])break;
    const[ns,ws,dir]=tr[sym];
    const ti=findTI(state,ns,sym,ws,dir);
    const os=state;
    tape[head]=ws;
    const desc=mkDesc(os,ns,sym,ws,dir,step+1);
    const action=mkAction(os,ns,sym,ws,dir);
    head+=dir==='R'?1:-1;
    if(head<0){tape.unshift('B');head=0;simData.forEach(d=>d.head++)}
    while(head>=tape.length)tape.push('B');
    state=ns;step++;
    simData.push({tape:[...tape],head,state,step,rd:sym,wr:ws,mv:dir,tIdx:ti,desc,action});
  }
}

function mkAction(f,t,r,w,d){
  if(f==='q0'&&r==='1')return'Erasing multiplicand symbol → entering scan phase';
  if(f==='q0'&&r==='0')return'Multiplicand exhausted → cleanup begins';
  if(f==='q1'&&t==='q1')return'Scanning right past multiplicand';
  if(f==='q1'&&t==='q2')return'Reached separator → entering Copy Subroutine';
  if(f==='q2'&&r==='1')return'Marking 1 as Y for copy tracking';
  if(f==='q2'&&t==='q5')return'All symbols copied → restoring markers';
  if(f==='q3'&&r==='B')return'Writing copied 1 to output area';
  if(f==='q3')return'Scanning right to find blank in output';
  if(f==='q4'&&r==='Y')return'Found Y marker → copy next symbol';
  if(f==='q4')return'Moving left to locate Y marker';
  if(f==='q5'&&r==='Y')return'Restoring Y back to 1';
  if(f==='q5'&&r==='B')return'Restoration complete → return to main';
  if(f==='q5')return'Moving left during restoration';
  if(f==='q6')return'Erasing remaining separator/symbol';
  return`${f} → ${t}`;
}

function mkDesc(f,t,r,w,d,s){
  const dir=d==='R'?'Right':'Left';
  return`Step ${s}: δ(${f}, ${r}) = (${t}, ${w}, ${dir})`;
}

/* ============ TAPE RENDER ============ */
function renderTape(){
  const row=document.getElementById('tapeRow');if(!row)return;
  const d=simData[simIdx];if(!d)return;
  row.innerHTML='';
  d.tape.forEach((s,i)=>{
    const c=document.createElement('div');
    c.className='tc';
    if(i===d.head)c.classList.add('act');
    c.textContent=s;
    // Color coding
    if(s==='Y')c.classList.add('tc-y');
    else if(s==='B'&&i!==d.head)c.classList.add('tc-b');
    row.appendChild(c);
  });
  // Head pointer
  const arr=document.getElementById('headArr');
  const cellW=48,totalW=d.tape.length*cellW;
  arr.style.left=(d.head*cellW+cellW/2-totalW/2)+'px';

  // Info panel
  document.getElementById('sState').textContent=d.state;
  document.getElementById('sState').style.color=getPhase(d.state).color;
  document.getElementById('sRead').textContent=d.rd;
  document.getElementById('sWrite').textContent=d.wr;
  document.getElementById('sMove').textContent=d.mv;
  document.getElementById('sStep').textContent=d.step;
  document.getElementById('sDesc').textContent=d.desc;

  // Phase & action
  const ph=getPhase(d.state);
  const phEl=document.getElementById('sPhase');
  if(phEl){phEl.textContent=ph.name;phEl.style.color=ph.color}
  const actEl=document.getElementById('sAction');
  if(actEl)actEl.textContent=d.action||'';

  // Progress
  const prog=document.getElementById('simProgress');
  if(prog)prog.style.width=((simIdx/(simData.length-1))*100)+'%';
  const progTxt=document.getElementById('simProgressTxt');
  if(progTxt)progTxt.textContent=`${simIdx} / ${simData.length-1}`;
}

/* ============ CONTROLS ============ */
function simNext(){
  if(simIdx>=simData.length-1)return;
  const prevH=simData[simIdx].head;
  simIdx++;
  renderTape();
  drawDiagram('svgSim',simData[simIdx].state,simData[simIdx].tIdx);
  // Write flash
  const cells=document.querySelectorAll('#tapeRow .tc');
  const d=simData[simIdx];
  if(d.wr!=='—'){
    const wIdx=d.mv==='R'?d.head-1:d.head+1;
    if(cells[wIdx])cells[wIdx].classList.add('wr');
    setTimeout(()=>{if(cells[wIdx])cells[wIdx].classList.remove('wr')},500);
  }
}
function simPrev(){if(simIdx<=0)return;simIdx--;renderTape();drawDiagram('svgSim',simData[simIdx].state,simData[simIdx].tIdx)}
function simReset(){
  simIdx=0;if(autoTmr){clearInterval(autoTmr);autoTmr=null}
  const b=document.getElementById('btnAuto');b.textContent='▶ Play';b.classList.remove('on');
  renderTape();drawDiagram('svgSim','q0',-1);
}
function simAuto(){
  const b=document.getElementById('btnAuto');
  if(autoTmr){clearInterval(autoTmr);autoTmr=null;b.textContent='▶ Play';b.classList.remove('on')}
  else{b.textContent='⏸ Pause';b.classList.add('on');autoTmr=setInterval(()=>{if(simIdx>=simData.length-1){clearInterval(autoTmr);autoTmr=null;b.textContent='▶ Play';b.classList.remove('on');return}simNext()},simSpeed)}
}
function setSpeed(btn){
  simSpeed=parseInt(btn.dataset.sp);
  document.querySelectorAll('.sp-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  if(autoTmr){clearInterval(autoTmr);autoTmr=setInterval(()=>{if(simIdx>=simData.length-1){clearInterval(autoTmr);autoTmr=null;document.getElementById('btnAuto').textContent='▶ Play';document.getElementById('btnAuto').classList.remove('on');return}simNext()},simSpeed)}
}
