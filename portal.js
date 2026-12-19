
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const en=document.documentElement.lang==='en', t=(cn,eng)=>en?eng:cn;
const home=en?'/en/':'/';
const dialog=$('#overlay'), lang=$('#lang'), menu=$('#hamb'),nav=$('#nav');
const el=(name,txt,cls)=>{const n=document.createElement(name);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const link=(href,txt,cls)=>{const n=el('a',txt,cls);n.href=href;return n};
const params=new URLSearchParams(location.search);
const save=(key,value)=>{try{localStorage.setItem('jl:'+key,value)}catch{}};
function theme(dark){
 document.documentElement.classList.toggle('dark',dark);
 $('link[rel=icon]').href=dark?'/favicon-dark.svg':'/favicon.svg';
 $('#mode').setAttribute('aria-pressed',String(dark));
}
theme(document.documentElement.classList.contains('dark'));
$('#mode').onclick=()=>{
 const dark=!document.documentElement.classList.contains('dark');
 theme(dark);save('theme',dark?'dark':'light');
};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',e=>{
 try{if(!localStorage.getItem('jl:theme'))theme(e.matches)}catch{}
});
function switcher(){
 lang.search=location.search;
 lang.hash=location.hash;
}
switcher();
lang.onclick=()=>save('language',en?'zh-CN':'en');
window.addEventListener('hashchange',switcher);
function navOpen(open){
 nav.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',String(open));
}
menu.onclick=()=>navOpen(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#hamb'))navOpen(false)});
function pop(cls,label){
 const close=el('button','×','x');close.setAttribute('aria-label',t('关闭','Close'));
 close.onclick=()=>dialog.close();
 dialog.className=cls;dialog.setAttribute('aria-label',label);dialog.replaceChildren();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;dialog.scrollLeft=0;
 return close;
}
dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('a'))dialog.close()});
dialog.addEventListener('close',()=>dialog.replaceChildren());
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')navOpen(false);
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search()}
});
function listing(container){
 const labs=container.dataset.list==='labs',sort=$('select'),options=all('.opts [data-value]');
 const entries=all('[data-entry]').map(node=>({node,cat:node.dataset.cat,tags:JSON.parse(node.dataset.tags||'[]'),title:node.querySelector('h3').textContent}));
 const per=12;
 function apply(){
   const q=new URLSearchParams(location.search);
   const cat=q.get('cat')||'', tag=q.get('tag')||'', key=q.get('sort')||'';
   const subset=entries.filter(r=>!cat||cat===r.cat);
   let shown=subset.filter(r=>labs?(!key||key===r.node.dataset.ref):(!tag||r.tags.includes(tag)));
   const total=shown.length,last=Math.max(1,Math.ceil(total/per)),i=Math.min(last,Math.max(1,parseInt(q.get('page'),10)||1));
   const href=changes=>{
     const next=new URLSearchParams(q);
     for(const [k,v] of Object.entries({page:null,...changes}))v?next.set(k,v):next.delete(k);
     return location.pathname+(next.size?'?'+next:'');
   };
   for(const opt of options){
     opt.classList.toggle('on',opt.dataset.value===cat);
     opt.href=href({cat:opt.dataset.value,tag:null});
     if(opt.classList.contains('on'))opt.parentNode.scrollLeft=opt.offsetLeft-opt.parentNode.offsetLeft-12;
   }
   sort.value=key;
   sort.onchange=()=>navigate(href({sort:sort.value}));
   if(key==='time')shown.sort((a,b)=>a.node.dataset.mins-b.node.dataset.mins);
   if(key==='name')shown.sort((a,b)=>a.title.localeCompare(b.title,en?'en':'zh-CN'));
   if(key==='date')shown.sort((a,b)=>b.node.dataset.date.localeCompare(a.node.dataset.date));
   const sub=$('#subtags');sub.replaceChildren();
   if(!labs&&(cat||tag)){
     const tags=new Map();
     subset.forEach(x=>x.tags.forEach(tag=>tags.set(tag,(tags.get(tag)||0)+1)));
     const popular=[...tags].sort((a,b)=>b[1]-a[1]).slice(0,9).map(x=>x[0]);
     if(tag&&!popular.includes(tag))popular.unshift(tag);
     for(const choice of popular)sub.append(link(href({tag:choice===tag?'':choice}),choice+(choice===tag?' ×':''),choice===tag?'pill':''));
   }
   $('#count').textContent=total+(labs?t(' 个实验',' labs'):t(' 篇文章',' articles'));
   const box=$('#entries');
   box.replaceChildren(...shown.slice((i-1)*per,i*per).map(x=>x.node));
   if(!total)box.append(link(location.pathname,t('没有匹配结果，清除筛选','No matches. Clear filters'),'link reset'));
   const pages=$('#pages');pages.replaceChildren();
   if(last>1){
     if(i>1)pages.append(link(href({page:i-1}),t('上一页','Previous'),'link'));
     const select=el('select');select.setAttribute('aria-label',t('跳转页码','Page'));
     for(let n=1;n<=last;n++)select.append(new Option(`${n} / ${last}`,n,false,n===i));
     select.onchange=()=>navigate(href({page:select.value}));
     pages.append(select);
     if(i<last)pages.append(link(href({page:i+1}),t('下一页','Next'),'link'));
   }
   switcher();
 }
 function navigate(href){
    history.pushState(null,'',href);apply();window.scrollTo(0,0);
 }
 container.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||a.pathname!==location.pathname||a.origin!==location.origin)return;
    e.preventDefault();navigate(a.href);
 });
 apply();window.addEventListener('popstate',apply);
}
if($('[data-list]'))listing($('[data-list]'));
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/iic/g,'i2c').replace(/usart|串口/g,'uart').replace(/[\s_-]+/g,'');
let indexPromise;
function index(){
 if(!indexPromise)indexPromise=fetch(home+'search.json').then(r=>{
   if(!r.ok)throw Error('index unavailable');
   return r.json();
 }).then(rows=>rows.map(([kind,title,url,terms,sections])=>({
    kind,title,url,terms,name:normalize(title),lead:normalize(terms),
    sections:sections.map(([id,h,b])=>({id,h,b,key:normalize(h+' '+b)}))
 }))).catch(e=>{indexPromise=null;throw e});
 return indexPromise;
}
function search(){
 navOpen(false);
 const label=t('搜索文章、专题和实验','Search articles, topics and labs');
 const close=pop('search',label),top=el('div','','flex'),input=el('input'),results=el('div');
 input.type='search';input.placeholder=label+'…';input.setAttribute('aria-label',label);
 results.id='results';results.setAttribute('aria-live','polite');top.append(input,close);dialog.append(top,results);
 input.focus();let selected=0,timer;
 results.append(el('p',t('正在加载本站索引…','Loading search index…'),'minor'));
 function run(data){
  results.replaceChildren();selected=0;
  const raw=input.value.trim(),q=normalize(raw);
  if(!q){
    results.append(el('p',t('试试这些关键词','Try a keyword'),'minor'));
    for(const s of ['OTA','UART','xTaskCreate','HardFault','AHT21']){
      const button=el('button',s,'pill');button.onclick=()=>{input.value=s;input.focus();run(data)};results.append(button);
    }return;
  }
  const hits=[];
  for(const item of data){
    const {name,lead,sections}=item;
    const section=sections.find(s=>normalize(s.h).includes(q));
    const part=section||sections.find(s=>s.key.includes(q));
    const score=name===q?8:name.startsWith(q)?6:name.includes(q)?5:section?4.5:lead.includes(q)?4:part?2:0;
    if(score)hits.push({item,score,part:score>=5?null:part});
  }
  hits.sort((a,b)=>b.score-a.score);
  results.append(el('p',hits.length?hits.length+t(' 条结果',' results'):t('没有结果，请尝试其他术语。','No matches. Try another search.'),'minor'));
  const options=[];
  for(const {item,part} of hits.slice(0,40)){
    const type={article:t('文章','Article'),topic:t('专题','Topic'),lab:t('实验','Lab')}[item.kind];
    const row=link(item.url+(part?.id?'#'+part.id:''),'','item');
    if(item.url.startsWith('https:')){row.target='_blank';row.rel='noopener noreferrer'}
    row.append(el('small',type+(part?.h?' · '+part.h:'')),el('strong',item.title));
    const full=part?.b||item.terms;
    const at=Math.max(0,full.toLowerCase().indexOf(raw.toLowerCase())-28);
    row.append(el('small',(at?'…':'')+full.slice(at,at+104)+(full.length>at+104?'…':'')));
    options.push(row);results.append(row);
  }
  if(hits.length>40)results.append(el('p',t('显示前 40 条。输入更多关键词缩小范围。','Top 40 shown. Refine your search to narrow the list.'),'minor'));
  function active(){options.forEach((node,i)=>node.classList.toggle('picked',i===selected))}
  active();
  input.onkeydown=e=>{
    if(e.isComposing||!options.length||!q||!input.value.trim())return;
    if(e.key==='Enter'){e.preventDefault();options[selected].click()}
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();selected=(selected+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;active();
      options[selected].scrollIntoView({block:'nearest'});
    }
  };
 }
 index().then(data=>{
   run(data);input.oninput=()=>{input.onkeydown=null;clearTimeout(timer);timer=setTimeout(()=>run(data),65)};
 }).catch(()=>results.replaceChildren(el('p',t('索引加载失败，请重新打开搜索。','Search unavailable. Please reopen search.'))));
}
$('#find').onclick=search;

