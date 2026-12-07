(async function(){
const {GEO,COLS,COACHES20,mulberry32,shuffle,chipLabel,TYPE_NAME}=FL;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const D=await (await fetch('data.json?v=3')).json();
const X=FL.indexData(D);
const R=Math.sqrt(3)/2;
let fast=false;
const live=t=>{$('#live').textContent=t};
function toast(t,ms=2600){const e=$('#toast');e.textContent=t;e.hidden=false;live(t);clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,ms)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wiki=t=>'https://en.wikipedia.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_')).replace(/%23/g,'#').replace(/%2F/g,'/');
const other=s=>s==='red'?'blue':'red';

/* ---------- modal ---------- */
function modal(title,html,buttons){return new Promise(res=>{
  $('#mTitle').textContent=title;$('#mBody').innerHTML=html;const b=$('#mBtns');b.innerHTML='';
  buttons.forEach(([label,val,alt])=>{const x=document.createElement('button');x.className='btn'+(alt?' alt':'');x.textContent=label;x.onclick=()=>{$('#modal').hidden=true;res(val)};b.appendChild(x)});
  $('#modal').hidden=false;(b.querySelector('button')||$('#mBody')).focus?.();
});}

/* ---------- storage ---------- */
let memRes=[];const store={get(){try{const v=JSON.parse(localStorage.getItem('fl_results')||'null');if(Array.isArray(v))return v}catch(e){}return memRes},add(r){const n=[r,...store.get()].slice(0,50);memRes=n;try{localStorage.setItem('fl_results',JSON.stringify(n))}catch(e){}},clear(){memRes=[];try{localStorage.removeItem('fl_results')}catch(e){}}};
function renderHistory(){const h=store.get(),el=$('#history');$('#clearHist').hidden=!h.length;
  if(!h.length){el.innerHTML='<p class="fine">No matches saved yet.</p>';return}
  el.innerHTML='<table><thead><tr><th>Date</th><th>Match</th><th>Score</th><th>Chips</th><th>Winner</th></tr></thead><tbody>'+h.slice(0,10).map(r=>`<tr><td>${esc(r.date)}</td><td><i class="dot red"></i>${esc(r.red)} v <i class="dot blue"></i>${esc(r.blue)}${r.mode==='cpu'?' (CPU)':''}</td><td>${r.sr}–${r.sb}</td><td>${r.cr}–${r.cb}</td><td><b>${esc(r.winner)}</b></td></tr>`).join('')+'</tbody></table>';}

