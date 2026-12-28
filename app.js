'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const symbols = {
  pin:'<path d="M20 10c0 5-6 10-8 12-2-2-8-7-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  ticket:'<path d="M4 5h16q2 0 2 2v3a2 2 0 0 0 0 4v3q0 2-2 2H4q-2 0-2-2v-3a2 2 0 0 0 0-4V7q0-2 2-2Z"/><path d="M15 5v2m0 4v2m0 4v2"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  bookmark:'<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.8L5 21Z"/>',
  save:'<g class="plus"><path d="M12 5v14M5 12h14"/></g><path class="yes" pathLength="1" d="m5 12 5 5 9-11"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
  spark:'<path fill="currentColor" stroke="none" d="M10 1c1.3 7 3 9 10 10-7 1-8.7 3-10 11C9 14 7 12 0 11 7 10 9 8 10 1Zm10-1c.3 3 1 3.6 4 4-3 .4-3.7 1-4 4-.4-3-1-3.6-4-4 3-.4 3.6-1 4-4Zm-.5 15c.4 2.4 1 3 3.5 3.5-2.5.4-3.1 1-3.5 3.5-.5-2.5-1-3.1-3.5-3.5 2.5-.5 3-1.1 3.5-3.5Z"/>',
  sliders:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  left:'<path d="m14.5 5-7 7 7 7"/>',right:'<path d="m9.5 5 7 7-7 7"/>',
  up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',external:'<path d="M6 18 18 6M6 6h12v12"/>',
  sort:'<path d="M7 20V4L3 8m14-4v16l4-4"/>',
  share:'<path d="M12 15V2m-5 5 5-5 5 5M6 10H4v9q0 2 2 2h12q2 0 2-2v-9h-2"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[name]+'</svg>';
$$('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
const money = amount => amount.toString().replace(/(\d)(?=(\d{3})+$)/g,'$1 ')+' ₽';
const get = id=>events.find(e=>e.id===id);
const dayName = (day,short=false)=> day ? day+(short?' янв':' января') : (short?'31 дек':'31 декабря');
const week = ['чт','пт','сб','вс','пн','вт','ср'];
const minPrice = slots=>Math.min(...slots.map(s=>s.price));
const priceOf = (e,slots)=> (e.arrival?'':'от ')+money(minPrice(slots));
function dayText(slots,short=false){
  const ds=[...new Set(slots.map(s=>s.day))];
  if(ds.length===1)return dayName(ds[0],short);
  if(ds.length===2)return (ds[0]||dayName(0,short))+' и '+dayName(ds[1],short);
  const runs=[];
  for(const d of ds){
    if(d>1 && runs.at(-1)?.[1]===d-1)runs.at(-1)[1]=d;
    else runs.push([d,d]);
  }
  return runs.map(([a,b])=>!a?dayName(0,short):a===b?a:a+'–'+b).join(', ')+(short?' янв':' января');
}
const prefs='kulisy.rostov.2027';
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem(prefs)||'[]').filter(get))}catch{}
const state={day:null,genre:'Все',saved:false,q:'',budget:0,time:'all',venue:'',order:'pick'};
const dialog=$('#details'), hero=$('#hero');
let opened=null, currentSlots=[], lastFocus=null, noticeTimer;
function notify(msg){
  const box=dialog.open?$('#popupMsg'):$('#toast');
  clearTimeout(noticeTimer);
  for(const n of [$('#popupMsg'),$('#toast')])n.hidden=true;
  box.textContent=msg;box.hidden=false;
  noticeTimer=setTimeout(()=>box.hidden=true,1800);
}
function mark(button,e){
  if(!button.firstChild)button.innerHTML=icon('save');
  button.dataset.save=e.id;
  const on=saved.has(e.id);
  button.setAttribute('aria-pressed',String(on));
  button.title=(on?'Убрать из списка':'Добавить в список');
  button.setAttribute('aria-label',button.title+' — '+e.name);
}
function badges(){
  $('#saved b').hidden=!saved.size;
  $('#saved b').textContent=saved.size;
  $('#saved').setAttribute('aria-label','Мой список, событий '+saved.size);
  $$('[data-save]').forEach(b=>mark(b,get(b.dataset.save)));
}
function toggle(id){
  const removing=saved.has(id);
  if(removing)saved.delete(id);else saved.add(id);
  let stored=true;
  try{localStorage.setItem(prefs,JSON.stringify([...saved]))}catch{stored=false}
  badges();
  notify((removing?'Убрано из списка':'Добавлено в мой список')+(stored?'':' · до закрытия страницы'));
  if(state.saved){
    const idx=$$('#cards .save').findIndex(b=>b.dataset.save===id);
    render();
    if(!dialog.open)($$('#cards .save')[Math.max(0,Math.min(idx,saved.size-1))]||$('#saved')).focus({preventScroll:true});
  }
}
document.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-save]');
  if(button)toggle(button.dataset.save);
});
window.addEventListener('storage',ev=>{
  if(ev.key!==prefs)return;
  try{saved=new Set(JSON.parse(ev.newValue||'[]').filter(get));badges();if(state.saved)render()}catch{}
});

