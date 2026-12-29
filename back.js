(()=>{
const home=$('home');
const form=[...document.querySelectorAll('body>section')].find(s=>!s.id&&!s.querySelector('.bar'));
const group=[...document.querySelectorAll('body>section')].find(s=>!s.id&&s.querySelector('.bar'));
const shown=s=>s&&!s.hidden;
let skip=false;
const depth=()=>history.state?.d||0;
function level(){
  if(shown($('chat'))||shown(group))return 2;
  if(shown($('account'))||shown(form))return 1;
  return shown(home)&&home.firstElementChild.style.display!=='none'?1:0;
}
function sync(){
  if(skip)return;
  const want=level();
  for(let d=depth()+1;d<=want;d++)history.pushState({d},'');
  if(want<depth()){skip=true;history.go(want-depth())}
}
addEventListener('popstate',()=>{
  if(skip){skip=false;return sync()}
  const sheet=document.querySelector('.sheet');
  if(sheet){sheet.remove();return sync()}
  if(shown($('chat')))$('chat').querySelector('.top button').click();
  else if(shown(group))group.querySelector('button').click();
  else if(shown($('account')))$('account').querySelector('button').click();
  else if(shown(form))[...form.querySelectorAll('button')].find(b=>b.textContent==='Cancel').click();
  else if(level())home.firstElementChild.click();
  setTimeout(sync,0);
});
new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','style']});
})();