/* ---------- home ---------- */
const qs=new URLSearchParams(location.search);
let seedBase=+qs.get('seed')||0;
if(qs.get('r'))$('#nameRed').value=qs.get('r');if(qs.get('b'))$('#nameBlue').value=qs.get('b');
$('#dataInfo').textContent=`Data built ${D.meta.built}: ${D.players.length} players, ${D.clubs.length} clubs, ${D.nations.length} nations, ${D.coaches.length} head coaches, ${D.honours.length} achievements.`;
const modeChange=()=>{const v=$('input[name=mode]:checked').value;$('#diffWrap').hidden=v!=='cpu';const o=v==='online';$('#nameBlue').closest('label').hidden=o;$('#swap').hidden=o;$('#onlineHelp').hidden=!o;$('#btnGo').textContent=o?'Create invite link':'Kick off'};$$('input[name=mode]').forEach(i=>i.onchange=modeChange);modeChange();
$('#swap').onclick=()=>{const a=$('#nameRed'),b=$('#nameBlue');[a.value,b.value]=[b.value,a.value]};
$('#clearHist').onclick=()=>{store.clear();renderHistory()};
$('#btnText').onclick=()=>{const c=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'))||16;document.documentElement.style.setProperty('--fs',(c>=22?16:c+2)+'px')};
$('#btnRules').onclick=rules;
$('#btnMenu').onclick=async()=>{if(await modal('Leave match?','<p>The current match will be abandoned.</p>',[['Keep playing',false],['Leave',true,true]])){NET.send({t:'bye'});location.href=location.pathname}};
function rules(){modal('How to play',`<div class="rules">
<h4>Three ways to play</h4><p><b>Versus computer</b> lets you play on your own at Easy, Normal or Hard. <b>Friend online</b> lets you play someone on another device: you create an invite link, they open it, and you kick off together. <b>Two players</b> share one screen and take turns.</p>
<h4>Goal</h4><p>Build a chain of footballers from your captain on your side to your rival's side of the board. Reaching any gold cell on the far side, or touching your rival's chain, wins the game.</p>
<h4>Your move</h4><ul><li>Press a chip: <b>Club</b>, <b>Country</b>, <b>Managed by</b> or <b>Achievement</b>.</li><li>Type and pick the name that links your latest player to a neighbour, then click that neighbour.</li><li>Right: the cell turns your colour. Wrong: you miss your turn.</li><li>Chips are never used up: you and your rival can choose the same club, country, manager or achievement as often as you like.</li><li>Only wins count for achievements. Runners-up do not. Only senior international caps count. Managers must have been head coach for at least 60 days.</li><li>Not sure? Press <b>Show a link</b>, then click a neighbouring player. The game shows one valid chip for that pair, but adds a pentagon marked <b>H</b> to your scales. You can then still make your move. There is no guarantee that a link exists, so choose a potential link carefully!</li><li>Fizzing: when your latest player is one cell away from the rival chain or gold zone, your chain fizzes and you get another go straight away, to try to take over. If you get it wrong, the turn passes to your rival as normal.</li><li>Stuck? Go back a cell and miss a turn.</li></ul>
<h4>Fizz</h4><p>When your chain is one cell from your rival's chain or territory, it fizzes.</p>
<h4>Challenges</h4><p>If the data says no, you can challenge. Look both players up on Wikipedia together, then agree whether to overrule.</p>
<h4>Scoring</h4><p>Two halves, with a different player going first each time. Every chip you spend, including mistakes and retreats, adds a pentagon to your scale. 2–0 wins outright. At 1–1, fewer pentagons wins. If those are level too, a decider is played on zeroed scales.</p>
<h4>Feedback</h4><p>Spotted a mistake or have an idea? <button type="button" class="btn fb" data-fb="feedback">Send feedback</button></p>
<div class="legend"><i style="background:#ffd84d"></i> Gold safety zone <i style="background:#ffb1a6"></i> Power players (captain choices)</div></div>`,[['Got it',1]])}

$('#setup').onsubmit=e=>{e.preventDefault();if($('input[name=mode]:checked').value==='online')hostOnline();else startMatch()};
renderHistory();

/* ---------- match state ---------- */
let M=null,RD=null,busy=false,claim=null,hintMode=false;
function startMatch(on){
  const mode=on?'online':$('input[name=mode]:checked').value;
  const nr=on?on.red:$('#nameRed').value.trim()||(mode==='cpu'?'You':'Player 1');
  const nb=on?on.blue:$('#nameBlue').value.trim()||(mode==='cpu'?'Computer':'Player 2');
  M={mode,names:{red:nr,blue:mode==='cpu'?(nb==='Player 2'?'Computer':nb):nb},cpuSide:mode==='cpu'?'blue':null,diff:$('#difficulty').value,seed:on?on.seed:seedBase||Math.floor(Math.random()*1e9),mySide:on?on.mySide:null,
    round:0,wins:{red:0,blue:0},chips:{red:[],blue:[]},usedCoaches:[],firstSeq:[],saved:false,decider:false};
  $('#home').hidden=true;$('#game').hidden=false;$('#btnMenu').hidden=false;
  $('#scoreNameRed').textContent=M.names.red;$('#scoreNameBlue').textContent=M.names.blue;
  playRound();
}
const total=s=>M.chips[s].length;
const rngFor=n=>mulberry32((M.seed+n*7919)>>>0);

async function playRound(){
  const rnd=rngFor(M.round);const n=M.round;
  // who goes first
  let first;
  if(n===0){first=rnd()<.5?'red':'blue';
    await modal('Coin toss',`<div class="coin" aria-hidden="true">⚽</div><p style="text-align:center;font-size:1.2rem"><b>${esc(M.names[first])}</b> (${first}) wins the toss and goes first.</p>`,[['Start the first half',1]]);}
  else if(M.decider){first=rnd()<.5?'red':'blue';await modal('Decider: coin toss',`<div class="coin" aria-hidden="true">⚽</div><p style="text-align:center;font-size:1.2rem">Luck of the draw: <b>${esc(M.names[first])}</b> goes first.</p>`,[['Kick off',1]]);}
  else first=other(M.firstSeq[0]);
  M.firstSeq.unshift(first);
  // coaches: distinct, not used in the previous round of this match
  const avail=X.featured.filter(f=>!M.usedCoaches.includes(f.key)&&(X.coachPlayers.get(f.idx)||[]).length>=3);
  const pick=shuffle(avail,rnd);const cr=pick[0],cb=pick[1];
  M.usedCoaches=[cr.key,cb.key];
  const gen=FL.generateBoard(X,cr.idx,cb.idx,rnd);
  RD={n,first,coach:{red:cr,blue:cb},board:gen.board,routes:gen.routes,owner:new Array(GEO.total).fill(null),
      paths:{red:[],blue:[]},captain:{red:null,blue:null},used:{has:()=>false,set(){},keys:()=>[],[Symbol.iterator]:()=>[][Symbol.iterator]()},turn:first,phase:'setup',revealed:new Set(),over:false,winner:null,roundChips:{red:0,blue:0}};
  claim=null;
  drawBoard();drawScales();updateScores();
  $('#coachRedImg').src='img/coaches/'+cr.key+'.webp';$('#coachBlueImg').src='img/coaches/'+cb.key+'.webp';
  $('#coachRedImg').alt='Red coach '+cr.full;$('#coachBlueImg').alt='Blue coach '+cb.full;
  $('#coachRedCap').textContent=M.names.red+' · '+cr.full;$('#coachBlueCap').textContent=M.names.blue+' · '+cb.full;
  ['#coachRedImg','#coachBlueImg'].forEach(s=>{$(s).classList.remove('flip');void $(s).offsetWidth;$(s).classList.add('flip')});
  setChipsEnabled(false);$('#btnBack').disabled=true;$('#btnHint').disabled=true;hintMode=false;$('#btnHint').classList.remove('on');
  status(`Half ${n+1}${M.decider?' (decider)':''}: ${esc(cr.full)} v ${esc(cb.full)}`);
  live(`Red coach ${cr.full}, blue coach ${cb.full}.`);
  await sleep(1200);
  // reveal zones then rest
  const zone=GEO.cells.filter(c=>c.zone);
  for(const side of ['red','blue']){for(const c of zone.filter(c=>c.side===side)){RD.revealed.add(c.id);}drawBoard();status(`${esc(M.names[side])}'s power players and gold players`);await sleep(fast?100:900);}
  status('Filling the rest of the board…');
  const grey=shuffle(GEO.cells.filter(c=>!c.zone),rnd);
  for(let i=0;i<grey.length;i+=6){grey.slice(i,i+6).forEach(c=>RD.revealed.add(c.id));drawBoard();await sleep(60)}
  // captains
  RD.phase='captain';
  const order=[first,other(first)];
  for(const side of order){await chooseCaptain(side)}
  RD.phase='play';
  updateAll();
  nextTurn();
}
async function chooseCaptain(side){
  RD.pickSide=side;drawBoard();
  const powers=GEO.cells.filter(c=>c.zone==='power'&&c.side===side);
  if(M.mode==='online'&&side!==M.mySide){status(`<span class="tag ${side}">${esc(M.names[side])}</span> is choosing a captain…`);const m=await NET.recv(m=>m.t==='cap'&&m.n===M.round&&m.side===side);setCaptain(side,m.id);return}
  if(M.cpuSide===side){status(`${esc(M.names[side])} is choosing a captain…`);await sleep(1200);
    const start=RD.routes[side].path[0];setCaptain(side,start);return}
  status(`<span class="tag ${side}">${esc(M.names[side])}</span> choose your captain: click one of the highlighted power players`);
  live(`${M.names[side]}, choose your captain.`);
  const id=await new Promise(res=>RD.pickResolve=res);if(M.mode==='online')NET.send({t:'cap',n:M.round,side,id});setCaptain(side,id);
}
function setCaptain(side,id){RD.captain[side]=id;RD.owner[id]=side;RD.paths[side]=[id];RD.pickSide=null;RD.pickResolve=null;
  GEO.cells.filter(c=>c.zone==='power'&&c.side===side&&c.id!==id).forEach(c=>RD.owner[c.id]='locked');
  drawBoard();live(`${M.names[side]} chose ${pname(id)} as captain.`)}

/* ---------- board drawing ---------- */
const BR=34,BW=BR*(1.5*24+2)+10,BH=BR*Math.sqrt(3)*5+14;
function cx(c){return 5+BR+c.col*1.5*BR}function cy(c){return BH/2+c.y*BR*Math.sqrt(3)}
function pname(id){return D.players[RD.board[id]].n}
function hexPts(x,y,r){return [0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i;return (x+r*Math.cos(a)).toFixed(1)+','+(y+r*Math.sin(a)).toFixed(1)}).join(' ')}
function lines(n){const w=n.split(' ');if(w.length===1)return[n];if(w.length===2)return w;
  let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' ');const m=Math.max(a.length,b.length);if(!best||m<best[0])best=[m,[a,b]]}return best[1]}
