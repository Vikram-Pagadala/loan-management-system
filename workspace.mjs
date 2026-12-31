const CHANNELS = Object.freeze(['Online review', 'Review desk A', 'Review desk B']);
const TIMES = Object.freeze(['09:00','09:30','10:00','10:30','11:00','11:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30']);
const STATUSES = Object.freeze(['Scheduled','Completed','Cancelled']);
export function credentialsMatch(email,password,product){
  return typeof email==='string' && email.trim().toLowerCase() === 'admin@'+product.toLowerCase()+'.com' && password==='Admin#9999';
}
export function dayOffset(days=0,now=new Date()){
  const date = new Date(now.getFullYear(),now.getMonth(),now.getDate()+days,12);
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function validDate(date){
  if (typeof date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))return false;
  const parsed=new Date(date+'T12:00:00Z');
  return !Number.isNaN(+parsed)&&parsed.toISOString().slice(0,10)===date;
}
export function seedReviews(topics,now=new Date()){
  return [
    {id:1,topic:topics[0],date:dayOffset(1,now),time:'10:00',channel:CHANNELS[0],status:'Scheduled'},
    {id:2,topic:topics[1],date:dayOffset(3,now),time:'14:00',channel:CHANNELS[1],status:'Scheduled'},
    {id:3,topic:topics[2],date:dayOffset(-1,now),time:'11:00',channel:CHANNELS[2],status:'Completed'}
  ];
}
export function restoreReviews(raw,topics,now=new Date()){
  if(raw==null)return seedReviews(topics,now);
  try{
    const data=JSON.parse(raw);
    if(!Array.isArray(data)||data.length>500)throw Error();
    const ids=new Set();
    return data.map(r=>{
      if(!r||!Number.isSafeInteger(r.id)||r.id<1||ids.has(r.id)||!topics.includes(r.topic)||!validDate(r.date)||!TIMES.includes(r.time)||!CHANNELS.includes(r.channel)||!STATUSES.includes(r.status))throw Error();
      ids.add(r.id);
      return {id:r.id,topic:r.topic,date:r.date,time:r.time,channel:r.channel,status:r.status};
    });
  }catch{return seedReviews(topics,now);}
}
export function scheduleReview(rows,input,topics,today=dayOffset()){
  const {topic,date,time,channel}=input;
  if(!topics.includes(topic)||!CHANNELS.includes(channel)||!validDate(date)||date<today||!TIMES.includes(time))throw Error('Choose a topic, location and available date and time.');
  if(rows.some(r=>r.status==='Scheduled'&&r.date===date&&r.time===time&&r.channel===channel))throw Error('This review slot is already reserved locally. Choose another time or location.');
  if(rows.length>=500)throw Error('Review list is full; reset the sample appointments to continue.');
  return [...rows,{id:Math.max(0,...rows.map(r=>r.id))+1,topic,date,time,channel,status:'Scheduled'}];
}
export function setReviewStatus(rows,id,status){
  if(!['Completed','Cancelled'].includes(status))throw Error('Invalid status.');
  if(!rows.some(r=>r.id===id&&r.status==='Scheduled'))throw Error('Review is no longer scheduled.');
  return rows.map(r=>r.id===id?{...r,status}:r);
}
export function reviewCounts(rows,today=dayOffset()){
  return {upcoming:rows.filter(r=>r.status==='Scheduled'&&r.date>=today).length,
      scheduled:rows.filter(r=>r.status==='Scheduled').length,
      completed:rows.filter(r=>r.status==='Completed').length,
      cancelled:rows.filter(r=>r.status==='Cancelled').length};
}
export function initWorkspace(doc=document, win=window){
  const home=doc.getElementById('access-home'),shell=doc.getElementById('workspace-shell');
  if(!home||!shell)return;
  const product=home.dataset.product, topics=JSON.parse(home.dataset.topics);
  const $=id=>doc.getElementById(id), sessionKey=product+'-public-access-v1', reviewKey=product+'-reviews-v1';
  let loggedIn=false;try{loggedIn=win.sessionStorage.getItem(sessionKey)==='1'}catch{}
  let raw=null;try{raw=win.localStorage.getItem(reviewKey)}catch{}
  let reviews=restoreReviews(raw,topics);
  const notify=(message,error=false)=>{$('review-status').textContent=message;$('review-status').classList.toggle('ws-error',error);};
  function enter(notifyTour){
    loggedIn=true;home.hidden=true;shell.hidden=false;
    if(notifyTour){doc.dispatchEvent(new Event('workspace:enter'));if(!doc.querySelector('dialog[open]'))$('main').focus({preventScroll:true});}
  }
  if(loggedIn){enter(false);doc.dispatchEvent(new Event('workspace:enter'));}
  const clearFillNotice=()=>{ const status=$('access-fill-status');status.hidden=true;status.textContent='';globalThis.PortfolioMotion?.reset(status); };
  const setReveal=(visible)=>{
    $('access-password').type=visible?'text':'password';
    $('access-reveal').textContent=visible?'Hide password':'Show password';
    $('access-reveal').setAttribute('aria-pressed',String(visible));
  };
  setReveal(false);
  $('access-reveal').addEventListener('click',()=>setReveal($('access-password').type==='password'));
  $('access-email').addEventListener('input',clearFillNotice);
  $('access-password').addEventListener('input',clearFillNotice);
  $('access-fill').addEventListener('click',()=>{
    $('access-email').value='admin@'+product.toLowerCase()+'.com';
    $('access-password').value='Admin#9999';
    $('access-error').textContent='';
    const status=$('access-fill-status');status.hidden=false;status.textContent='Sample account details filled.';
    globalThis.PortfolioMotion?.feedback(status,'success');
  });
  $('access-form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!credentialsMatch($('access-email').value,$('access-password').value,product)){
      $('access-error').textContent='Use the public workspace account shown below.';return;
    }
    $('access-error').textContent='';$('access-password').value='';setReveal(false);clearFillNotice();
    try{win.sessionStorage.setItem(sessionKey,'1')}catch{}
    enter(true);
  });
  $('access-signout').addEventListener('click',()=>{
    loggedIn=false;try{win.sessionStorage.removeItem(sessionKey)}catch{}
    shell.hidden=true;home.hidden=false;$('access-password').value='';setReveal(false);clearFillNotice();$('access-email').focus();win.scrollTo(0,0);
  });
  const options=(el,values)=>{el.replaceChildren(...values.map(v=>{const o=doc.createElement('option');o.value=v;o.textContent=v;return o;}));};
  options($('review-topic'),topics);options($('review-channel'),CHANNELS);options($('review-time'),TIMES);
  $('review-date').min=dayOffset();$('review-date').value=dayOffset(1);
  function render(){
    const counts=reviewCounts(reviews);
    $('review-counts').replaceChildren(...[['Upcoming',counts.upcoming],['Scheduled',counts.scheduled],['Completed',counts.completed]].map(([label,value])=>{
      const box=doc.createElement('div'), strong=doc.createElement('strong'),small=doc.createElement('span');
      strong.textContent=String(value);small.textContent=label;box.append(strong,small);return box;
    }));
    const list=$('review-list');list.replaceChildren();
    const sorted=[...reviews].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)||a.id-b.id);
    for(const review of sorted){
      const row=doc.createElement('article');row.className='review-row';
      const copy=doc.createElement('div'), title=doc.createElement('strong'), detail=doc.createElement('p'), status=doc.createElement('span');
      title.textContent=review.topic;detail.textContent=review.date+' · '+review.time+' · '+review.channel;
      status.textContent=review.status;status.className='review-pill '+review.status.toLowerCase();
      copy.append(title,detail,status);row.append(copy);
      if(review.status==='Scheduled'){
        const buttons=doc.createElement('div');buttons.className='review-actions';
        for(const [label,next] of [['Complete','Completed'],['Cancel','Cancelled']]){
          const b=doc.createElement('button');b.type='button';b.textContent=label;
          b.setAttribute('aria-label',label+' '+review.topic+' on '+review.date);
          b.addEventListener('click',()=>{try{save(setReviewStatus(reviews,review.id,next),next+' local review.')}catch(error){notify(error.message,true);}});buttons.append(b);
        }row.append(buttons);
      }
      list.append(row);
    }
    if(!reviews.length){const p=doc.createElement('p');p.textContent='No review appointments yet.';list.append(p);}
  }
  function save(next,message){
    reviews=next;let stored=true;try{win.localStorage.setItem(reviewKey,JSON.stringify(next))}catch{stored=false;}
    render();notify(message+(stored?'':' Browser storage unavailable; changes are temporary.'));
  }
  $('review-form').addEventListener('submit',event=>{
    event.preventDefault();
    try{const input={topic:$('review-topic').value,channel:$('review-channel').value,date:$('review-date').value,time:$('review-time').value};save(scheduleReview(reviews,input,topics),'Review scheduled in this browser. No invitation sent.');}catch(error){notify(error.message,true);}
  });
  $('review-reset').addEventListener('click',()=>{if(win.confirm('Restore the sample review schedule?'))save(seedReviews(topics),'Sample schedule restored.');});
  const openPlanner=()=>{$('review-planner').scrollIntoView({block:'start'});$('review-topic').focus({preventScroll:true});};
  const menu=$('workspace-menu'),nav=$('workspace-nav');
  if(menu&&nav){menu.addEventListener('click',()=>{const expanded=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!expanded));nav.dataset.menuOpen=String(!expanded);});}
  const plannerLink=$('planner-link');
  plannerLink?.addEventListener('click',event=>{
    event.preventDefault();
    if(product==='cardatlas')doc.querySelector('[data-view="dashboard"]').click();
    if(product==='pennyscope'){win.location.hash='overview';}
    win.setTimeout(openPlanner,70);
  });
  if(product==='pennyscope'){
    const visibility=()=>{$('review-planner').hidden=!(win.location.hash===''||win.location.hash==='#overview'||win.location.hash==='#review-planner');};
    win.addEventListener('hashchange',visibility);visibility();
  }
  render();
}
if(typeof document!=='undefined')initWorkspace();
