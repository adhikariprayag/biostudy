'use strict';
const chapters=[], lessons=[], lookup={}, bank={};
for(const chunk of material.trim().split(/^#/m).slice(1)){
  const [meta,...entries]=chunk.trim().split(/^@/m);
  const [num,title,art]=meta.trim().split('|');
  const chapter={num,title,art,items:[]};
  chapters.push(chapter);
  entries.forEach((block,index)=>{
    const [title,intro,a,b,c,example,...rows]=block.trim().split('\n');
    const id=num+'-'+(index+1);
    const questions=rows.map((row,j)=>{
      const [src,prompt,...rest]=row.split('|');
      const why=rest.pop();
      if(rest.length!==4||new Set(rest).size!==4||!why)throw Error(id+' '+row);
      const q={id:id+'-'+j,lesson:id,src,prompt,choices:rest,why};
      bank[q.id]=q;
      return q;
    });
    if(questions.length!==7)throw Error('Invalid quiz '+id);
    const lesson={id,title,num,chapter,index,art,intro,ideas:[a,b,c].map(s=>s.split('|')),example,questions};
    chapter.items.push(lesson);lessons.push(lesson);lookup[id]=lesson;
  });
}
const key='biostudy.pages.v1';
const defaults=()=>({active:lessons[0].id,read:[],steps:{},section:'learn',page:'study',night:false,mixed:null,mixedHistory:[],star:[],attempts:{},misses:[],runs:{},mode:'lesson',review:null});
let storageOK=true;
function readState(){
  try{
    const s=JSON.parse(localStorage.getItem(key));
    if(s&&lookup[s.active])return Object.assign(defaults(),s);
  }catch(e){storageOK=false}
  return defaults();
}
let state=readState();
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));storageOK=true}catch(e){storageOK=false}
  const banner=document.getElementById('warning');
  banner.hidden=storageOK;
  banner.textContent=storageOK?'':'Storage is unavailable. Your progress will last only while this page stays open.';
}
function shuffle(items){
  const copy=items.slice();
  for(let j=copy.length-1;j>0;j--){
    const k=Math.floor(Math.random()*(j+1));
    [copy[j],copy[k]]=[copy[k],copy[j]];
  }
  return copy;
}
const historyOf=id=>state.attempts[id]||[];
const latest=id=>historyOf(id).at(-1);
const complete=()=>lessons.filter(l=>latest(l.id));
const weak=()=>complete().filter(l=>latest(l.id).score<6).sort((a,b)=>latest(a.id).score-latest(b.id).score);
const missed=id=>state.misses.filter(q=>bank[q].lesson===id);
const active=()=>lookup[state.active];
const currentRun=()=>state.mode==='mixed'?state.mixed:state.mode==='review'?state.review:state.runs[state.active];
function runFor(id,ids,review=false){
  return {id,review,ids,orders:ids.map(()=>shuffle([0,1,2,3])),answers:[],pos:0,finished:false};
}
function startQuiz(id){
  state.active=id;state.page='study';state.mode='quiz';
  if(!state.runs[id]||state.runs[id].finished){
    const ids=lookup[id].questions.map(q=>q.id);
    state.runs[id]=runFor(id,latest(id)?shuffle(ids):ids);
  }
}
function startReview(id){
  const ids=missed(id);
  if(!ids.length)return;
  state.review=runFor(id,ids,true);state.mode='review';state.page='review';
}
function score(run){return run.answers.filter(x=>x===0).length}
function answer(choice){
  const run=currentRun();
  if(!run||run.finished||run.answers.length!==run.pos||![0,1,2,3].includes(choice))return;
  const q=run.ids[run.pos];
  run.answers.push(choice);
  state.misses=state.misses.filter(id=>id!==q);
  if(choice!==0)state.misses.push(q);
  if(run.cumulative&&run.answers.length===run.ids.length){
    state.mixedHistory.push({score:score(run),time:Date.now(),ids:run.ids,answers:run.answers.slice()});
  }
  if(run.answers.length===run.ids.length&&!run.review){
    const attempts=state.attempts[run.id]??=[];
    attempts.push({score:score(run),time:Date.now(),ids:run.ids,answers:run.answers.slice()});
  }
}
function advance(){
  const r=currentRun();
  if(!r||r.finished||r.answers.length<=r.pos)return;
  if(r.pos+1===r.ids.length)r.finished=true;
  else r.pos++;
}
function startCumulative(){
  if(complete().length<2)return;
  if(!state.mixed||state.mixed.finished){
    const pools=shuffle(complete()).map(l=>shuffle(l.questions.map(q=>q.id)));
    const ids=[];
    while(ids.length<7){
      for(const pool of pools){
        ids.push(pool.pop());
        if(ids.length===7)break;
      }
    }
    state.mixed={...runFor(null,ids,true),cumulative:true};
  }
  state.page='review';state.mode='mixed';
}