function drawBoard(){
  const svg=$('#board');svg.setAttribute('viewBox',`0 0 ${BW} ${BH}`);
  let h=`<defs><pattern id="pRed" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" fill="rgba(120,0,0,.22)"/></pattern><pattern id="pBlue" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.7" fill="rgba(0,70,110,.3)"/></pattern></defs>`;
  const heads={red:RD.paths.red.at(-1),blue:RD.paths.blue.at(-1)};
  const near=nearSet();
  for(const c of GEO.cells){
    const vis=RD.revealed.has(c.id);const ow=RD.owner[c.id];
    let cls='cell ';
    if(!vis)cls+='hidden';
    else if(ow==='locked')cls+='locked';
    else if(ow==='red'||ow==='blue')cls+=ow;
    else if(c.zone==='power')cls+='power '+(c.side==='blue'?'blueside':'');
    else if(c.zone==='gold')cls+='gold';
    else cls+='empty';
    if(RD.winCells?.has(c.id))cls+=' win';
    if(heads.red===c.id||heads.blue===c.id)cls+=' head';
    if(near.has(c.id))cls+=' near';
    if(RD.phase==='captain'&&RD.pickSide&&c.zone==='power'&&c.side===RD.pickSide)cls+=' pickable';
    if(RD.popId===c.id)cls+=' pop';
    const x=cx(c),y=cy(c);
    const nm=vis?pname(c.id):'';
    const ls=vis?lines(nm):[];const mx=Math.max(0,...ls.map(l=>l.length));const fs=mx>14?8.4:mx>12?9.2:mx>9?10.4:11.8;
    const label=vis?`${nm}${ow==='red'||ow==='blue'?', '+ow+' chain':''}${c.zone==='gold'?', gold':''}${c.zone==='power'?', power player':''}`:'face down';
    h+=`<g class="${cls}" data-id="${c.id}" tabindex="${vis?0:-1}" role="button" aria-label="${esc(label)}"><polygon class="hex" points="${hexPts(x,y,BR*.95)}"/><polygon class="pat" points="${hexPts(x,y,BR*.9)}"/>`;
    ls.forEach((l,i)=>{h+=`<text x="${x}" y="${y+(i-(ls.length-1)/2)*fs*1.15+fs*.35}" font-size="${fs}">${esc(l)}</text>`});
    h+='</g>';
  }
  svg.innerHTML=h;
  svg.classList.toggle('fizzred',!!nearSide('red'));svg.classList.toggle('fizzblue',!!nearSide('blue'));
  $$('#board .cell').forEach(g=>{g.onclick=()=>cellClick(+g.dataset.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cellClick(+g.dataset.id)}}});
}
function isTarget(side,c){const o=other(side);return RD.owner[c.id]===o||(c.side===o&&c.zone==='gold')}
function nearSide(side){if(RD.phase!=='play'||RD.over)return false;const hd=RD.paths[side].at(-1);if(hd==null)return false;return GEO.cells[hd].nb.some(i=>isTarget(side,GEO.cells[i]))}
function nearSet(){const s=new Set();for(const side of ['red','blue']){if(nearSide(side)){const hd=RD.paths[side].at(-1);GEO.cells[hd].nb.forEach(i=>{if(isTarget(side,GEO.cells[i]))s.add(i)})}}return s}

/* ---------- scoreboard & scales ---------- */
function updateScores(){$('#scoreRed').textContent=M.wins.red;$('#scoreBlue').textContent=M.wins.blue}
function pent(entry,side){
  const col=side==='red'?'#ff6161':'#52d9ef';const P='50,3 97,38 79,95 21,95 3,38';
  let inner='';
  if(entry.kind==='hint')inner=(entry.type?`<image href="img/chips/${{c:'club',n:'country',m:'managed_by',h:'achievement'}[entry.type]}.png" x="14" y="16" width="42" height="42" opacity=".55"/>`:'')+'<text x="54" y="76" text-anchor="middle" font-family="Oswald,Impact,sans-serif" font-weight="800" font-size="62" fill="#fff" stroke="#111" stroke-width="3" paint-order="stroke">H</text>';
  else if(entry.kind==='back')inner='<path d="M30 32 L70 72 M70 32 L30 72" stroke="#fff" stroke-width="12" stroke-linecap="round"/>';
  else inner=`<image href="img/chips/${{c:'club',n:'country',m:'managed_by',h:'achievement'}[entry.type]}.png" x="22" y="24" width="56" height="56"/>`+(entry.kind==='miss'?'<path d="M60 56 L90 86 M90 56 L60 86" stroke="#c00" stroke-width="10" stroke-linecap="round"/>':'');
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(entry.title)}"><title>${esc(entry.title)}</title><polygon points="${P}" fill="${col}" stroke="#111" stroke-width="5"/>${inner}</svg>`}
function drawScales(){
  const r=total('red'),b=total('blue');const L=320;
  const ang=Math.max(-12,Math.min(12,(b-r)*2.5));// red heavier -> left down -> negative(counter-clockwise)
  const dyL=Math.sin(-ang*Math.PI/180)*L*-1,dyR=Math.sin(-ang*Math.PI/180)*L;
  $('#scales').innerHTML=`<div class="post"></div><div class="base"></div><div class="beam" style="transform:rotate(${ang}deg)"></div>
  <div class="pan l" style="transform:translateY(${(-Math.sin(ang*Math.PI/180)*L).toFixed(0)}px)"><span class="name">${esc(M.names.red)}</span><span class="count">${String(r).padStart(2,'0')}</span><div class="tray">${M.chips.red.map(e=>pent(e,'red')).join('')}</div></div>
  <div class="pan r" style="transform:translateY(${(Math.sin(ang*Math.PI/180)*L).toFixed(0)}px)"><span class="name">${esc(M.names.blue)}</span><span class="count">${String(b).padStart(2,'0')}</span><div class="tray">${M.chips.blue.map(e=>pent(e,'blue')).join('')}</div></div>`;
}
function status(h){$('#status').innerHTML=h}
function updateAll(){drawBoard();drawScales();updateScores();renderBurned()}
function renderBurned(){}

