(()=>{
let me=null,myName='',pics={};
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};

document.head.append(make('style',{textContent:`
#account{text-align:center}
#account .dp{width:140px;height:140px;border-radius:50%;margin:20px auto 12px;background:var(--s) center/cover;display:flex;align-items:center;justify-content:center;font-size:56px;color:var(--g);border:3px solid var(--g)}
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

function paint(){
  const url=pics[myName];
  dp.style.backgroundImage=url?`url(${url})`:'';
  dp.textContent=url?'':(myName[0]||'').toUpperCase();
  uname.textContent='@'+myName;
  for(const li of document.querySelectorAll('#home li')){
    if(!li.textContent.startsWith('💬 '))continue;
    const pic=pics[li.textContent.replace('💬 @','')];
    if(pic&&!li.classList.contains('hasdp')){li.classList.add('hasdp');li.style.backgroundImage=`url(${pic})`}
  }
}
new MutationObserver(paint).observe($('home'),{childList:true,subtree:true});

async function load(){
  const {data,error}=await db.from('avatars').select('user_id,img').limit(500);
  if(error){note.textContent='Photo load nahi hui. Supabase wala step karo.';return}
  const ids=data.map(a=>a.user_id);
  const {data:people}=await db.from('profiles').select('id,username').in('id',ids);
  pics={};
  for(const p of people||[])pics[p.username]=data.find(a=>a.user_id===p.id).img;
  paint();
}

async function upload(input){
  const file=input.files[0];input.value='';
  if(!file)return;
  note.textContent='Uploading…';
  try{
    const bmp=await createImageBitmap(file),side=Math.min(bmp.width,bmp.height);
    const c=make('canvas',{width:192,height:192});
    c.getContext('2d').drawImage(bmp,(bmp.width-side)/2,(bmp.height-side)/2,side,side,0,0,192,192);
    const img=c.toDataURL('image/jpeg',.75);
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
