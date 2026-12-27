(()=>{
let me=null,myName='',pics={};
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};

document.head.append(make('style',{textContent:`
#account{text-align:center}
#account .dp{width:140px;height:140px;border-radius:50%;margin:20px auto 12px;background:var(--s) center/cover;display:flex;align-items:center;justify-content:center;font-size:56px;color:var(--g);border:3px solid var(--g)}
#chat h2.hasdp{background:var(--dp) left center/40px 40px no-repeat;padding-left:50px;min-height:40px}
#home li.hasdp{background:var(--s) 12px center/36px 36px no-repeat;padding-left:60px}
`}));

const openBtn=make('button',{className:'quiet',textContent:'👤 Account'});
const back=make('button',{className:'quiet',textContent:'← Back'});
const dp=make('div',{className:'dp'}),uname=make('h2'),note=make('p');
const gallery=make('button',{textContent:'🖼️ Gallery'}),camera=make('button',{textContent:'📷 Camera'});
const out=make('button',{className:'quiet',textContent:'Log out'});
const fromGallery=make('input',{type:'file',accept:'image/*',hidden:true});
const fromCamera=make('input',{type:'file',accept:'image/*',hidden:true});
fromCamera.setAttribute('capture','user');
const page=make('section',{id:'account',hidden:true},back,dp,uname,gallery,camera,note,out,fromGallery,fromCamera);
document.body.append(page);
$('home').querySelector('header').append(openBtn);
$('logout').hidden=true;

const circles={};
function round(url){
  if(circles[url])return circles[url];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><clipPath id="c"><circle cx="96" cy="96" r="96"/></clipPath><image href="${url}" width="192" height="192" clip-path="url(#c)"/></svg>`;
  return circles[url]='"data:image/svg+xml,'+encodeURIComponent(svg)+'"';
}

function paint(){
  const url=pics[myName];
  dp.style.backgroundImage=url?`url(${url})`:'';
  dp.textContent=url?'':(myName[0]||'').toUpperCase();
  uname.textContent='@'+myName;
  const title=document.querySelector('#chat h2');
  if(title){
    const p=pics[title.textContent.slice(1)];
    title.classList.toggle('hasdp',!!p);
    if(p)title.style.setProperty('--dp',`url(${round(p)})`);
  }
  for(const li of document.querySelectorAll('#home li')){
    if(!li.textContent.startsWith('💬 '))continue;
    const pic=pics[li.textContent.replace('💬 @','')];
    if(pic&&!li.classList.contains('hasdp')){li.classList.add('hasdp');li.style.backgroundImage=`url(${round(pic)})`}
  }
}
new MutationObserver(paint).observe($('home'),{childList:true,subtree:true});
const chatTitle=document.querySelector('#chat h2');
if(chatTitle)new MutationObserver(()=>{paint();if(me)load()}).observe(chatTitle,{childList:true});

async function load(){
  const {data,error}=await db.from('avatars').select('user_id,img').limit(500);
  if(error){note.textContent='Photo load nahi hui. Supabase wala step karo.';return}
  const ids=data.map(a=>a.user_id);
  const {data:people}=await db.from('profiles').select('id,username').in('id',ids);
  pics={};
  for(const p of people||[])pics[p.username]=data.find(a=>a.user_id===p.id).img;
  paint();
}

function adjust(bmp){
  return new Promise(done=>{
    const c=make('canvas',{width:260,height:260}),g=c.getContext('2d');
    c.style.cssText='width:260px;height:260px;border-radius:50%;touch-action:none;border:3px solid var(--g)';
    const zoom=make('input',{type:'range',min:1,max:4,step:.01,value:1});
    const ok=make('button',{textContent:'✓ Save photo'}),no=make('button',{className:'quiet',textContent:'Cancel'});
    const wrap=make('div',{},make('p',{textContent:'Drag karke set karo, slider se chhota-bada karo'}),c,zoom,ok,no);
    wrap.style.cssText='position:fixed;inset:0;background:#000;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px';
    let x=0,y=0,last=null;
    const draw=()=>{
      const k=260/Math.min(bmp.width,bmp.height)*zoom.value,w=bmp.width*k,h=bmp.height*k;
      x=Math.max(-(w-260)/2,Math.min((w-260)/2,x));
      y=Math.max(-(h-260)/2,Math.min((h-260)/2,y));
      g.drawImage(bmp,(260-w)/2+x,(260-h)/2+y,w,h);
    };
    c.onpointerdown=e=>{last=e;c.setPointerCapture(e.pointerId)};
    c.onpointermove=e=>{if(!last)return;x+=e.clientX-last.clientX;y+=e.clientY-last.clientY;last=e;draw()};
    c.onpointerup=c.onpointercancel=()=>last=null;
    zoom.oninput=draw;
    ok.onclick=()=>{
      const small=make('canvas',{width:192,height:192});
      small.getContext('2d').drawImage(c,0,0,192,192);
      wrap.remove();done(small.toDataURL('image/jpeg',.8));
    };
    no.onclick=()=>{wrap.remove();done(null)};
    document.body.append(wrap);draw();
  });
}

async function upload(input){
  const file=input.files[0];input.value='';
  if(!file)return;
  note.textContent='';
  try{
    const img=await adjust(await createImageBitmap(file));
    if(!img)return;
    note.textContent='Uploading…';
    const {error}=await db.from('avatars').upsert({user_id:me,img});
    if(error)throw error;
    pics[myName]=img;paint();note.textContent='Photo lag gayi ✓';
  }catch(e){note.textContent='Photo save nahi hui. Internet aur Supabase wala step check karo.'}
}

gallery.onclick=()=>fromGallery.click();
camera.onclick=()=>fromCamera.click();
fromGallery.onchange=()=>upload(fromGallery);
fromCamera.onchange=()=>upload(fromCamera);
openBtn.onclick=()=>{$('home').hidden=true;page.hidden=false;note.textContent='';paint();load()};
back.onclick=()=>{page.hidden=true;$('home').hidden=false};
out.onclick=()=>db.auth.signOut();

db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  me=id;pics={};page.hidden=true;
  myName=id?s.user.email.split('@')[0]:'';
  if(id)setTimeout(load,0);
});
})();