/* ---------- turns ---------- */
const isHuman=side=>M.mode==='online'?side===M.mySide:M.cpuSide!==side;
function setChipsEnabled(on){$$('.chipbtn').forEach(b=>{b.disabled=!on;b.classList.remove('sel')});closeClaim()}
function nextTurn(){
  if(RD.over)return;const s=RD.turn;
  updateAll();
  if(!isHuman(s)&&M.mode==='online'){setChipsEnabled(false);$('#btnBack').disabled=true;$('#btnHint').disabled=true;hintMode=false;$('#btnHint').classList.remove('on');status(`<span class="tag ${s}">${esc(M.names[s])}</span> is playing… waiting for their move`);remoteTurn();return}
  if(!isHuman(s)){status(`<span class="tag ${s}">${esc(M.names[s])}</span> is thinking…`);setChipsEnabled(false);$('#btnBack').disabled=true;$('#btnHint').disabled=true;hintMode=false;$('#btnHint').classList.remove('on');setTimeout(cpuMove,fast?50:1300);return}
  status(`<span class="tag ${s}">${esc(M.names[s])}</span>${nearSide(s)?' · <b>fizzing</b> – one cell from the other chain!':'’s turn'}: pick a chip`);
  setChipsEnabled(true);$('#btnBack').disabled=false;$('#btnHint').disabled=false;
  live(`${M.names[s]}'s turn.`+(nearSide(s)?' Your chain is fizzing: one cell away.':''));
}
$$('.chipbtn').forEach(b=>b.onclick=()=>openClaim(b.dataset.type));
function openClaim(type){hintMode=false;$("#btnHint").classList.remove("on");
  $$('.chipbtn').forEach(x=>x.classList.toggle('sel',x.dataset.type===type));
  claim={type,key:null};
  $('#claim').hidden=false;$('#claimType').textContent=TYPE_NAME[type];$('#claimInput').value='';$('#claimInput').placeholder={c:'Start typing a club…',n:'Start typing a country…',m:'Start typing a head coach…',h:'Start typing a trophy or award (wins only)…'}[type];
  $('#claimHint').innerHTML='Type, choose from the list, then click the neighbouring player.';
  $('#claimInput').focus();suggest();
}
function closeClaim(){claim=null;$('#claim').hidden=true;$('#claimList').hidden=true;$$('.chipbtn').forEach(x=>x.classList.remove('sel'))}
$('#claimCancel').onclick=closeClaim;
const LISTS={};
function listFor(type){if(LISTS[type])return LISTS[type];
  const src={c:D.clubs,n:D.nations,m:D.coaches,h:D.honours}[type];
  const mk=(x,i)=>({key:type+':'+i,label:x.n,l:X.norm(x.n),s:[x.n,...(x.a||[])].map(X.norm).join('|')});
  let arr=src.map(mk).filter((_,i)=>!src[i].hidden);
  if(type==='m'){const feat=new Set(X.featured.map(f=>f.idx));arr.sort((a,b)=>(feat.has(+b.key.slice(2))?1:0)-(feat.has(+a.key.slice(2))?1:0)||a.label.localeCompare(b.label))}
  else arr.sort((a,b)=>a.label.localeCompare(b.label));
  return LISTS[type]=arr}
let sel=-1,cur=[];
function suggest(){
  if(!claim)return;const q=X.norm($('#claimInput').value.trim());
  let res=listFor(claim.type);
  if(q){const sc=it=>it.l===q?0:it.l.startsWith(q)?1:(' '+it.l).includes(' '+q)?2:it.s.includes(q)?3:9;
    res=res.map(it=>[sc(it),it]).filter(p=>p[0]<9).sort((x,y)=>x[0]-y[0]||x[1].l.length-y[1].l.length).map(p=>p[1])}
  cur=res.slice(0,9);sel=cur.length?0:-1;claim.key=null;
  const ul=$('#claimList');ul.innerHTML=cur.map((it,i)=>{const u=RD.used.has(it.key);return `<li role="option" id="opt${i}" data-i="${i}" class="${u?'used':''}" aria-selected="${i===sel}">${esc(it.label)}${u?'<small>already used</small>':''}</li>`}).join('')||'<li class="used">No match in the database</li>';
  ul.hidden=false;$('#claimInput').setAttribute('aria-expanded','true');
  $$('#claimList li[data-i]').forEach(li=>li.onmousedown=e=>{e.preventDefault();choose(+li.dataset.i)});
}
function choose(i){const it=cur[i];if(!it)return;if(RD.used.has(it.key)){toast('That chip has already been used this half.');return}
  claim.key=it.key;claim.label=it.label;$('#claimInput').value=it.label;$('#claimList').hidden=true;
  $('#claimHint').innerHTML=`Selected <b>${esc(TYPE_NAME[claim.type])}: ${esc(it.label)}</b>. Now click the neighbouring player.`;live('Selected '+it.label+'. Now choose a neighbouring player.')}
$('#claimInput').oninput=suggest;
$('#claimInput').onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(cur.length-1,sel+1)}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1)}
  else if(e.key==='Enter'){e.preventDefault();if(sel>=0)choose(sel);return}else if(e.key==='Escape'){closeClaim();return}else return;
  $$('#claimList li[data-i]').forEach((li,i)=>li.setAttribute('aria-selected',i===sel));$('#claimList li[aria-selected=true]')?.scrollIntoView({block:'nearest'})};

$('#btnHint').onclick=()=>{if(!RD||RD.phase!=='play'||RD.over||busy)return;hintMode=!hintMode;$('#btnHint').classList.toggle('on',hintMode);
  if(hintMode){closeClaim();toast('Hint: click the neighbouring player you are unsure about. It costs one H pentagon.',4000);status(`<span class="tag ${RD.turn}">${esc(M.names[RD.turn])}</span>: click a neighbouring player to see one link (costs an <b>H</b> pentagon)`)}else nextTurnStatus()};
