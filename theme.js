(()=>{
const svg=(d,s=22)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor"><path d="${d}"/></svg>`;
const I={user:'M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-5 0-9 2.500-9 5.500V22h18v-2.500c0-3-4-5.500-9-5.500z',
chat:'M12 3C6.500 3 2 6.600 2 11c0 2.300 1.200 4.300 3 5.800L4 21l4.600-2.300c1.100.200 2.200.300 3.400.300 5.500 0 10-3.600 10-8S17.500 3 12 3zM7 12.500a1.500 1.500 0 110-3 1.500 1.500 0 010 3zm5 0a1.500 1.500 0 110-3 1.500 1.500 0 010 3zm5 0a1.500 1.500 0 110-3 1.500 1.500 0 010 3z',
group:'M9 12a4 4 0 100-8 4 4 0 000 8zm8 0a3 3 0 100-6 3 3 0 000 6zM9 14c-4 0-8 2-8 4.500V20h16v-1.500C17 16 13 14 9 14zm8 0l-1 .100c1.800 1.100 3 2.600 3 4.400V20h4v-2c0-2.300-3-4-6-4z',
image:'M3 4h18v16H3V4zm2 2v12h14V6H5zm1 10l4-5 3 3.500 2-2.500 3 4H6z',
camera:'M9 4L7.500 6H3v14h18V6h-4.500L15 4H9zm3 5a4.500 4.500 0 110 9 4.500 4.500 0 010-9z',
out:'M4 3h10v4h-2V5H6v14h6v-2h2v4H4V3zm12 5l5 4-5 4v-3H9v-2h7V8z'};
const wave=c=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="none" fill="none" stroke="#5dff91"><path d="${c}" stroke-width="10" opacity=".08"/><path d="${c}" stroke-width="1.500" opacity=".6"/></svg>`)}")`;
const bg=wave('M0 60C160 -10 260 90 400 0M0 760C140 660 250 810 400 650');

document.head.append(Object.assign(document.createElement('style'),{textContent:`
body{background:#030604!important}
body::before{content:'';position:fixed;inset:0;background:${bg} center/100% 100%;pointer-events:none;z-index:-1}
input,#home li,#account button.row{background-color:#0d120f!important;border:1px solid #27332b!important;border-radius:999px!important;box-shadow:inset 0 1px 0 #ffffff12}
button{background:linear-gradient(135deg,#9dffb8,#4fd97c)}
button.quiet{background:none}
button svg{vertical-align:-5px;margin-right:10px}
#home h1{display:flex;align-items:center;color:#fff;background:none;-webkit-text-fill-color:#fff}
#home h1 img{width:52px;height:52px;border-radius:12px;margin-right:2px;mix-blend-mode:screen}
#home h2{display:none!important}
.tabs button{border-radius:999px}
.tabs button.off,.tabs button{background:linear-gradient(135deg,#9dffb8,#4fd97c);color:#04210e}
.tabs button:last-child{background:#111613;color:#fff;border:1px solid #27332b}
.tabs button:last-child svg{color:#8ef0a8}
#home li{display:flex;align-items:center;min-height:62px;padding:10px 70px 10px 14px}
#home li.hasdp{padding-left:68px}
#home li[data-info]::after{top:auto}
#home li:not(.hasdp)[data-info],#home li:not(.hasdp){padding-left:20px}
#account{padding-top:16px}
#account>button:first-child{display:block;width:auto;margin:0}
#account .dp{width:200px;height:200px;position:relative;border:4px solid #7dffa4;box-shadow:0 0 24px #5dff9166}
#account .dp::after{content:'👑';position:absolute;right:0;bottom:4px;width:48px;height:48px;border-radius:50%;background:#0f2a19;border:1px solid #7dffa4;font-size:24px;display:flex;align-items:center;justify-content:center}
#account h2{font-size:30px;margin-bottom:12px}
#account button.row{display:flex;align-items:center;gap:14px;color:#fff;padding:22px 26px;margin-top:14px}
#account button.row svg{color:#7dffa4}
#account button.row::after{content:'›';margin-left:auto;color:#7dffa4;font-size:28px;line-height:1}
#account .out{margin-top:24px;border-top:1px solid #7dffa455;border-radius:0;padding-top:22px}
#chat{isolation:isolate}
#chat::before{content:'';position:fixed;inset:25% 15%;background:url(icon-192.png) center/contain no-repeat;opacity:.12;mix-blend-mode:screen;z-index:-1}
#chat .top{position:sticky;background:#0b120ef2;border:1px solid #2c4a37;border-radius:24px;padding:14px 18px;margin-top:8px;box-shadow:4px 4px 18px #5dff9133}
#chat .top h2{color:#fff}
.dots{position:absolute;right:8px;top:8px;width:40px!important;background:none;color:#fff;font-size:24px;box-shadow:none}
.b{border-radius:20px!important;border:1px solid #2c3830}
.theirs{background:#111613!important;color:#eef3ef!important}
.mine{background:linear-gradient(135deg,#10291a,#1d5231)!important;color:#fff!important;border-color:#5fe08a!important;box-shadow:0 0 12px #5dff9133}
.bar{background:transparent!important;align-items:center}
.bar input{flex:1;min-width:0;margin:0}
.bar button{width:auto;margin:0;flex:none}
.bar .clip{width:52px;height:52px;padding:0;border-radius:50%;background:#10291a;border:1px solid #3f7a53}
#chat .bar input[placeholder]{padding-right:52px}
#chat .bar .mic{background:none;box-shadow:none;margin-left:-58px;padding:10px}
.bar .go{padding:14px 20px}
`}));

/* first page */
const h1=$('home').querySelector('h1');
const logo=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c8ffd6"/><stop offset="1" stop-color="#2fae5b"/></linearGradient></defs><text x="14" y="82" font-family="Georgia,serif" font-weight="bold" font-style="italic" font-size="96" fill="url(#g)">P</text><path d="M2 68C30 48 62 46 98 30C70 56 36 52 2 68Z" fill="#7dffa4" stroke="#030604" stroke-width="3"/></svg>`;
const logoUrl='data:image/svg+xml,'+encodeURIComponent(logo);
h1.innerHTML=`<img src="${logoUrl}" alt="P"><span style="background:linear-gradient(90deg,#1f6b3a,#c8ffd6);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;margin-right:2px">I</span>RATTO`;
document.head.append(Object.assign(document.createElement('style'),{textContent:`
#home{position:relative;isolation:isolate}
#home:not(.sub)::after{content:'';position:absolute;right:-12px;top:80px;width:130px;height:130px;background:url("${logoUrl}") center/contain no-repeat;opacity:.13;z-index:-1}
#home:not(.sub)::before{content:'';position:absolute;right:-20px;top:0;width:62%;height:130px;z-index:-1;background:url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" preserveAspectRatio="none"><defs><linearGradient id="a" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#3ddc74" stop-opacity=".55"/><stop offset=".6" stop-color="#0f4a26" stop-opacity=".2"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><path d="M200 0V70C170 30 110 80 40 120C110 60 130 10 200 0Z" fill="url(#a)"/><path d="M40 120C110 60 130 10 200 0" fill="none" stroke="#5dff91" stroke-opacity=".5"/></svg>')}") center/100% 100%}
body:has(#home:not([hidden]):not(.sub))::before{display:none}
#home header{flex-wrap:nowrap}
#home header h1{font-size:37px!important;letter-spacing:1px!important;white-space:nowrap}
#home header h1 img{width:52px!important;height:52px!important}
#home header h1{font-size:40px;letter-spacing:2px;text-shadow:none}
#home header h1 img{width:58px;height:58px;mix-blend-mode:normal;margin-right:4px}
#home header button{display:flex;align-items:center;color:#8ef0a8;font-size:17px}
#me{color:#dfe6e1;font-size:18px;margin-top:6px}
.tabs{gap:20px;margin-top:22px}
.tabs button{display:flex;align-items:center;justify-content:center;font-size:18px;padding:18px}
.tabs button:first-child{box-shadow:0 0 22px #5dff9166}
#home:not(.chats) :is(#q,#note,#list,#more){display:none!important}
#home.chats :is(#q,#note,#list),#home.chats #more:not([hidden]){display:block!important}
#home.sub :is(header,#me){display:none!important}
`}));
for(const b of $('home').querySelectorAll('button')){
  if(b.textContent.includes('Account'))b.innerHTML=svg(I.user)+'Account';
  else if(b.textContent.includes('Chats'))b.innerHTML=svg(I.chat)+'Chats';
  else if(b.textContent.includes('Groups')&&!b.textContent.includes('New'))b.innerHTML=svg(I.group)+'Groups';
}

/* account page */
for(const b of $('account').querySelectorAll('button')){
  const t=b.textContent;
  if(t.includes('Gallery')){b.className='row';b.innerHTML=svg(I.image,28)+'Gallery'}
  if(t.includes('Camera')){b.className='row';b.innerHTML=svg(I.camera,28)+'Camera'}
  if(t.includes('Log out')){b.className='quiet out';b.innerHTML=svg(I.out)+'Log out'}
}

/* which page is open */
const recent=[...$('home').querySelectorAll('h2')].find(h=>h.textContent==='Chats');
const backBtn=$('home').firstElementChild;
const page=()=>{
  $('home').classList.toggle('sub',backBtn.style.display!=='none');
  $('home').classList.toggle('chats',recent.nextElementSibling.style.display!=='none');
};
new MutationObserver(page).observe($('home'),{subtree:true,attributes:true,attributeFilter:['style']});
page();

/* chat screen */
for(const bar of document.querySelectorAll('.bar')){
  const btns=bar.querySelectorAll('button');
  btns[0].classList.add('clip');
  btns[btns.length-1].classList.add('go');
  if(bar.closest('#chat'))btns[1].classList.add('mic');
}
const top=document.querySelector('#chat .top');
top.append(Object.assign(document.createElement('button'),{className:'dots',textContent:'⋮',onclick:()=>{
  const name=top.querySelector('h2').textContent;
  top.querySelector('button').click();
  setTimeout(()=>{
    const li=[...$('home').querySelectorAll('li')].find(l=>l.textContent==='💬 '+name);
    li?.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
  },900);
}}));
})();