// В карусели предварительный сдвиг отделён от выбора события.
const featured=['nutcracker','sinatra','superstar','museum'].map(get);
const tones=['#0a142a','#321808','#36150d','#052920'];
let slide=0, drag=null;
const cycle=n=>(n+featured.length)%featured.length;
$('#layers').innerHTML=featured.map((e,i)=>'<div class="back" style="--tone:'+tones[i]+'"></div><div class="scene" data-id="'+e.id+'" style="--tone:'+tones[i]+'"><img alt="" draggable="false" src="assets/'+e.picture+'.webp"></div>').join('');
const backs=$$('.back'), scenes=$$('.scene');
featured.forEach((e,i)=>{
  const button=document.createElement('button');
  button.setAttribute('aria-label','Показать «'+e.name+'»');
  button.onclick=()=>move(i-slide);
  $('#dots').append(button);
});
function caption(animate=false){
  const e=featured[slide];
  $('#featureTitle').textContent=e.name;
  $('#featureTitle').classList.toggle('long',e.name.length>14);
  $('#featureGenre').textContent=e.genre;
  $('#rating').textContent=e.age+'+';
  $('#featureDate').textContent=dayText(e.slots);
  $('#featurePlace').textContent=e.venue;
  $('#choose span').textContent='Билеты '+priceOf(e,e.slots);
  $('#choose').setAttribute('aria-label','Выбрать сеанс — '+e.name+', '+priceOf(e,e.slots));
  mark($('#heroSave'),e);
  $$('#dots button').forEach((b,i)=>b.setAttribute('aria-current',String(i===slide)));
  $('#now').textContent=(slide+1)+' из '+featured.length+'. '+e.name+'. '+dayText(e.slots);
  if(animate&&!reduce.matches)$('#featureInfo').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
}
function paint(offset=0,instant=false){
  const p=reduce.matches?0:Math.min(1,Math.abs(offset));
  const neighbour=cycle(slide+(offset<0?1:-1));
  scenes.forEach((node,i)=>{
    const main=i===slide, near=neighbour===i;
    const value=main?1-p:near?p:0;
    const x=main?offset*.28:near?(Math.sign(offset)||1)*(p-1)*.28:0;
    const transition=(reduce.matches||instant)?'none':'opacity 360ms ease, transform 490ms cubic-bezier(.19,.89,.26,1.08)';
    node.style.transition=transition;
    node.style.transform=reduce.matches?'none':'translate3d('+x*100+'%,0,0) scale('+(1-(1-value)*.042)+')';
    node.style.opacity=value;
    backs[i].style.transition=transition;
    backs[i].style.opacity=value;
  });
}
function move(delta){
  if(!delta)return;
  if(!drag&&!reduce.matches){
    const target=scenes[cycle(slide+delta)];
    if(Number(getComputedStyle(target).opacity)<.02){
      target.style.transition='none';
      target.style.transform='translate3d('+Math.sign(delta)*23+'%,0,0) scale(.96)';
      target.getBoundingClientRect();
    }
  }
  slide=cycle(slide+delta);
  paint();caption(true);
}
$('#prev').onclick=()=>move(-1);
$('#next').onclick=()=>move(1);
$('#choose').onclick=()=>openEvent(featured[slide]);
hero.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();move(e.key==='ArrowRight'?1:-1);
};
hero.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,samples:[[e.clientX,e.timeStamp]],dx:0};
  hero.setPointerCapture(e.pointerId);
};
hero.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.locked){
    if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
    if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
    drag.locked=true;
  }
  drag.samples.push([e.clientX,e.timeStamp]);
  while(drag.samples.length>2 && e.timeStamp-drag.samples[0][1]>110)drag.samples.shift();
  drag.dx=dx;
  paint(Math.max(-1,Math.min(1,dx/Math.min(470,hero.clientWidth))),true);
};
function finish(e){
  if(!drag||drag.id!==e.pointerId)return;
  const {dx,samples}=drag;
  const [x0,t0]=samples[0], [x,t]=samples.at(-1);
  const v=(x-x0)/Math.max(1,t-t0);
  const flick=Math.abs(dx)>24&&Math.abs(v)>.52&&Math.sign(v)===Math.sign(dx)&&e.timeStamp-t<100;
  if(e.type==='pointerup'&&(Math.abs(dx)>Math.min(108,hero.clientWidth*.19)||flick))move(dx<0?1:-1);
  else paint();
  drag=null;
}
hero.onpointerup=hero.onpointercancel=hero.onlostpointercapture=finish;
reduce.addEventListener('change',()=>{drag=null;paint(0,true)});
paint(0,true);caption();