function nextTurnStatus(){const s=RD.turn;status(`<span class="tag ${s}">${esc(M.names[s])}</span>’s turn: pick a chip`)}
async function useHint(side,id){
  const err=targetError(side,id);if(err){toast(err);return}
  const hd=RD.paths[side].at(-1),a=D.players[RD.board[hd]].n,b=D.players[RD.board[id]].n;
  const ks=X.shared(RD.board[hd],RD.board[id]);hintMode=false;$('#btnHint').classList.remove('on');
  const k=ks.length?ks[Math.floor(Math.random()*ks.length)]:null;
  if(M.mode==='online')NET.send({t:'hint',n:M.round,side,type:k?k[0]:null});
  M.chips[side].push({type:k?k[0]:null,kind:'hint',title:'Hint used'+(k?`: ${TYPE_NAME[k[0]]}: ${chipLabel(X,k)}`:' (no link found)')});RD.roundChips[side]++;
  const msg=k?`Hint: ${a} and ${b} share ${TYPE_NAME[k[0]]}: ${chipLabel(X,k)}.`:`Hint: no link between ${a} and ${b} is recorded in the data.`;
  updateAll();status(`<span class="tag ${side}">${esc(M.names[side])}</span>: ${esc(msg)} Now choose a chip and click the player.`);toast(msg,6000);live(msg)}
async function cellClick(id){
  if(!RD||busy||RD.over)return;
  if(RD.phase==='captain'){const c=GEO.cells[id];if(RD.pickSide&&isHuman(RD.pickSide)&&c.zone==='power'&&c.side===RD.pickSide&&RD.pickResolve)RD.pickResolve(id);else toast('Choose one of the highlighted power players.');return}
  if(RD.phase!=='play')return;const side=RD.turn;if(!isHuman(side))return;
  if(hintMode){await useHint(side,id);return}
  if(!claim||!claim.key){toast('First press a chip, type a name and choose it from the list.');return}
  const err=targetError(side,id);if(err){toast(err);return}
  busy=true;try{await attempt(side,id,claim.key)}finally{busy=false}
}
function targetError(side,id){
  const c=GEO.cells[id],hd=RD.paths[side].at(-1);
  if(!GEO.cells[hd].nb.includes(id))return 'Pick a player right next to your latest cell.';
  if(RD.owner[id]===side)return 'That is already on your chain.';
  if(RD.owner[id]==='locked')return 'That power player is out of play this half.';
  return null}
function evidence(a,b,key){const t=key[0];return t}
async function attempt(side,id,key){
  const hd=RD.paths[side].at(-1);const pa=RD.board[hd],pb=RD.board[id];
  const ok=X.shared(pa,pb).includes(key);
  const label=chipLabel(X,key),type=key[0];
  const mkEntry=kind=>({type,kind,title:`${TYPE_NAME[type]}: ${label}${kind==='miss'?' (wrong)':''}`});
  closeClaim();
  const on=M.mode==='online';
  if(ok){if(on)NET.send({t:'move',n:M.round,side,id,key,res:'use'});await commitMove(side,id,key,mkEntry('use'));return}
  // invalid
  const A=D.players[pa],B=D.players[pb];
  let go=await modal('Not found in the data',`<p><b>${esc(A.n)}</b> and <b>${esc(B.n)}</b> are not both recorded under <b>${esc(TYPE_NAME[type])}: ${esc(label)}</b>.</p><p>You can accept the decision and miss your turn, or challenge it and check Wikipedia together.</p>`,[['Accept – miss a turn','accept'],['Challenge the decision','challenge',true]]);
  if(go==='challenge'&&on){
    const opp=other(side);NET.send({t:'chal',n:M.round,side,id,key});
    status(`Challenge sent. Waiting for <b>${esc(M.names[opp])}</b> to decide. Check Wikipedia: <a href="${wiki(A.w)}" target="_blank" rel="noopener">${esc(A.n)} ↗</a> <a href="${wiki(B.w)}" target="_blank" rel="noopener">${esc(B.n)} ↗</a>`);
    const cr=await NET.recv(m=>m.t==='chalres'&&m.n===M.round);
    if(cr.r==='overrule'){NET.send({t:'move',n:M.round,side,id,key,res:'use'});await commitMove(side,id,key,mkEntry('use'));return}
    toast(`${M.names[opp]} let the decision stand.`);go='accept'}
  if(go==='challenge'){
    const r=await modal('Challenge: check Wikipedia',`<p>Look up both players, then agree between you whether <b>${esc(TYPE_NAME[type])}: ${esc(label)}</b> really links them.</p><div class="linkbtns"><a href="${wiki(A.w)}" target="_blank" rel="noopener">${esc(A.n)} ↗</a><a href="${wiki(B.w)}" target="_blank" rel="noopener">${esc(B.n)} ↗</a></div><p class="fine"><button type="button" class="btn ghost" data-fb="error" data-a="${esc(A.n)}" data-b="${esc(B.n)}" data-c="${esc(TYPE_NAME[type]+': '+label)}">Report this link as a data error</button></p><p class="fine">The data comes from Wikipedia infoboxes and honours sections, so it can lag behind recent changes or miss details. If you both agree the link is valid, overrule it.</p>`,[['Overrule: the link is valid','overrule'],['Decision stands','stand',true]]);
    if(r==='overrule'){await commitMove(side,id,key,mkEntry('use'));return}
  }
  if(on)NET.send({t:'move',n:M.round,side,id,key,res:'miss'});
  await missTurn(side,key,mkEntry('miss'));
}
async function missTurn(side,key,entry){
  RD.used.set(key,side);M.chips[side].push(entry);RD.roundChips[side]++;
  toast(`${M.names[side]} misses a turn.`);RD.turn=other(side);updateAll();await sleep(300);nextTurn();
}
async function commitMove(side,id,key,entry){
  const nearBefore=nearSide(side);
  RD.used.set(key,side);M.chips[side].push(entry);RD.roundChips[side]++;
  const c=GEO.cells[id];const win=isTarget(side,c);
  const hdA=D.players[RD.board[RD.paths[side].at(-1)]],B=D.players[RD.board[id]];
  const ex=explain(RD.board[RD.paths[side].at(-1)],RD.board[id],key);
  RD.paths[side].push(id);
  if(!win||RD.owner[id]!==other(side))RD.owner[id]=RD.owner[id]===other(side)?RD.owner[id]:side;
  RD.popId=id;
  toast(`✓ ${hdA.n} – ${B.n}: ${ex}`,3200);
  if(win){await finish(side,id);return}
  const wasNear=nearBefore;
  if(!wasNear&&nearSide(side)){RD.turn=side;RD.bonus=true;toast(`${M.names[side]} is one cell from the rival chain and gets another go.`,3500)}else{RD.turn=other(side);RD.bonus=false}
  updateAll();RD.popId=null;
  await sleep(fast?10:500);nextTurn();
}
function explain(a,b,key){const t=key[0],l=chipLabel(X,key);return t==='c'?`both played for ${l}`:t==='n'?`both capped by ${l}`:t==='m'?`both managed by ${l}`:`both won ${l}`}