async function copy(text,button,original){
 try{
   await navigator.clipboard.writeText(text);button.textContent=t('已复制','Copied');
 }catch{
   const box=el('textarea');box.value=text;document.body.append(box);box.select();
   if(document.execCommand('copy'))button.textContent=t('已复制','Copied');
   else prompt(t('请复制','Copy'),text);
   box.remove();
 }
 setTimeout(()=>button.textContent=original,1400);
}
for(const button of all('.copyanchor')){
 button.onclick=()=>copy(location.origin+location.pathname+'#'+button.parentElement.id,button,'#');
}
for(const pre of all('.reading pre')){
 const code=pre.querySelector('code')||pre;
 const lang=code.className.match(/language-([\w+-]+)/)?.[1]||t('代码','Code');
 const wrap=el('div','','code'), bar=el('div','','flexend'), btn=el('button',t('复制代码','Copy'));
 btn.onclick=()=>copy(code.textContent,btn,t('复制代码','Copy'));
 bar.append(el('span',lang.toUpperCase()),btn);
 pre.before(wrap);wrap.append(bar,pre);
 if(code.textContent.trim().split('\n').length>32){
   const show=el('button',t('展开全部','Expand code'),'expand');
   pre.classList.add('short');
   show.onclick=()=>{show.textContent=pre.classList.toggle('short')?t('展开全部','Expand code'):t('收起','Collapse')};
   wrap.append(show);
 }
}
for(const img of all('.reading img')){
 img.tabIndex=0;
 const zoom=()=>{
   const name=img.alt||t('查看图片','View image'),close=pop('zoom',name);
   const title=el('div','','flexend'),large=new Image();
   title.append(el('b',name),close);
   large.src=img.currentSrc||img.src;large.alt=name;
   large.onclick=()=>{
     const full=large.classList.toggle('actual');
     if(full&&img.dataset.original)large.src=img.dataset.original;
     if(!full){dialog.scrollLeft=0;dialog.scrollTop=0}
   };
   if(img.dataset.original){
     const original=link(img.dataset.original,t('查看原图 ↗','Original ↗'),'link');
     original.target='_blank';original.rel='noopener';title.insertBefore(original,close);
   }
   dialog.append(title,large);close.focus();
 };
 img.onclick=zoom;
 img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom()}};
}
const sectionList=all('aside [data-anchor]').map(a=>[a,document.getElementById(a.dataset.anchor)]).filter(pair=>pair[1]);
if(sectionList.length){
 const panel=$('aside');
 let current;
 function observe(){
   const pair=sectionList.findLast(([,node])=>node.getBoundingClientRect().top<135)||sectionList[0];
   if(current===pair[0])return;
   current?.classList.remove('on');current=pair[0];current.classList.add('on');
   if(current.offsetTop<panel.scrollTop||current.offsetTop+current.offsetHeight>panel.scrollTop+panel.clientHeight)
      panel.scrollTop=current.offsetTop-panel.clientHeight/3;
 }
 window.addEventListener('scroll',observe,{passive:true});observe();
 for(const l of all('.mobiletoc a'))l.onclick=()=>{$('.mobiletoc').open=false};
}
const activeTopic=all('[data-topic]').find(el=>el.dataset.topic===params.get('topic'));
if(activeTopic){
 activeTopic.hidden=false;$('#more-reading').hidden=true;
 const back=all('[data-series]').find(el=>el.dataset.series===params.get('topic'));
 if(back){
   const trail=$('.trail');trail.replaceChildren(back.cloneNode(true),el('i','›'),el('span',activeTopic.firstElementChild.textContent.split('·').at(-1)));
 }
}
function target(){
 if(!location.hash)return;
 let id;
 try{id=decodeURIComponent(location.hash.slice(1))}catch{return}
 const h=document.getElementById(id);
 if(h){const more=h.closest('details');if(more)more.open=true;h.scrollIntoView()}
}
if(location.hash)requestAnimationFrame(target);
