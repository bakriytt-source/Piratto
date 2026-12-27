(()=>{
let me=null,hidden;
const blank=()=>({messages:[],group_messages:[],cut:{}});
hidden=blank();
const save=()=>{try{localStorage.setItem('hide-'+me,JSON.stringify(hidden))}catch(e){}};
const read=()=>{try{return {...blank(),...JSON.parse(localStorage.getItem('hide-'+me))}}catch(e){return blank()}};
const tableOf=b=>b.closest('#chat')?'messages':'group_messages';
const chatName=()=>document.querySelector('#chat h2').textContent;

function hide(){
  if(!me)return;
  for(const b of document.querySelectorAll('.b[data-id]')){
    const t=tableOf(b),id=+b.dataset.id;
    if(hidden[t].includes(id)||(t==='messages'&&id<=(hidden.cut[chatName()]||0)))b.style.display='none';
  }
  for(const li of document.querySelectorAll('#home li')){
    const name=li.textContent.replace('💬 ','');
    if(li.textContent.startsWith('💬 ')&&hidden.cut[name]&&!li.dataset.checked){
      li.dataset.checked=1;li.style.display='none';
      latest(name).then(id=>{if(id>hidden.cut[name])li.style.display=''});
    }
  }
}
new MutationObserver(hide).observe(document.body,{childList:true,subtree:true});

async function latest(name){
  const {data:p}=await db.from('profiles').select('id').eq('username',name.slice(1)).single();
  if(!p)return 0;
  const {data}=await db.from('messages').select('id')
    .or(`and(sender.eq.${me},recipient.eq.${p.id}),and(sender.eq.${p.id},recipient.eq.${me})`)
    .order('id',{ascending:false}).limit(1);
  return data?.[0]?.id||0;
}

function ask(title,choices){
  const wrap=document.createElement('div');
  wrap.style.cssText='position:fixed;inset:0;background:#000b;z-index:9;display:flex;align-items:flex-end;justify-content:center;padding:16px';
  const card=document.createElement('div');
  card.style.cssText='width:100%;max-width:440px;background:#151817;border-radius:20px;padding:18px';
  const h=document.createElement('p');h.textContent=title;card.append(h);
  for(const [label,fn] of [...choices,['Cancel']]){
    const btn=document.createElement('button');btn.textContent=label;
    if(!fn)btn.className='quiet';
    btn.onclick=()=>{wrap.remove();fn&&fn()};
    card.append(btn);
  }
  wrap.onclick=e=>{if(e.target===wrap)wrap.remove()};
  wrap.append(card);document.body.append(wrap);
}

async function everyone(table,id,b){
  const {data,error}=await db.from(table).delete().eq('id',id).select('id');
  if(error||!data.length)return alert('Delete nahi hua. Internet aur Supabase wala step check karo.');
  b.remove();
}

document.addEventListener('contextmenu',e=>{
  const b=e.target.closest('.b[data-id]');
  if(b){
    e.preventDefault();
    const t=tableOf(b),id=+b.dataset.id;
    const choices=[['Delete for me',()=>{hidden[t].push(id);save();b.style.display='none'}]];
    if(b.classList.contains('mine'))choices.push(['Delete for everyone',()=>everyone(t,id,b)]);
    return ask('Delete message?',choices);
  }
  const li=e.target.closest('#home li');
  if(li&&li.textContent.startsWith('💬 ')){
    e.preventDefault();
    const name=li.textContent.replace('💬 ','');
    ask('Delete chat with '+name+'?',[['Delete for me',async()=>{
      const last=await latest(name);
      if(!last)return;
      hidden.cut[name]=last;save();li.style.display='none';
    }]]);
  }
});

db.auth.onAuthStateChange((_,s)=>{
  const id=s?.user.id||null;
  if(id===me)return;
  me=id;hidden=me?read():blank();
  if(!me)return;
  setTimeout(()=>{
    for(const table of ['messages','group_messages']){
      db.channel('del-'+table+'-'+Date.now())
        .on('postgres_changes',{event:'DELETE',schema:'public',table},p=>{
          for(const b of document.querySelectorAll(`.b[data-id="${p.old.id}"]`))
            if(tableOf(b)===table)b.remove();
        }).subscribe();
    }
  },0);
});
})();