/* ---------- retreat ---------- */
$('#btnBack').onclick=async()=>{
  if(!RD||RD.over||busy||RD.phase!=='play'||!isHuman(RD.turn))return;
  const side=RD.turn;await retreat(side)};
async function retreat(side){
  if(M.mode==='online'&&side===M.mySide)NET.send({t:'back',n:M.round,side});
  const p=RD.paths[side];
  if(p.length>1){const id=p.pop();RD.owner[id]=null}
  M.chips[side].push({type:'c',kind:'back',title:'Went back a cell / passed'});RD.roundChips[side]++;
  toast(`${M.names[side]} goes back a cell and misses a turn.`);closeClaim();
  RD.turn=other(side);updateAll();await sleep(fast?10:500);nextTurn()}

/* ---------- finish ---------- */
async function finish(side,id){
  RD.over=true;RD.winner=side;RD.phase='over';busy=false;
  const all=new Set([...RD.paths[side],...RD.paths[other(side)]]);
  all.forEach(i=>{if(RD.owner[i]!=='locked')RD.owner[i]=side});RD.winCells=all;
  M.wins[side]++;updateAll();setChipsEnabled(false);$('#btnBack').disabled=true;$('#btnHint').disabled=true;hintMode=false;$('#btnHint').classList.remove('on');
  status(`<span class="tag ${side}">${esc(M.names[side])}</span> connects! Game ${RD.n+1} goes to ${esc(M.names[side])}`);live(`${M.names[side]} wins the half.`);
  await sleep(2200);
  const decided=M.wins.red===2||M.wins.blue===2||M.decider;
  const r=total('red'),b=total('blue');
  if(decided){const w=M.wins.red>M.wins.blue?'red':'blue';return endMatch(w,M.decider?'Winner of the decider':'Wins 2–0')}
  if(M.round===0){
    await modal(`Half-time: ${M.wins.red}–${M.wins.blue}`,`<p><b>${esc(M.names[side])}</b> takes the first half.</p><p>Chips spent so far: <span class="dot red"></span>${esc(M.names.red)} <b>${r}</b> · <span class="dot blue"></span>${esc(M.names.blue)} <b>${b}</b>. The scales stay loaded for the second half.</p><p>New coaches and a new board. <b>${esc(M.names[other(RD.first)])}</b> goes first.</p>`,[['Second half',1]]);
    M.round=1;return playRound()}
  // 1-1
  if(r!==b){const w=r<b?'red':'blue';return endMatch(w,`Level at 1–1, so fewest chips wins (${Math.min(r,b)} v ${Math.max(r,b)})`)}
  await modal('Level on everything',`<p>1–1 and ${r} chips each. Time for a decider on zeroed scales. The first player is chosen by the toss of a coin.</p>`,[['Play the decider',1]]);
  M.decider=true;M.round=2;M.chips={red:[],blue:[]};M.usedCoaches=[...M.usedCoaches];return playRound()}
async function endMatch(w,why){
  M.finished=true;
  const r=total('red'),b=total('blue');
  if(!M.saved){M.saved=true;store.add({date:new Date().toLocaleDateString('en-GB'),red:M.names.red,blue:M.names.blue,mode:M.mode,sr:M.wins.red,sb:M.wins.blue,cr:r,cb:b,winner:M.names[w]})}
  const x=await modal('Full time',`<p style="font-size:1.4rem"><b>${esc(M.names[w])}</b> wins the match.</p><p>${esc(why)}.</p><p>Final score ${M.wins.red}–${M.wins.blue}. Chips: ${esc(M.names.red)} ${r}, ${esc(M.names.blue)} ${b}. The result has been saved on this device.</p>`,M.mode==='online'?[['Back to menu',0,true]]:[['Play again',1],['Back to menu',0,true]]);
  if(x){const keep=M;seedBase=0;M={...keep,seed:Math.floor(Math.random()*1e9),round:0,wins:{red:0,blue:0},chips:{red:[],blue:[]},usedCoaches:[],firstSeq:[],saved:false,decider:false};updateScores();playRound()}
  else location.href=location.pathname;
}



/* ---------- feedback (sent through a form service, so no email address appears in the page) ---------- */
const FB_URL='https://formspree.io/f/mljndrdz';
function openFeedback(d){
  const isErr=d.fb==='error';
  const ov=document.createElement('div');ov.className='modal';ov.style.zIndex=80;ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  const ctx=isErr?`<p>Possible missing or wrong link:<br><b>${esc(d.a)}</b> and <b>${esc(d.b)}</b> – ${esc(d.c)}</p>`:'';
  ov.innerHTML=`<div class="dialog"><h3>${isErr?'Report a data error':'Send feedback'}</h3>${ctx}
   <label class="fine" for="fbMsg">${isErr?'Anything that helps, e.g. a Wikipedia link (optional)':'Your message'}</label>
   <textarea id="fbMsg" rows="5" style="width:100%;font:inherit;padding:8px" maxlength="2000"></textarea>
   <label class="fine" for="fbMail">Your email, only if you would like a reply (optional)</label>
   <input id="fbMail" type="email" style="width:100%;font:inherit;padding:8px" maxlength="120" autocomplete="email">
   <input id="fbHp" type="text" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
   <p class="fine">Your message, and your email if you add one, is sent through the form service <a href="https://formspree.io/legal/privacy-policy" target="_blank" rel="noopener">Formspree</a>, which stores it on servers that may be outside the UK and EU. I will only use it to read your feedback and, if you gave an email, to reply to you. I will not sell it or share it with anyone else. Nothing else about you is collected by this game. See the <a href="privacy.html" target="_blank" rel="noopener">privacy notice</a>.</p>
   <p id="fbSt" class="fine" role="status" aria-live="polite"></p>
   <div class="mbtns"><button type="button" class="btn" id="fbSend">Send</button><button type="button" class="btn alt" id="fbCancel">Cancel</button></div></div>`;
  document.body.appendChild(ov);const close=()=>{ov.remove();document.removeEventListener('keydown',esc_)};
  const esc_=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esc_);
  ov.querySelector('#fbCancel').onclick=close;ov.querySelector('#fbMsg').focus();
  ov.querySelector('#fbSend').onclick=async()=>{
    const msg=ov.querySelector('#fbMsg').value.trim(),mail=ov.querySelector('#fbMail').value.trim(),st=ov.querySelector('#fbSt');
    if(!isErr&&!msg){st.textContent='Please type a message first.';return}
    if(ov.querySelector('#fbHp').value){close();return}
    st.textContent='Sending…';ov.querySelector('#fbSend').disabled=true;
    const body={type:isErr?'Data error report':'Feedback',message:msg||'(no message)',version:'data '+D.meta.built,page:location.href,_subject:'Football Links: '+(isErr?'possible data error':'feedback')};
    if(mail)body.email=mail;
    if(isErr){body.player1=d.a;body.player2=d.b;body.claimed_link=d.c}
    try{const r=await fetch(FB_URL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)});
      if(!r.ok)throw new Error(r.status);
      ov.querySelector('.dialog').innerHTML='<h3>Thank you</h3><p>Your '+(isErr?'report':'feedback')+' has been sent.</p><div class="mbtns"><button type="button" class="btn" id="fbDone">Close</button></div>';
      const dn=ov.querySelector('#fbDone');dn.onclick=close;dn.focus();live('Feedback sent. Thank you.')}
    catch(e){st.textContent='Sorry, that did not send. Check your connection and try again.';ov.querySelector('#fbSend').disabled=false}};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fb]');if(!b)return;e.preventDefault();openFeedback({...b.dataset})});