// Отбор идёт по сеансам. Цена относится только к подходящим сеансам.
const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim();
const sortNames=['Все','Театр','Концерты','Джаз','Балет','Стендап','Шоу'];
for(const name of sortNames){
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{state.genre=name;render();b.scrollIntoView({block:'nearest',inline:'nearest'})};
  $('#genres').append(b);
}
const slotsFor=e=>e.slots.filter(s=>(state.day===null||s.day===state.day)
  &&(!state.budget||s.price<=state.budget)
  &&(state.time==='all'||(state.time==='day'?s.time<'18:00':s.time>='18:00')));
function filtered(){
  const words=clean(state.q).split(' ');
  const results=[];
  for(const e of events){
    if(state.saved&&!saved.has(e.id)||state.venue&&state.venue!==e.venue)continue;
    if(state.genre!=='Все'&&state.genre!==e.kind&&!(state.genre==='Концерты'&&e.kind==='Джаз')&&!(state.genre==='Театр'&&e.kind==='Балет'))continue;
    const hay=clean([e.name,e.kind,e.genre,e.venue,e.description,e.address,e.id==='sinatra'?'Frank Sinatra':e.id==='beburishvili'?'Бебуришвили Удобный':''].join(' '));
    if(!words.every(w=>hay.includes(w)))continue;
    const slots=slotsFor(e);
    if(slots.length)results.push({e,slots});
  }
  if(state.order==='price')results.sort((a,b)=>minPrice(a.slots)-minPrice(b.slots));
  if(state.order==='date')results.sort(({slots:[a]},{slots:[b]})=>a.day-b.day||a.time.localeCompare(b.time));
  return results;
}
function makeCard({e,slots},index){
  const card=document.createElement('article');
  card.className='card';
  const day=dayText(slots,true);
  const times=[...new Set(slots.map(s=>s.time))];
  const timing=day+(times.length===1?' · '+(e.arrival?'сбор в ':'')+times[0]:slots.every(s=>s.day===slots[0].day)?' · '+times.join(', '):'');
  card.innerHTML='<a class="open-card" href="#'+e.id+'"><span class="frame"><img alt="" loading="'+(index<4?'eager':'lazy')+'" src="assets/'+e.picture+'.webp" data-image="'+e.picture+'"><span class="tag">'+e.genre+'</span><span class="price">'+priceOf(e,slots)+'</span></span><span class="when">'+timing+'</span><h2 class="name">'+e.name+'</h2><span class="where">'+e.venue+'</span></a><button class="save round"></button>';
  mark(card.lastChild,e);
  card.firstChild.onclick=ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    ev.preventDefault();openEvent(e,slots);
  };
  return card;
}
function chips(){
  const list=$('#applied');
  list.replaceChildren();
  const add=(name,action)=>{
    const b=document.createElement('button');
    b.textContent=name;b.insertAdjacentHTML('beforeend',icon('close'));
    b.onclick=()=>{action();render()};
    list.append(b);
  };
  if(state.day!==null)add(dayName(state.day),()=>state.day=null);
  if(state.budget)add('До '+money(state.budget),()=>state.budget=0);
  if(state.time!=='all')add(state.time==='eve'?'С 18:00':'До 18:00',()=>state.time='all');
  if(state.venue)add(state.venue,()=>state.venue='');
  list.hidden=!list.childElementCount;
  if(!list.hidden){
    const reset=document.createElement('button');reset.textContent='Сбросить';
    reset.onclick=()=>{clearFilters();render()};list.append(reset);
  }
}
function render(){
  const items=filtered();
  hero.hidden=state.saved||Boolean(state.q);
  $('#heading').textContent=state.saved?'Мой список':state.q?'Результаты поиска':'Афиша на каникулы';
  $('#saved').setAttribute('aria-pressed',String(state.saved));
  $('#calendar span').textContent=state.day===null?'31 дек — 10 янв':dayName(state.day);
  $('#clear').hidden=!state.q;
  $('kbd').hidden=!!state.q;
  $$('#genres button').forEach(b=>b.setAttribute('aria-pressed',String(state.genre===b.textContent)));
  $('#sort').value=state.order;
  $('#orderLabel span').textContent=$('#sort').selectedOptions[0].textContent;
  const n=Number(!!state.budget)+Number(!!state.venue)+Number(state.time!=='all');
  $('#filters b').textContent=n;$('#filters b').hidden=n===0;
  chips();
  $('#cards').replaceChildren(...items.map(makeCard));
  $('#count').textContent='Найдено событий — '+items.length;
  $('#empty').hidden=!!items.length;
  if(!items.length){
    const empty=state.saved&&!saved.size;
    $('#empty h2').textContent=empty?'В списке пока пусто':'Ничего не нашлось';
    $('#empty p').textContent=empty?'Нажмите плюс на обложке, чтобы сохранить событие в этом браузере.':'Попробуйте другую дату, жанр или запрос.';
    $('#reset').textContent=empty?'К афише':'Сбросить фильтры';
  }
}
function clearFilters(){
  Object.assign(state,{day:null,genre:'Все',venue:'',budget:0,time:'all',q:'',order:'pick'});
  $('#query').value='';$('#genres').scrollLeft=0;
}
$('#saved').onclick=()=>{state.saved=!state.saved;clearFilters();searchMode(false);render()};
$('#reset').onclick=()=>{if(!saved.size)state.saved=false;clearFilters();render();$('#heading').scrollIntoView({block:'nearest'})};
$('#sort').onchange=e=>{state.order=e.target.value;render()};
$('#query').oninput=e=>{state.q=e.target.value;render()};
$('#clear').onclick=()=>{$('#query').value=state.q='';render();$('#query').focus()};
function searchMode(open){
  $('header').classList.toggle('searching',open);
  $('#find').setAttribute('aria-expanded',String(open));
  $('#find').setAttribute('aria-label',open?'Закрыть поиск':'Поиск по афише');
  $('#find').innerHTML=icon(open?'close':'search');
  if(open)$('#query').focus();
}
$('#find').onclick=()=>{
  const open=!$('header').classList.contains('searching');
  if(!open){$('#query').value=state.q='';render()}
  searchMode(open);
};
document.addEventListener('keydown',e=>{
  if($('dialog[open]'))return;
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&document.activeElement!==$('#query')){
    e.preventDefault();searchMode(true);
  }
  if(e.key==='Escape'&&document.activeElement===$('#query')){
    $('#query').value=state.q='';$('#query').blur();searchMode(false);render();
  }
});
$('#up').onclick=()=>{window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});$('.logo').focus({preventScroll:true})};
for(const d of $$('dialog')){
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',ev=>{
    if(ev.target!==d)return;
    const rect=d.getBoundingClientRect();
    if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)d.close();
  });
}
function setDay(day){
  state.day=day;$('#dates').close();render();
  $('#afisha').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
}
for(let day=0;day<=10;day++){
  const b=document.createElement('button');
  b.innerHTML='<span>'+week[day%7]+'</span>'+dayName(day,true);
  b.onclick=()=>setDay(day);
  $('#days').append(b);
}
$('#calendar').onclick=()=>{
  $$('#days button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.day)));
  $('#dates').showModal();
  $$('#days button')[state.day??0].focus();
};
$('#allDays').onclick=()=>setDay(null);
for(const v of [...new Set(events.map(e=>e.venue))].sort((a,b)=>a.localeCompare(b,'ru')))$('#venue').add(new Option(v,v));
$('#sortMobile').innerHTML=$('#sort').innerHTML;
$('#filters').onclick=()=>{
  $('#budget').value=state.budget;$('#time').value=state.time;
  $('#venue').value=state.venue;$('#sortMobile').value=state.order;
  $('#options').showModal();
};
$('#defaults').onclick=()=>$('#filtersForm').reset();
$('#filtersForm').onsubmit=ev=>{
  ev.preventDefault();
  state.budget=Number($('#budget').value);state.time=$('#time').value;
  state.venue=$('#venue').value;state.order=$('#sortMobile').value;
  $('#options').close();render();
  $('#afisha').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
};
function source(link){
  const host=new URL(link).hostname;
  return {'afisha.yandex.ru':'Яндекс Афиша','standuprostov.ru':'Сайт клуба','rnd.kassir.ru':'Kassir.ru','rostovfilarm.ru':'Филармония','teatr3.com':'Сайт театра','rnd.ticketland.ru':'Ticketland','rnd.kassy.ru':'Кассы.ру'}[host]||host;
}
function chooseSlot(s){
  const url=s.url||opened.url,extra=s.other||opened.other;
  $('#buy').href=url;
  $('#buy').setAttribute('aria-label','Перейти к билетам — '+source(url));
  const box=$('#additional');
  const label=document.createElement('strong');
  label.textContent=dayName(s.day,true)+' · '+s.time+' · '+money(s.price);
  box.replaceChildren(label);
  if(extra){
    const a=document.createElement('a');
    a.href=extra;a.target='_blank';a.rel='noopener noreferrer';
    a.innerHTML=source(extra)+icon('external');
    box.append(a);
  }else box.append(source(url));
}
function sessions(slots,chosen=slots[0]){
  currentSlots=slots;
  $('#timesTitle').textContent=opened.arrival?'Сбор гостей':slots.length===1?'Дата и время':'Выберите сеанс';
  $('#sessions').replaceChildren(...slots.map(s=>{
    const row=document.createElement('label');
    row.className='slot';
    row.innerHTML='<input type="radio" name="session"><span>'+dayName(s.day,true)+', '+week[s.day%7]+'</span><strong>'+s.time+'</strong><em>'+priceOf(opened,[s])+'</em>';
    row.firstChild.checked=s===chosen;
    row.firstChild.onchange=()=>chooseSlot(s);
    return row;
  }));
  $('#more').hidden=slots.length===opened.slots.length;
  chooseSlot(chosen);
}
$('#more').onclick=()=>{
  const selected=currentSlots[$$('#sessions input').findIndex(c=>c.checked)];
  sessions(opened.slots,selected);
  $('#sessions input:checked').focus();
};
function openEvent(e,slots=e.slots,push=true){
  if(push){
    lastFocus=document.activeElement;
    history.pushState({detail:true},'', '#'+e.id);
  }
  opened=e;
  $('#cover').src='assets/'+e.picture+'.webp';$('#cover').dataset.image=e.picture;
  $('#eventTitle').textContent=e.name;
  $('#type').textContent=[e.genre,e.age+'+',e.duration].filter(Boolean).join(' · ');
  $('#desc').textContent=e.description;
  $('#map strong').textContent=e.venue;
  $('#map small').textContent=e.address;
  $('#map').href='https://yandex.ru/maps/39/rostov-na-donu/?text='+encodeURIComponent('Ростов-на-Дону, '+e.address+', '+e.venue);
  $('#map').setAttribute('aria-label',e.venue+', '+e.address+'. Открыть карту');
  mark($('#detailSave'),e);
  $('#popupMsg').hidden=true;
  sessions(slots,slots.reduce((a,b)=>b.price<a.price?b:a));
  if(!dialog.open)dialog.showModal();
  $('.scroll').scrollTop=0;
}
dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  if(opened&&location.hash==='#'+opened.id){
    if(history.state?.detail)history.back();
    else history.replaceState(null,'',location.pathname+location.search);
  }
  opened=null;
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  else $('#saved').focus({preventScroll:true});
  lastFocus=null;
});
function syncRoute(){
  const item=get(location.hash.slice(1));
  if(item&&(!dialog.open||opened!==item))openEvent(item,item.slots,false);
  if(!item&&dialog.open)dialog.close();
}
window.addEventListener('popstate',syncRoute);
window.addEventListener('hashchange',syncRoute);
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);notify('Ссылка скопирована')}
  catch{window.prompt('Скопируйте ссылку',location.href)}
};
badges();render();syncRoute();
