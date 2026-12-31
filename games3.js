(()=>{
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const INV='\u0001g:',LINES=['012','345','678','036','147','258','048','246'];
const svg=(d,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><path d="${d}"/></svg>`;
const BOT='M11 2h2v4h5a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h5zM9 10a2 2 0 100 4 2 2 0 000-4zm6 0a2 2 0 100 4 2 2 0 000-4zM8 16v1.500h8V16zM1 11h2v5H1zm20 0h2v5h-2z';
const TWO='M8 12a4 4 0 100-8 4 4 0 000 8zm9 0a3 3 0 100-6 3 3 0 000 6zM8 14c-4 0-7 2-7 4.500V20h14v-1.500C15 16 12 14 8 14zm9 0h-1c1 1 1 2.500 1 4v2h6v-2c0-2.300-3-4-6-4z';
let me=null,channel=null;

document.head.append(make('style',{textContent:`
#games{display:block!important;margin-top:16px}#home.sub #games{display:none!important}
#games>b{font-size:17px}
#games button,.gm .box{display:flex;align-items:center;gap:14px;background:#0d120f;color:#fff;border:1px solid #2c3a31;border-radius:22px;box-shadow:none;padding:12px 18px;text-align:left}
#games button span:nth-child(2){flex:1;font-weight:700}
.mini{display:grid;grid-template:repeat(2,22px)/repeat(2,22px);place-items:center;padding:6px;border:2px solid #3dff8f;border-radius:14px;font-weight:800;color:#3dff8f}.mini i{font-style:normal;color:#fff}
.gm{position:fixed!important;inset:0;max-height:none!important;border-radius:0!important;z-index:18!important;overflow:auto;padding:calc(env(safe-area-inset-top) + 14px) 20px 20px!important;background:radial-gradient(circle at 100% 0,#0f3a22,#030604 45%)!important;text-align:center;color:#fff}
.gm header{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:700;min-height:44px}
.gm header button{width:auto;margin:0;padding:0 6px;background:none;box-shadow:none;color:#3dff8f;font-size:30px}
.gm .chip{margin-left:auto;font-size:13px;border:1px solid #2c3a31;border-radius:99px;padding:5px 12px}
.gm .modes{display:flex;gap:14px}
.gm .modes button{flex:1;background:#0d120f;color:#fff;border:1.500px solid #1fd873;border-radius:22px;padding:20px 8px}
.gm .modes svg{color:#7dffb0}.gm .modes small{display:block;font-weight:400}
.gm .box{display:block;text-align:center;margin-top:30px;padding:22px}
.board{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:320px;margin:30px auto}
.board button{aspect-ratio:1;margin:0;padding:0;background:#111613;border:1.500px solid #38453d;border-radius:16px;box-shadow:none;font-size:52px;font-weight:800;color:#3dff8f;transform:none}
.board button.o{color:#fff}.board button.win{border-color:#3dff8f;box-shadow:0 0 18px #3dff8f88}
.board svg{width:62%;height:62%;fill:none;stroke:currentColor;stroke-width:13;stroke-linecap:round}
.board svg *{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .28s ease-out forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.board button.win{animation:pop .6s ease-in-out 3}@keyframes pop{50%{transform:scale(1.08)}}
.gm .score{display:flex;justify-content:center;gap:10px;margin-top:18px}
.gm .score span{flex:1;max-width:100px;border:1px solid #2c3a31;border-radius:14px;padding:8px;font-size:12px}.gm .score b{display:block;font-size:22px;color:#3dff8f}
.gm .level{display:flex;gap:8px;justify-content:center}.gm .level button{width:auto;margin:0;padding:6px 16px;font-size:13px;background:#111613;color:#fff;box-shadow:none}.gm .level button.on{background:#3dff8f;color:#04210e}
.baaz{position:relative;overflow:hidden;margin-top:10px;min-height:82px}
#games button.baaz{background:linear-gradient(110deg,#0d120f 45%,#5a1d10)}
.baaz::after{content:'🦅';position:absolute;right:26px;bottom:-24px;font-size:88px;opacity:.55;transform:rotate(-12deg)}
.invite button{width:auto;margin:8px 6px 0 0;padding:8px 16px}
`}));

const winner=b=>{for(const l of LINES){const [a,c,d]=l;if(b[a]!=='-'&&b[a]===b[c]&&b[a]===b[d])return {mark:b[a],line:l}}return b.includes('-')?null:{mark:'draw',line:''}};
const name=async id=>(await db.from('profiles').select('username').eq('id',id).single()).data?.username||'user';

/* home card: add more games to this list later */
const GAMES=[{title:'Tic Tac Toe',icon:'<span class="mini">✕<i>○</i><i>○</i>✕</span>',open:menu},{title:'Baaz: Sky Duel',cls:'baaz',icon:'<span class="mini">⚔️</span>',open:baazMenu}];
const home=make('div',{id:'games'},make('b',{textContent:'Games'}),...GAMES.map(g=>make('button',{className:g.cls||'',innerHTML:`${g.icon}<span>${g.title}</span><span>›</span>`,onclick:g.open})));
(document.getElementById('flicks')||document.querySelector('#home .tabs')).after(home);

/* one full screen, reused for every step */
function screen(){
  let s=document.querySelector('.gm');
  if(!s){
    s=make('div',{className:'sheet gm'});document.body.append(s);
    history.pushState({d:history.state?.d||0,game:1},'');
  }
  clearInterval(s.timer);s.tag={};
  const chip=make('span',{className:'chip',hidden:true}),body=make('div');
  s.replaceChildren(make('header',{},make('button',{textContent:'←',onclick:()=>history.back()}),'Tic Tac Toe',chip),body);
  return {s,body,chip,tag:s.tag,alive:function(){return s.isConnected&&s.tag===this.tag}};
}
addEventListener('popstate',()=>document.querySelector('.gm')?.remove());

function menu(){
  const {body}=screen();
  const mode=(icon,title,sub,onclick)=>make('button',{innerHTML:`${svg(icon,54)}<br>${title}<small>${sub}</small>`,onclick});
  body.append(make('div',{className:'board',innerHTML:[...'xoxox--ox'].map(c=>`<button class="${c}" disabled>${c==='x'?'✕':c==='o'?'○':''}</button>`).join('')}),
    make('h3',{textContent:'Choose Mode'}),make('div',{className:'modes'},mode(BOT,'Bot','Play vs AI',bot),mode(TWO,'Player','Join a friend',invite)));
}

const MARK={x:'<svg viewBox="0 0 100 100"><path pathLength="1" d="M18 18L82 82"/><path pathLength="1" d="M82 18L18 82"/></svg>',
  o:'<svg viewBox="0 0 100 100"><circle pathLength="1" cx="50" cy="50" r="34"/></svg>','-':''};
let audio;
function feel(freq){
  navigator.vibrate?.(18);
  try{
    audio=audio||new AudioContext();audio.resume();
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
    o.frequency.value=freq;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);
    o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.13);
  }catch(e){}
}
function scores(box,a,d,b,left,right){
  box.replaceChildren(...[[left,a],['Draw',d],[right,b]].map(([label,n])=>make('span',{},make('b',{textContent:n}),label)));
}
function drawBoard(body,onCell){
  const cells=Array.from({length:9},(_,i)=>make('button',{onclick:()=>onCell(i)}));
  const score=make('div',{className:'score'}),info=make('h3'),extra=make('div');
  body.append(score,make('div',{className:'board'},...cells),info,extra);
  let first=true,ended=false;
  return {score,info,extra,set(board){
    const w=winner(board);let added='';
    cells.forEach((c,i)=>{
      const v=board[i];
      if((c.dataset.v||'-')!==v){c.dataset.v=v;c.innerHTML=MARK[v];if(v!=='-')added=v}
      c.className=v+(w?.line.includes(i)?' win':'');
    });
    if(added&&!first)feel(w&&!ended?880:added==='x'?520:390);
    first=false;ended=!!w;
  }};
}

/* bot */
function best(b,mark){
  const w=winner(b);
  if(w)return {score:w.mark==='draw'?0:-1};
  let top={score:-2};
  for(let i=0;i<9;i++)if(b[i]==='-'){
    const score=-best(b.slice(0,i)+mark+b.slice(i+1),mark==='x'?'o':'x').score;
    if(score>top.score)top={score,i};
  }
  return top;
}
const tally={x:0,draw:0,o:0},LEVELS={Easy:.75,Medium:.3,Hard:0};
let level='Medium',round=0;
function bot(){
  const sc=screen();let board='---------',busy=false;
  const levels=make('div',{className:'level'},...Object.keys(LEVELS).map(n=>make('button',{textContent:n,className:n===level?'on':'',onclick:()=>{level=n;bot()}})));
  sc.body.append(levels);
  const ui=drawBoard(sc.body,i=>{
    if(busy||board[i]!=='-'||winner(board))return;
    put(i,'x');if(!winner(board))botMove();
  });
  function botMove(){
    busy=true;sc.chip.textContent='Bot…';
    setTimeout(()=>{
      if(!sc.alive())return;
      const free=[...board].flatMap((v,n)=>v==='-'?[n]:[]);
      busy=false;put(free.length===9||Math.random()<LEVELS[level]?free[Math.random()*free.length|0]:best(board,'o').i,'o');
    },450);
  }
  function put(i,m){
    board=board.slice(0,i)+m+board.slice(i+1);ui.set(board);
    const w=winner(board);sc.chip.textContent=w?'Game over':'● Your Turn';
    if(!w)return;
    tally[w.mark]++;round++;scores(ui.score,tally.x,tally.draw,tally.o,'You','Bot');
    ui.info.textContent=w.mark==='draw'?'Draw!':w.mark==='x'?'You win! 🎉':'Bot wins';
    ui.extra.replaceChildren(make('button',{textContent:'Play again',onclick:bot}));
  }
  scores(ui.score,tally.x,tally.draw,tally.o,'You','Bot');ui.set(board);
  sc.chip.hidden=false;sc.chip.textContent='● Your Turn';
  if(round%2)botMove();
}

/* Baaz: the game runs full screen inside the app */
const DUEL='\u0001a:';
function arena(query){
  const {s,body}=screen();
  s.style.setProperty('padding','0','important');s.querySelector('header').remove();
  const frame=make('iframe',{src:'baaz3.html'+query,allow:'autoplay'});
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0';
  const close=make('button',{textContent:'✕',onclick:()=>history.back()});
  close.style.cssText='position:fixed;top:44px;left:50%;transform:translateX(-50%);width:auto;margin:0;padding:4px 14px;background:#0009;color:#fff';
  body.append(frame,close);
}
/* challenge straight from an open chat */
const top_=document.querySelector('#chat .top');
top_?.append(make('button',{textContent:'⚔️',title:'Baaz duel',style:'position:absolute;right:52px;top:8px;width:40px;background:none;box-shadow:none;font-size:20px',onclick:async()=>{
  const who=top_.querySelector('h2').textContent.slice(1);
  if(!confirm('@'+who+' ko Baaz duel ka challenge bhejein?'))return;
  const {data}=await db.from('profiles').select('id').eq('username',who).single();
  const code=String(100000+Math.random()*900000|0);
  try{await chatSend(data.id,DUEL+code);arena('?host='+code)}catch(e){alert('Challenge nahi gaya')}
}}));
function baazMenu(){
  const sc=screen();sc.s.querySelector('header').childNodes[1].textContent='Baaz: Sky Duel';
  const list=make('div');
  const pick=make('button',{textContent:'👥 Dost ko challenge karo',onclick:async()=>{
    list.textContent='Loading…';
    const {data}=await db.from('messages').select('sender,recipient').order('id',{ascending:false}).limit(300);
    const ids=[...new Set((data||[]).map(m=>m.sender===me?m.recipient:m.sender))];
    const {data:people}=ids.length?await db.from('profiles').select('id,username').in('id',ids):{data:[]};
    list.replaceChildren(...(people||[]).map(p=>make('button',{className:'quiet',textContent:'@'+p.username,onclick:async()=>{
      const code=String(100000+Math.random()*900000|0);
      try{await chatSend(p.id,DUEL+code);arena('?host='+code)}catch(e){alert('Challenge nahi gaya')}
    }})));
    if(!people?.length)list.textContent='Pehle kisi se chat shuru karo.';
  }});
  sc.body.append(make('div',{className:'box'},make('h3',{textContent:'🦅 Aasmaan ki ladaai'}),make('button',{textContent:'🤖 Bot / Menu',onclick:()=>arena('')}),pick,list));
}

/* invitation inside the encrypted chat */
async function chatSend(to,text){
  const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const idb=await req(indexedDB.open('piratto',1));
  const mine=(await req(idb.transaction('k').objectStore('k').get(me))).privateKey;
  const {data,error}=await db.from('public_keys').select('pub').eq('user_id',to).single();
  if(error)throw error;
  const curve={name:'ECDH',namedCurve:'P-256'},enc=new TextEncoder(),b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
  const pub=await crypto.subtle.importKey('jwk',data.pub,curve,false,[]);
  const key=await crypto.subtle.deriveKey({name:'ECDH',public:pub},mine,{name:'AES-GCM',length:256},false,['encrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const out=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(me+'|'+to)},key,enc.encode(text));
  const sent=await db.from('messages').insert({sender:me,recipient:to,iv:b64(iv),body:b64(out)}).select().single();
  if(sent.error)throw sent.error;
}
async function challenge(to){
  const {data,error}=await db.from('ttt_games').insert({x:me,o:to}).select().single();
  if(error)return alert('Request nahi gayi: '+error.message);
  play(data.id);
  chatSend(to,INV+data.id).catch(e=>console.warn(e));
}
function invite(){
  const sc=screen();
  const list=make('div');
  const send=make('button',{textContent:'➤ Send Request',onclick:async()=>{
    send.disabled=true;list.textContent='Loading…';
    const {data}=await db.from('messages').select('sender,recipient').order('id',{ascending:false}).limit(300);
    const ids=[...new Set((data||[]).map(m=>m.sender===me?m.recipient:m.sender))];
    const {data:people}=ids.length?await db.from('profiles').select('id,username').in('id',ids):{data:[]};
    if(!sc.alive())return;
    list.replaceChildren(...(people||[]).map(p=>make('button',{className:'quiet',textContent:'@'+p.username,onclick:e=>{e.target.disabled=true;challenge(p.id)}})));
    if(!people?.length)list.textContent='Pehle kisi se chat shuru karo.';
  }});
  sc.body.append(make('div',{className:'box'},make('h3',{textContent:'Join a Game'}),make('p',{textContent:'Send a join request to your friend in chat.'}),send,list,make('button',{className:'quiet',textContent:'Cancel',onclick:menu})));
}

/* live game: the server checks every move */
const act=(gid,a,cell=null)=>db.rpc('ttt_act',{gid,act:a,cell});
function play(gid){
  const sc=screen();let g=null,busy=false,rank=-1,other='friend';
  const ui=drawBoard(sc.body,async i=>{
    if(busy||!g||g.status!=='active'||g.board[i]!=='-'||g[g.turn]!==me)return;
    busy=true;
    const before=g.board;ui.set(before.slice(0,i)+g.turn+before.slice(i+1));
    const {data,error}=await act(gid,'move',i);
    busy=false;
    if(error){ui.set(before);return refresh()}
    apply(data);
  });
  function apply(n){
    if(!n||!sc.alive())return;
    const r=[...n.board].filter(v=>v!=='-').length+(n.status==='pending'?0:n.status==='active'?1:100);
    if(r<rank)return;
    rank=r;g=n;ui.set(g.board);
    const mine=g.x===me?'x':'o';
    sc.chip.hidden=g.status!=='active';sc.chip.textContent=g.turn===mine?'● Your Turn':`@${other}'s turn`;
    ui.info.textContent=g.status==='pending'?`Waiting for @${other}…`:g.status==='active'?`You are ${mine==='x'?'✕':'○'}`:g.status==='done'?(g.winner==='draw'?'Draw!':g.winner===mine?'You win! 🎉':`@${other} wins`):'Invitation closed';
    const btn=(textContent,onclick)=>make('button',{className:'quiet',textContent,onclick});
    ui.extra.replaceChildren(g.status==='pending'&&g.x===me?btn('Cancel request',async()=>apply((await act(gid,'cancel')).data))
      :g.status==='active'?btn('Leave game',async()=>{if(confirm('Game chhodna hai?'))apply((await act(gid,'quit')).data)})
      :g.status==='done'?btn('Rematch',()=>challenge(g.x===me?g.o:g.x)):'');
  }
  let counted=false;
  async function tallyUp(){
    const {data}=await db.from('ttt_games').select('*').eq('status','done')
      .or(`and(x.eq.${g.x},o.eq.${g.o}),and(x.eq.${g.o},o.eq.${g.x})`).limit(500);
    if(!sc.alive()||!Array.isArray(data))return;
    let a=0,d=0,b=0;
    for(const m of data)m.winner==='draw'?d++:(m.winner==='x'?m.x:m.o)===me?a++:b++;
    scores(ui.score,a,d,b,'You','@'+other);
  }
  async function refresh(){
    if(busy||!sc.alive())return;
    const {data}=await db.from('ttt_games').select('*').eq('id',gid).single();
    if(!data||!sc.alive())return;
    if(other==='friend')other=await name(data.x===me?data.o:data.x);
    if(!busy)apply(data);
    if(g&&(!counted||g.status==='done'&&counted!=='done')){counted=g.status==='done'?'done':true;tallyUp()}
  }
  sc.s.timer=setInterval(()=>sc.alive()?refresh():clearInterval(sc.s.timer),2000);
  sc.s.refresh=refresh;refresh();
}

async function answer(gid,yes){
  const {error}=await act(gid,yes?'accept':'decline');
  if(error)return alert('Invitation ab valid nahi hai.');
  if(yes)play(gid);
}
/* show invitations as cards in the chat */
async function cards(){
  for(const span of document.querySelectorAll('#box .b span')){
    if(span.textContent.startsWith(DUEL)){
      const code=span.textContent.slice(DUEL.length).replace(/\D/g,''),mine=span.closest('.b').classList.contains('mine');
      const card=make('div',{className:'invite'},make('b',{textContent:'🦅 Baaz duel challenge'}),make('br'));
      if(!mine)card.append(make('button',{textContent:'Join',onclick:()=>arena('?join='+code)}));
      span.replaceWith(card);continue;
    }
    if(!span.textContent.startsWith(INV))continue;
    const gid=+span.textContent.slice(INV.length),card=make('div',{className:'invite'},make('b',{textContent:'🎮 Tic Tac Toe invite'}));
    span.replaceWith(card);
    const {data:g}=await db.from('ttt_games').select('*').eq('id',gid).maybeSingle();
    if(!g)continue;
    if(g.status==='pending'&&g.o===me)card.append(make('br'),make('button',{textContent:'Accept',onclick:()=>answer(gid,true)}),
      make('button',{textContent:'Decline',onclick:e=>{answer(gid,false);e.target.parentNode.querySelectorAll('button').forEach(b=>b.remove())}}));
    else if(g.status==='active'||g.status==='pending')card.append(make('br'),make('button',{textContent:'Open game',onclick:()=>play(gid)}));
    else card.append(make('p',{textContent:'Game finished'}));
  }
}
new MutationObserver(cards).observe(document.getElementById('box')||document.body,{childList:true,subtree:true});

db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  me=id;document.querySelector('.gm')?.remove();
  if(channel){db.removeChannel(channel);channel=null}
  if(!id)return;
  setTimeout(()=>{
    channel=db.channel('ttt-'+id+Date.now())
      .on('postgres_changes',{event:'*',schema:'public',table:'ttt_games'},async p=>{
        document.querySelector('.gm')?.refresh?.();
        if(p.eventType==='INSERT'&&p.new.o===id&&!document.hidden){
          const who=await name(p.new.x);
          if(confirm(`@${who} ne Tic Tac Toe ke liye bulaya hai. Khelna hai?`))answer(p.new.id,true);
        }
      }).subscribe();
  },0);
});
})();