/* ---------- online play (peer to peer, no game server) ---------- */
const NET={peer:null,conn:null,q:[],w:[],
  send(m){try{if(NET.conn&&NET.conn.open)NET.conn.send(m)}catch(e){}},
  push(m){const i=NET.w.findIndex(x=>x.f(m));if(i>=0){NET.w.splice(i,1)[0].r(m)}else NET.q.push(m)},
  recv(f){const i=NET.q.findIndex(f);if(i>=0)return Promise.resolve(NET.q.splice(i,1)[0]);return new Promise(r=>NET.w.push({f,r}))}};
function netGone(){if(M&&M.finished)return;if(NET.gone)return;NET.gone=true;
  modal('Your friend has left','<p>The connection to the other player was lost, so the match cannot continue.</p>',[['Back to menu',1,true]]).then(()=>location.href=location.pathname)}
function netData(m){if(!m)return;if(m.t==='bye'){netGone();return}NET.push(m);onNetMsg(m)}
let joinedName=null;
function onNetMsg(m){
  if(m.t==='hello'&&NET.host){joinedName=(m.name||'Player 2').slice(0,18);NET.send({t:'welcome',red:NET.hostName});
    $('#inviteStatus').innerHTML=`<b>${esc(joinedName)}</b> has joined as Blue. Press Kick off when you are both ready.`;$('#btnKick').disabled=false;live(joinedName+' has joined.')}
  if(m.t==='welcome'&&!NET.host){$('#joinStatus').innerHTML=`Connected. You play Blue against <b>${esc(m.red)}</b> (Red). Waiting for ${esc(m.red)} to kick off…`;NET.hostName=m.red}
  if(m.t==='start'&&!NET.host){seedBase=m.seed;startMatch({red:m.red,blue:m.blue,seed:m.seed,mySide:'blue'})}
  if(m.t==='chal'&&M&&M.mode==='online'&&RD&&m.n===M.round)answerChallenge(m);
}
function hookConn(c){NET.conn=c;c.on('data',netData);c.on('close',netGone);c.on('error',()=>{});}
function hostOnline(){
  if(typeof Peer==='undefined'){toast('Online play could not load. Check your connection and refresh.',5000);return}
  const nm=$('#nameRed').value.trim()||'Player 1';NET.host=true;NET.hostName=nm;const seed=seedBase||Math.floor(Math.random()*1e9);
  const id='fl'+Math.random().toString(36).slice(2,10);
  $('#btnGo').hidden=true;$('#inviteBox').hidden=false;$('#inviteStatus').innerHTML='<b>Creating your invite link…</b>';
  const p=NET.peer=new Peer(id);
  p.on('open',()=>{const u=new URL(location.href);u.search='';u.searchParams.set('join',id);$('#inviteLink').value=u.href;
    $('#inviteStatus').innerHTML='<b>Waiting for your friend to join…</b> Send them the link and keep this page open.';
    $('#btnCopyInvite').onclick=async()=>{try{await navigator.clipboard.writeText(u.href);toast('Invite link copied.')}catch{$('#inviteLink').select()}}});
  p.on('connection',c=>{if(NET.conn){c.close();return}hookConn(c)});
  p.on('error',e=>{$('#inviteStatus').innerHTML='<b>Could not set up online play ('+esc(e.type||'error')+').</b> Refresh and try again.'});
  $('#btnKick').onclick=()=>{if(!joinedName)return;const names={red:nm,blue:joinedName};NET.send({t:'start',seed,red:nm,blue:joinedName});startMatch({...names,seed,mySide:'red'})};
}
const joinId=qs.get('join');
if(joinId){$('#setup').hidden=true;$('#joinBox').hidden=false;
  $('#btnJoin').onclick=()=>{
    if(typeof Peer==='undefined'){toast('Online play could not load. Refresh and try again.',5000);return}
    const nm=$('#joinName').value.trim()||'Player 2';$('#btnJoin').disabled=true;$('#joinStatus').textContent='Connecting…';
    const p=NET.peer=new Peer();let ok=false;
    p.on('open',()=>{const c=p.connect(joinId,{reliable:true});hookConn(c);c.on('open',()=>{ok=true;c.send({t:'hello',name:nm})})});
    p.on('error',e=>{$('#joinStatus').innerHTML='Could not reach the host. Ask them to keep their page open, or send a new link.';$('#btnJoin').disabled=false});
    setTimeout(()=>{if(!ok&&!NET.gone){$('#joinStatus').innerHTML='Still connecting. If this takes more than a few seconds, ask the host for a fresh link.';$('#btnJoin').disabled=false}},15000)}}
