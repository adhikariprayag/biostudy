'use strict';
const $=s=>document.querySelector(s);
const icons={
 book:'M12 6c-3-2-6-2.6-10-1v14c4-1.6 7-1 10 1 3-2 6-2.6 10-1V5c-4-1.6-7-1-10 1v14',
 review:'M3 5v6h6M3.5 10a9 9 0 1 1 .8 6M12 7v5l3 2',
 progress:'M4 20v-6m7 6V8m7 12V3',
 moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',
 bulb:'M9 17v-1c0-2-4-3-4-8a7 7 0 1 1 14 0c0 5-4 6-4 8v1H9ZM10 21h4M12 17v-6m-2-2 2 2 2-2',
 quiz:'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
 save:'M6 3h12v18l-6-4-6 4Z',close:'M6 6l12 12M6 18L18 6',check:'M4 12l5 5L20 6',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.5',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
 timer:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2',
 lock:'M6 10h12v11H6zM8 10V7a4 4 0 1 1 8 0v3',
 leaf:'M3 21 15 9M6 18C1 5 16 6 21 3c0 13-5 19-15 15Z',
};
const ic=(name,size=20,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const btn=(action,label,cls='secondary',id='',title='')=>`<button class="${cls}" data-do="${action}" data-id="${id}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${label}</button>`;
const bar=(n,d)=>`<div class="bar" aria-hidden="true"><i style="width:${100*n/d}%"></i></div>`;
const num=n=>String(n).padStart(2,'0');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=(n,term)=>n+' '+term+(n===1?'':'s');
const source=code=>code.startsWith('T')?'Test '+code[1]+' · Q'+code.split('.')[1]+' · Adapted':({L:'Lecture notes · Adapted',N:'New practice',H:'Homework · Adapted',P:'Pearson quiz notes · Adapted'})[code];
let expanded=new Set([active().num]), query='', timer, modal=$('dialog');
function notice(msg){
  $('#toast').textContent=msg;$('#toast').classList.add('show');
  clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),2100);
}
function header(){
  document.documentElement.dataset.theme=state.night?'dark':'light';
  $('#theme').innerHTML=ic(state.night?'sun':'moon',21);
  $('#theme').title='Switch to '+(state.night?'light':'dark')+' mode';
  $('#theme').setAttribute('aria-label',$('#theme').title);
  $('nav').innerHTML=['study','review','progress'].map((n,i)=>`<button data-do="${n}" ${state.page===n?'aria-current="page"':''}>${ic(i? n:'book',19)}${n[0].toUpperCase()+n.slice(1)}${n==='review'&&state.misses.length?'<span class="badge">'+state.misses.length+'</span>':''}</button>`).join('');
}
function overview(){
  const done=complete().length;
  return `<div class="overview"><h1>${{study:'Biology finals',progress:'Your progress',review:'Review'}[state.page]}</h1>
  <div class="overall"><div><span>Overall progress</span><strong>${done} / ${lessons.length} concepts</strong></div>${bar(done,lessons.length)}</div></div>`;
}
function chapterRows(){
  let q=query.trim().toLowerCase();
  const results=chapters.map(c=>{
    const current=c.num===active().num, open=q||expanded.has(c.num);
    let items=c.items.filter(l=>('chapter '+c.num+' '+c.title+' '+l.title+' '+l.intro+' '+l.ideas.flat().join(' ')).toLowerCase().includes(q));
    if(!items.length)return '';
    return `<div class="ch ${current?'selected':''}"><button data-do="chapter" class="chapter" data-id="${c.num}" aria-expanded="${!!open}" ${q?'disabled':''}><span>${num(c.num)}</span><b>${c.title}</b>${ic(open?'down':'right',16)}</button>
    ${open?'<div class="items">'+items.map(l=>{
      let a=latest(l.id),selected=l.id===state.active;
      return `<button data-do="lesson" data-id="${l.id}" ${selected?'aria-current="step"':''}><span class="dot ${a?'done':''}">${a?ic('check',12):''}</span><span>${l.title}</span>${a?'<small>'+a.score+'/7</small>':''}</button>`;
    }).join('')+'</div>':''}</div>`;
  }).join('');
  return results||'<p class="muted pad">No matching concepts. Try a chapter number or another term.</p>';
}
function chaptersInner(inDialog=false){
  return `<div class="chapHead"><h2 ${inDialog?'id="modalTitle"':''}>Chapters</h2>
  ${btn('search',ic('search',20),'icon','','Search chapters')}${inDialog?btn('close',ic('close'),'icon','','Close'):''}</div>
  <div class="searchBox" ${query?'':'hidden'}><input type="search" placeholder="Search concepts" aria-label="Search concepts" value="${esc(query)}"></div>
  <div class="rows">${chapterRows()}</div>
  <div class="coverage">${btn('coverage',ic('info',17)+'Course coverage','plain')}</div>`;
}
function crumb(l){
  return `<div class="crumb"><span>Chapter ${l.num}</span><i></i>Concept ${l.index+1} of ${l.chapter.items.length}</div>`;
}
function lessonPage(l){
  const run=state.runs[l.id],resume=run&&!run.finished,prev=latest(l.id),saved=state.star.includes(l.id);
  return `<article class="card lesson">
    <div class="hero"><div class="words">${crumb(l)}<h2>${l.title}</h2><p>${l.intro}</p></div>
    <div class="art a${l.art}" aria-hidden="true"></div></div>
    <div class="notes"><h3>Key ideas</h3>
    <ol>${l.ideas.map(([head,body],i)=>`<li><span class="ordinal">${i+1}</span><p><b>${head}.</b> ${body}</p></li>`).join('')}</ol>
    <div class="example">${ic('bulb',23)}<div><b>Example</b><p>${l.example}</p></div></div>
    </div><div class="actions">
    ${btn('quiz',ic('quiz',19)+(resume?'Resume quiz':prev?'Retake quiz':'Start quiz'),'primary',l.id)}
    <span class="hint">${resume?'Question '+(run.pos+1)+' of 7':prev?'Last score · '+prev.score+'/7':'7 questions · Instant feedback'}</span>
    ${btn('star',ic('save',19,saved)+(saved?'Saved':'Save'),'plain star'+(saved?' saved':''),l.id,saved?'Remove saved concept':'Save concept')}</div>
    ${prev&&!resume?'<div class="below">'+btn('nextLesson',nextTitle(l),'plain',l.id)+'</div>':''}
    </article>`;
}
function nextTitle(l){return lessons[lessons.indexOf(l)+1]?'Next concept · '+lessons[lessons.indexOf(l)+1].title:'See progress'}
function study(){
  return `<div class="layout"><aside class="card">${chaptersInner()}</aside><div class="focus">
  ${btn('drawer',ic('list',19)+'Chapter '+active().num+' · '+active().chapter.title+ic('down',17),'drawer')}
  ${state.mode==='quiz'&&currentRun()?quizPage(currentRun()):lessonPage(active())}</div></div>`;
}
function quizPage(r){
  if(r.finished)return result(r);
  const i=r.pos,q=bank[r.ids[i]],l=lookup[q.lesson],chosen=r.answers[i],answered=chosen!==undefined,correct=chosen===0;
  return `<article class="card quiz">
  <div class="between"><div class="eyebrow">${r.cumulative?'Cumulative · Ch. '+l.num:r.review?'Missed questions':'Chapter '+l.num} · ${l.title}</div>${btn(r.review?'review':'lesson',ic('close'),'icon',r.id,r.review?'Return to review':'Pause and return to lesson')}</div>
  <div class="qcount"><b>Question ${i+1} of ${r.ids.length}</b><span>${score(r)} correct</span></div>
  <div class="segments">${r.ids.map((id,j)=>`<i class="${r.answers[j]!==undefined?(r.answers[j]===0?'good':'bad'):j===i?'current':''}"></i>`).join('')}</div>
  <h2 id="question" tabindex="-1">${q.prompt}</h2>
  <div class="options">${r.orders[i].map((n,k)=>`<button data-do="answer" data-id="${n}" class="choice ${answered?(n===0?'correct':chosen===n?'wrong':''):''}" ${answered?'disabled':''}><span>${'ABCD'[k]}</span><b>${q.choices[n]}</b>${answered&&(n===0||chosen===n)?ic(n===0?'check':'close'):''}</button>`).join('')}</div>
  ${answered?`<div role="status" tabindex="-1" id="feedback" class="feedback ${correct?'correct':'wrong'}"><strong>${ic(correct?'check':'close',20)}${correct?'Correct':'Incorrect'}</strong>${correct?'':'<p>Correct answer <b>'+q.choices[0]+'</b></p>'}<p>${q.why}</p></div>`:''}
  <div class="between qfoot"><small>${source(q.src)}</small>${answered?btn('advance',i===r.ids.length-1?'See results':'Next question','primary'):btn(r.review?'review':'lesson',r.review?'Back to review':'Pause quiz','plain',r.id)}</div></article>`;
}
function answerList(r){
  return r.ids.map((id,i)=>{
    let q=bank[id],a=r.answers[i];
    return `<details><summary>${ic(a===0?'check':'close',18)}<span>${q.prompt}</span>${ic('down',16)}</summary><div><p>Your answer <b>${q.choices[a]}</b></p>${a===0?'':'<p>Correct answer <b>'+q.choices[0]+'</b></p>'}<p>${q.why}</p><small>${source(q.src)}</small></div></details>`;
  }).join('');
}
function result(r){
  if(r.cumulative){
    const misses=r.ids.filter(id=>state.misses.includes(id)).length;
    return `<article class="card quiz result"><h2>Cumulative quiz</h2>
      <div class="score"><strong>${score(r)}/7</strong><div><h3>Quiz complete</h3><p>${misses?count(misses,'missed question')+' added to Review.':'You answered every question correctly.'} Your concept scores are unchanged.</p></div></div>
      <div class="buttons">${btn('review','Back to review','primary')}${btn('mixed','New cumulative quiz')}</div><h3>Answer breakdown</h3>${answerList(r)}</article>`;
  }
  const l=lookup[r.id],n=score(r),left=missed(r.id).length;
  return `<article class="card quiz result">${crumb(l)}<h2>${l.title}</h2>
  <div class="score"><strong>${n}/${r.ids.length}</strong><div><h3>${r.review?'Review complete':n===7?'Perfect score':n>=6?'Well done':'Worth another look'}</h3>
  <p>${r.review?'Your original quiz score is unchanged.':n<6?'This concept is flagged in Progress. A score of 6/7 or higher clears it.':'Your score is saved in Progress.'} ${left?count(left,'question')+' in Review.':''}</p></div></div>
  <div class="buttons">${left?btn('retry',ic('review',18)+'Retry missed ('+left+')','primary',r.id):''}
  ${r.review?btn('review','Back to review',left?'secondary':'primary'):btn('nextLesson',lessons.indexOf(l)===lessons.length-1?'See progress':'Next concept',left?'secondary':'primary',r.id)}
  ${btn('lesson','Read lesson','plain',r.id)}${!r.review?btn('quiz','Retake quiz','plain',r.id):''}</div>
  <h3>Answer breakdown</h3>${answerList(r)}</article>`;
}
function row(l,kind){
  const a=latest(l.id),n=missed(l.id).length;
  return `<div class="row"><div><small>Chapter ${l.num} · ${l.chapter.title}</small><b>${l.title}</b></div>
  ${kind==='miss'?btn('retry','Retry '+count(n,'question'),'secondary',l.id):
    (a?btn('history',a.score+'/7 · '+count(historyOf(l.id).length,'attempt'),'plain stat',l.id):'')+btn('lesson','Study','secondary',l.id)}
  </div>`;
}
function panel(title,items,empty,kind=''){
  return `<section class="card panel"><h2>${title}</h2>${items.length?items.map(l=>row(l,kind)).join(''):'<p class="muted">'+empty+'</p>'}</section>`;
}
function review(){
  if(state.mode==='mixed'&&state.mixed)return '<div class="reviewRun">'+quizPage(state.mixed)+'</div>';
  if(state.mode==='review'&&state.review)return '<div class="reviewRun">'+quizPage(state.review)+'</div>';
  const todo=lessons.filter(l=>missed(l.id).length);
  return `<p class="lead">Retry one concept at a time. A correct answer clears the question from this list.</p>
   ${panel('Missed questions ('+state.misses.length+')',todo,'No missed questions yet. Any incorrect answers will appear here.','miss')}
   <section class="card panel"><h2>Cumulative quiz</h2>
   <p class="muted">${complete().length<2?'Finish two concepts to unlock seven mixed questions from completed lessons.':'Practice seven questions picked from completed concepts. Your score is recorded separately and mistakes go into Review.'}</p>
   <div class="mixActions">${complete().length>=2?btn('mixed',state.mixed&&!state.mixed.finished?'Resume cumulative quiz':'Start cumulative quiz','primary'):''}
   ${state.mixedHistory.length?btn('history','Last score '+state.mixedHistory.at(-1).score+'/7 · '+count(state.mixedHistory.length,'attempt'),'plain stat','mixed'):''}</div></section>
   ${panel('Saved concepts' ,state.star.map(id=>lookup[id]),'Choose Save on a lesson to keep it here.')}
   ${panel('Finals priorities', ['6-2','7-3','8-3','9-1','9-3','10-2','11-2','11-3','12-1','13-2','14-2','14-3'].map(id=>lookup[id]).filter(l=>!latest(l.id)||latest(l.id).score<6),'You scored at least 6/7 on every priority concept.')}
   ${btn('study',ic('book',18)+'Continue studying','primary')}`;
}
function progress(){
  const done=complete(),at=Object.values(state.attempts).flat(),n=done.length;
  const av=n?Math.round(100*done.reduce((a,l)=>a+latest(l.id).score,0)/(7*n))+'%':'—';
  return `<div class="stats">${[['Concepts completed',n+' / '+lessons.length],['Latest score average',av],['Concept attempts',at.length],['Missed questions',state.misses.length]].map(([t,v])=>'<div class="card"><small>'+t+'</small><strong>'+v+'</strong></div>').join('')}</div>
  <p class="lead">A latest quiz score below 6/7 flags a concept for practice. The average uses your latest full quiz per concept. Cumulative scores appear in Review.</p>
  ${panel('Weak concepts ('+weak().length+')',weak(),n?'All completed concepts are at 6/7 or higher.':'Complete a seven-question quiz to see what needs practice.')}
  ${panel('Quiz history',done.sort((a,b)=>latest(b.id).time-latest(a.id).time),'Your completed quizzes will appear here. Select a score to see all attempts.')}
  <div class="footnote">${ic('lock',16)}Progress is saved in this browser on this device.</div>`;
}
function render(move=true){
  header();
  $('#main').innerHTML=overview()+(state.page==='study'?study():state.page==='review'?review():progress())+
    '<footer>'+btn('coverage',ic('info',16)+'Course coverage','plain')+'<span>Saved on this browser</span></footer>';
  if(move)window.scrollTo(0,0);
}
function show(title,body){
  modal.className='';
  modal.innerHTML='<div class="between"><h2 id="modalTitle">'+title+'</h2>'+btn('close',ic('close'),'icon','','Close')+'</div>'+body;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function coverage(){
  show('Course coverage',`<p>36 concepts and 252 questions cover Chapter 1 and Chapters 3–14. Each lesson ends with seven questions. You can jump to a chapter or work through them in order. Review includes priorities for finals revision and unlocks a cumulative quiz after two completed concepts.</p>
  <h3>Where the questions came from</h3>
  <p><b>Test 1 and Test 2.</b> Selected questions adapted from course recordings. The recordings were sampled, so some questions and diagrams are missing.</p>
  <p><b>Test 3.</b> 55 practice questions adapted from the 68-item text on Chapters 9–12. Reflections, repeats and some other items were omitted. The flower cross in Q44 uses red and white parents to clarify the intended pattern. Q48 uses a simplified genetic model.</p>
  <p><b>Pearson quiz notes.</b> 131 questions based on saved quiz summaries for Chapters 3, 4 and 6–14. Chapter 1 draws on the lecture and Chapter 5 on homework. The 31 new practice questions are labeled.</p>
  <h3>What’s missing</h3><p>Chapter 2 was skipped in the course plan. Chapter 15 (gene regulation) was unconfirmed for the final and is excluded. The full Pearson bank, original interactive diagrams and official grading keys were unavailable.</p>
  <p>Questions are adapted for practice. Answers follow the biology concepts and do not assume that earlier selections were correct. Illustrations are decorative.</p>`);
}
function attempts(id){
  show(id==='mixed'?'Cumulative quizzes':lookup[id].title,(id==='mixed'?state.mixedHistory:historyOf(id)).map((a,i)=>`<details><summary>Attempt ${i+1} · ${a.score}/7 <small>${new Date(a.time).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</small>${ic('down',16)}</summary><section>${answerList(a)}</section></details>`).reverse().join(''));
}
function refreshRows(){
  const root=modal.open?modal:$('aside');
  root.querySelector('.rows').innerHTML=chapterRows();
}
document.addEventListener('input',e=>{if(e.target.type==='search'){query=e.target.value;refreshRows()}});
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()});
function selectLesson(id){
  state.page='study';state.mode='lesson';state.active=id;query='';expanded=new Set([active().num]);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');
  if(!b||b.disabled)return;
  const {do:action,id}=b.dataset;
  switch(action){
    case 'close':modal.close();return;
    case 'profile':show('Study settings','<p>BioStudy · Biology finals</p><p>Completed scores, saved concepts, quiz drafts and missed questions stay in this browser. Clearing site data removes them. Other devices have separate progress.</p>'+btn('coverage',ic('info',18)+'Course coverage','secondary'));return;
    case 'coverage':coverage();return;
    case 'theme':state.night=!state.night;save();header();return;
    case 'history':attempts(id);return;
    case 'drawer':modal.className='mobileChapters';modal.innerHTML=chaptersInner(true);modal.showModal();return;
    case 'search':{
      const root=modal.open?modal:$('aside'),box=root.querySelector('.searchBox');
      box.hidden=!box.hidden;query='';box.querySelector('input').value='';refreshRows();
      if(!box.hidden)box.querySelector('input').focus();return;
    }
    case 'chapter':
      if(expanded.has(id))expanded.delete(id);else expanded.add(id);
      refreshRows();return;
    case 'star':{
      const has=state.star.includes(id);
      if(has)state.star=state.star.filter(v=>v!==id);else state.star.push(id);
      save();render(false);notice(has?'Removed from saved concepts':'Concept saved in Review');return;
    }
    case 'lesson':selectLesson(id);break;
    case 'study':case 'review':case 'progress':
      state.page=action;
      state.mode=action==='study'&&state.runs[state.active]&&!state.runs[state.active].finished?'quiz':'lesson';break;
    case 'quiz':startQuiz(id);break;
    case 'retry':startReview(id);break;
    case 'mixed':startCumulative();break;
    case 'answer':answer(Number(id));break;
    case 'advance':advance();break;
    case 'nextLesson':{
      const next=lessons[lessons.indexOf(lookup[id])+1];
      if(next)selectLesson(next.id);else{state.page='progress';state.mode='lesson'}break;
    }
    default:return;
  }
  modal.close();save();render(action!=='answer');
  if(action==='answer'){
    $('#feedback')?.focus({preventScroll:true});
    $('.qfoot')?.scrollIntoView({block:'nearest'});
  }else if($('#question'))$('#question').focus({preventScroll:true});
});
save();render();