addEventListener('beforeunload',()=>NET.send({t:'bye'}));
async function answerChallenge(m){
  const A=D.players[RD.board[RD.paths[m.side].at(-1)]],B=D.players[RD.board[m.id]],label=chipLabel(X,m.key),type=m.key[0];
  const r=await modal('Challenge from '+M.names[m.side],`<p><b>${esc(M.names[m.side])}</b> says <b>${esc(A.n)}</b> and <b>${esc(B.n)}</b> are linked by <b>${esc(TYPE_NAME[type])}: ${esc(label)}</b>. The data does not show it.</p><div class="linkbtns"><a href="${wiki(A.w)}" target="_blank" rel="noopener">${esc(A.n)} ↗</a><a href="${wiki(B.w)}" target="_blank" rel="noopener">${esc(B.n)} ↗</a></div><p class="fine"><button type="button" class="btn ghost" data-fb="error" data-a="${esc(A.n)}" data-b="${esc(B.n)}" data-c="${esc(TYPE_NAME[type]+': '+label)}">Report this link as a data error</button></p><p class="fine">Check Wikipedia, then decide. If you overrule, the link counts.</p>`,[['Overrule: the link is valid','overrule'],['Decision stands','stand',true]]);
  NET.send({t:'chalres',n:M.round,r})}
async function remoteTurn(){
  const s=RD.turn,rdr=RD;
  while(true){
    const m=await NET.recv(m=>m.n===M.round&&m.side===s&&(m.t==='hint'||m.t==='back'||m.t==='move'));
    if(RD!==rdr||RD.over)return;
    if(m.t==='hint'){M.chips[s].push({type:m.type,kind:'hint',title:'Hint used'});RD.roundChips[s]++;updateAll();toast(`${M.names[s]} used a hint.`);continue}
    if(m.t==='back'){await retreat(s);return}
    const type=m.key[0],label=chipLabel(X,m.key);
    const entry={type,kind:m.res==='use'?'use':'miss',title:`${TYPE_NAME[type]}: ${label}${m.res==='use'?'':' (wrong)'}`};
    if(m.res==='use')await commitMove(s,m.id,m.key,entry);else await missTurn(s,m.key,entry);
    return}
}

/* ---------- computer ---------- */
function cpuMove(){
  if(!RD||RD.over||RD.turn!==M.cpuSide)return;const side=M.cpuSide;
  const hd=RD.paths[side].at(-1);const cells=GEO.cells;
  const avail=(a,b)=>X.shared(RD.board[a],RD.board[b]).filter(k=>!RD.used.has(k));
  // BFS from targets
  const dist=new Array(cells.length).fill(Infinity);const q=[];
  cells.forEach(c=>{if(isTarget(side,c)&&RD.owner[c.id]!=='locked'){dist[c.id]=0;q.push(c.id)}});
  while(q.length){const u=q.shift();for(const v of cells[u].nb){if(dist[v]!==Infinity)continue;const o=RD.owner[v];if(o==='locked'||o===side)continue;if(isTarget(side,cells[v])&&dist[v]===0)continue;
    if(avail(u,v).length||true){dist[v]=dist[u]+1;q.push(v)}}}
  // (distance ignores chips on purpose; legality checked per step)
  const opts=[];
  for(const n of cells[hd].nb){const o=RD.owner[n];if(o==='locked'||o===side)continue;const ks=avail(hd,n);if(ks.length)opts.push({n,ks,d:isTarget(side,cells[n])?0:dist[n]})}
  // better: BFS over edges with available chips
  const d2=new Array(cells.length).fill(Infinity);const qq=[];
  cells.forEach(c=>{if(isTarget(side,c)&&RD.owner[c.id]!=='locked'){d2[c.id]=0;qq.push(c.id)}});
  while(qq.length){const u=qq.shift();for(const v of cells[u].nb){if(d2[v]!==Infinity)continue;const o=RD.owner[v];if(o==='locked'||o===side||isTarget(side,cells[v]))continue;if(avail(u,v).length){d2[v]=d2[u]+1;qq.push(v)}}}
  opts.forEach(o=>o.d=isTarget(side,cells[o.n])?0:d2[o.n]);
  opts.sort((a,b)=>a.d-b.d);
  const finite=opts.filter(o=>o.d<Infinity);
  const diff=M.diff;
  // easy: sometimes blunder
  if(diff==='easy'&&Math.random()<.28){const ns=cells[hd].nb.filter(n=>RD.owner[n]!=='locked'&&RD.owner[n]!==side);const n=ns[Math.floor(Math.random()*ns.length)];
    const wrong=[...RD.used.keys()].length>=0?randomWrongKey(hd,n):null;
    if(wrong){cpuAct(()=>cpuFail(side,n,wrong));return}}
  if(!finite.length){ if(opts.length&&RD.paths[side].length>0&&Math.random()<.5&&diff!=='hard'){const o=opts[0];cpuAct(()=>cpuDo(side,o.n,o.ks[0]));return}
    cpuAct(()=>retreat(side));return}
  const best=finite[0].d;let pool=finite.filter(o=>o.d===best);
  if(diff==='easy'){pool=finite.filter(o=>o.d<=best+2)}
  const o=pool[Math.floor(Math.random()*pool.length)];
  let key;
  key=o.ks[Math.floor(Math.random()*o.ks.length)];
  cpuAct(()=>cpuDo(side,o.n,key));
}
function randomWrongKey(a,b){const ok=new Set(X.shared(RD.board[a],RD.board[b]));const types=['c','n','m','h'];for(let t=0;t<30;t++){const ty=types[Math.floor(Math.random()*4)];const src={c:D.clubs,n:D.nations,m:D.coaches,h:D.honours}[ty];const k=ty+':'+Math.floor(Math.random()*src.length);if(!ok.has(k)&&!RD.used.has(k)&&X.sets[RD.board[a]].has(k))return k}return null}
async function cpuAct(fn){busy=true;try{await fn()}finally{busy=false}}
async function cpuDo(side,n,key){
  const label=chipLabel(X,key);toast(`${M.names[side]} plays ${TYPE_NAME[key[0]]}: ${label}`,2200);await sleep(fast?10:700);
  await commitMove(side,n,key,{type:key[0],kind:'use',title:`${TYPE_NAME[key[0]]}: ${label}`})}
async function cpuFail(side,n,key){
  const label=chipLabel(X,key);toast(`${M.names[side]} tries ${TYPE_NAME[key[0]]}: ${label} and gets it wrong.`,2600);await sleep(900);
  RD.used.set(key,side);M.chips[side].push({type:key[0],kind:'miss',title:`${TYPE_NAME[key[0]]}: ${label} (wrong)`});RD.roundChips[side]++;
  RD.turn=other(side);updateAll();await sleep(500);nextTurn()}

// test hooks
window.__FL={move:(id,key)=>{claim={type:key[0],key};return cellClick(id)},get NET(){return NET},get M(){return M},get RD(){return RD},fast:v=>fast=v,cpuMove,get GEO(){return GEO},cellClick,X,D};
})();
