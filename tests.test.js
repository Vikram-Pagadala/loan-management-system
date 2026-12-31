const test=require('node:test'),assert=require('node:assert/strict'),lp=require('./model.js');
const input={type:'Education example',principal:'1234.56',annualRate:0,termMonths:3,firstDue:'2027-01-31'};
test('zero rate closes integer-cent principal exactly with month-end dates',()=>{
  const p=lp.params(input),rows=lp.schedule(p);
  assert.deepEqual(rows.map(r=>r.payment),[41152,41152,41152]);
  assert.deepEqual(rows.map(r=>r.due),['2027-01-31','2027-02-28','2027-03-31']);
  assert.equal(rows.at(-1).balance,0);
  assert.equal(rows.reduce((n,r)=>n+r.interest,0),0);
});
test('fixed positive interest schedule reconciles and handles rounding',()=>{
  const p=lp.params({...input,principal:'1000.00',annualRate:12,termMonths:12}),rows=lp.schedule(p);
  assert.equal(rows[0].interest,1000);assert.equal(rows[0].payment,8885);
  assert.equal(rows.at(-1).balance,0);assert.equal(rows.reduce((n,r)=>n+r.principal,0),p.principalCents);
  rows.forEach(r=>assert.equal(r.payment,r.principal+r.interest));
  assert.equal(lp.dueDate('2028-01-31',1),'2028-02-29');
  assert.equal(lp.schedule({...p,principalCents:100,termMonths:360,annualRate:0}).at(-1).balance,0);
});
test('invalid terms, principal and dates rejected; draft CRUD and ID uniqueness',()=>{
  for(const p of [{principal:'12.345'},{principal:'0'},{annualRate:-1},{annualRate:''},{termMonths:3.5},{firstDue:'2027-02-29'}])assert.throws(()=>lp.params({...input,...p}));
  const start=lp.seed(),draft=lp.createDraft(start,input),id=draft.loans.at(-1).id;
  assert.equal(start.loans.length,3);assert.equal(lp.editDraft(draft,id,{...input,annualRate:9}).loans.at(-1).annualRate,9);
  assert.throws(()=>lp.editDraft(draft,'LN-001',input),/draft/);
  const deleted=lp.removeDraft(draft,id),next=lp.createDraft(deleted,input);
  assert.notEqual(next.loans.at(-1).id,id);assert.deepEqual(lp.restore(JSON.stringify(next)),next);
});
test('repayments reconcile as-of balance and cannot exceed the schedule',()=>{
 const s=lp.startSimulation(lp.createDraft(lp.seed(),{...input,termMonths:1}),'LN-004');
 const after=lp.recordPayment(s,'LN-004','2026-12-26');assert.equal(lp.summary(lp.get(after,'LN-004'),after.asOf).balance,0);
 assert.equal(lp.summary(lp.get(after,'LN-004'),'2026-12-25').balance,123456);
 assert.throws(()=>lp.recordPayment(after,'LN-004','2026-12-26'),/already/);
 const undone=lp.undoPayment(after,'LN-004');assert.equal(lp.summary(lp.get(undone,'LN-004'),undone.asOf).balance,123456);
 assert.throws(()=>lp.recordPayment(s,'LN-004','2026-12-27'),/reference date/);
});
test('reference date classifies due vs overdue and recorded payments',()=>{
 const l=lp.get(lp.seed(),'LN-001');
 assert.equal(lp.paymentRows(l,'2026-12-01')[2].status,'Due today');
 assert.equal(lp.paymentRows(l,'2026-12-02')[2].status,'Overdue');
 assert.equal(lp.paymentRows(l,'2026-11-01')[1].status,'Due today');
 assert.equal(lp.paymentRows(l,'2026-11-02')[1].status,'Paid');
});
test('comparison does not mutate and CSV matches selected schedule',()=>{
 const s=lp.seed(),l=lp.get(s,'LN-001'),snapshot=JSON.stringify(s),comparison=lp.compare(l,0,12);
 assert.equal(comparison.scenario.totalInterest,0);assert.ok(comparison.baseline.totalInterest>0);
 assert.equal(JSON.stringify(s),snapshot);const csv=lp.csv(s,'LN-002');
 assert.match(csv,/"LN-002"/);assert.doesNotMatch(csv,/"LN-001"/);
});
test('storage restores valid records, rejects corrupt payment history',()=>{
 const s=lp.seed();assert.deepEqual(lp.restore(JSON.stringify(s)),s);
 s.loans[0].paid[0].number=100;assert.deepEqual(lp.restore(JSON.stringify(s)),lp.seed());
 assert.deepEqual(lp.restore('invalid'),lp.seed());
});
test('overview chart values reconcile to selected-date portfolio and installment counters',()=>{
 const s=lp.seed(),data=lp.chartData(s);assert.equal(data.statuses.reduce((n,r)=>n+r[1],0),s.loans.length);
 assert.equal(data.principal.reduce((n,r)=>n+r.remaining,0),lp.dashboard(s).balance);
 data.principal.forEach(r=>assert.equal(r.paid+r.remaining,r.total));
 assert.equal(data.installments.reduce((n,r)=>n+r.overdue,0),lp.dashboard(s).overdue);
 const updated=lp.recordPayment(s,'LN-001','2026-12-26');assert.ok(lp.chartData(updated).principal[0].remaining<data.principal[0].remaining);
});

test('public workspace entry and sample slot rules',async()=>{
 const M=await import('./workspace.mjs');
 assert.equal(M.credentialsMatch(' Admin@loanpath.com ','Admin#9999','loanpath'),true);
 assert.equal(M.credentialsMatch('admin@loanpath.com','Admin#3696','loanpath'),false);
 assert.equal(M.credentialsMatch('admin@loanpath.com','wrong','loanpath'),false);
 assert.equal(M.credentialsMatch('person@example.com','Admin#9999','loanpath'),false);
 const topics=['First review','Second review','Third review'],now=new Date(2027,2,1,10),today=M.dayOffset(0,now);
 const rows=M.seedReviews(topics,now);
 assert.equal(today,'2027-03-01');assert.equal(rows.length,3);
 assert.deepEqual(M.reviewCounts(rows,today),{upcoming:2,scheduled:2,completed:1,cancelled:0});
 assert.equal(M.validDate('2027-02-29'),false);
 const added=M.scheduleReview(rows,{topic:topics[0],date:'2027-03-05',time:'09:00',channel:'Online review'},topics,today);
 assert.equal(added.length,4);assert.equal(rows.length,3);
 assert.throws(()=>M.scheduleReview(added,{topic:topics[1],date:'2027-03-05',time:'09:00',channel:'Online review'},topics,today),/reserved/);
 assert.throws(()=>M.scheduleReview(rows,{topic:topics[1],date:'2027-02-28',time:'09:00',channel:'Online review'},topics,today),/Choose/);
 const cancelled=M.setReviewStatus(added,added[3].id,'Cancelled');
 assert.equal(cancelled[3].status,'Cancelled');
 assert.throws(()=>M.setReviewStatus(cancelled,added[3].id,'Completed'),/no longer/);
 assert.deepEqual(M.restoreReviews(JSON.stringify(cancelled),topics,now),cancelled);
 assert.deepEqual(M.restoreReviews('[{"id":1,"topic":"<script>"}]',topics,now),rows);
});
test('workspace form, sign-out, planner transitions, persistence and reset via DOM controls',async()=>{
 const {initWorkspace}=await import('./workspace.mjs');
 class El{
   constructor(id=''){this.id=id;this.hidden=false;this.value='';this.children=[];this.dataset={};this.events={};this.textContent='';this.classList={toggle(){}};}
   setAttribute(){} addEventListener(type,fn){this.events[type]=fn} focus(){} scrollIntoView(){} append(...children){this.children.push(...children)}
   replaceChildren(...children){this.children=children;if(children[0]?.value)this.value=children[0].value}
   fire(type){this.events[type]?.({preventDefault(){}})}
 }
 const ids=['access-home','workspace-shell','access-form','access-fill','access-reveal','access-fill-status','access-email','access-password','access-error','access-signout','main','review-topic','review-channel','review-time','review-date','review-status','review-counts','review-list','review-form','review-reset','review-planner','planner-link'];
 const els=new Map(ids.map(id=>[id,new El(id)])),el=id=>els.get(id);
 el('access-home').dataset={product:'loanpath',topics:'["A","B","C"]'};el('workspace-shell').hidden=true;
 let eventCount=0;
 const doc={getElementById:el,createElement:()=>new El(),querySelector:()=>null,dispatchEvent(){eventCount++;}};
 const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
 const win={localStorage:memory(),sessionStorage:memory(),location:{hash:''},addEventListener(){},confirm:()=>true,scrollTo(){},setTimeout(){}};
 initWorkspace(doc,win);
 assert.equal(el('workspace-shell').hidden,true);assert.equal(el('access-home').hidden,false);
 assert.equal(el('access-password').type,'password');el('access-reveal').fire('click');assert.equal(el('access-password').type,'text');assert.equal(el('access-reveal').textContent,'Hide password');el('access-reveal').fire('click');assert.equal(el('access-password').type,'password');
 el('access-error').textContent='Previous validation message';
 el('access-fill').fire('click');
 assert.equal(el('access-email').value,'admin@loanpath.com');assert.equal(el('access-password').value,'Admin#9999');
 assert.equal(el('access-error').textContent,'');assert.equal(el('access-fill-status').hidden,false);assert.equal(el('access-fill-status').textContent,'Sample account details filled.');assert.equal(el('workspace-shell').hidden,true);
 el('access-email').fire('input');assert.equal(el('access-fill-status').hidden,true);
 assert.equal(win.sessionStorage.getItem('loanpath-public-access-v1'),null);assert.equal(eventCount,0);
 el('access-email').value='admin@loanpath.com';el('access-password').value='Invalid';el('access-form').fire('submit');
 assert.equal(el('workspace-shell').hidden,true);assert.match(el('access-error').textContent,/public workspace account/);
 el('access-password').value='Admin#9999';el('access-form').fire('submit');
 assert.equal(el('workspace-shell').hidden,false);assert.equal(el('access-home').hidden,true);assert.equal(el('access-password').value,'');assert.equal(eventCount,1);
 assert.equal(win.sessionStorage.getItem('loanpath-public-access-v1'),'1');
 assert.ok(el('review-list').children.length>=3);
 el('review-form').fire('submit');
 assert.equal(el('review-list').children.length,4);
 assert.match(el('review-status').textContent,/No invitation sent/);
 assert.equal(JSON.parse(win.localStorage.getItem('loanpath-reviews-v1')).length,4);
 el('review-form').fire('submit');
 assert.equal(el('review-list').children.length,4);assert.match(el('review-status').textContent,/already reserved/);
 const scheduled=el('review-list').children.find(row=>row.children[1]);
 scheduled.children[1].children[0].fire('click');
 assert.match(el('review-status').textContent,/Completed local review/);
 el('review-reset').fire('click');assert.equal(el('review-list').children.length,3);
 el('access-signout').fire('click');
 assert.equal(el('workspace-shell').hidden,true);assert.equal(el('access-home').hidden,false);assert.equal(win.sessionStorage.getItem('loanpath-public-access-v1'),null);
 const stored=win.localStorage.getItem('loanpath-reviews-v1');assert.ok(stored);assert.doesNotMatch(stored,/Admin#9999|admin@/i);
});

test("INR formatting is Indian grouped and exact to paise",()=>{assert.equal(lp.money(12345678),"₹1,23,456.78");assert.equal(lp.money(1),"₹0.01");assert.match(lp.csv(lp.seed()),/Currency/);assert.match(lp.csv(lp.seed()),/INR/);});

test("inclusive schedule dates preserve CSV amounts and scope",()=>{const s=lp.seed(),rows=lp.reportRows(s,'LN-001'),first=rows[0].due,exact=lp.reportRows(s,'LN-001',first,first);assert.ok(exact.length>0);assert.ok(exact.every(r=>r.due===first&&r.id==='LN-001'));const csv=lp.csv(s,'LN-001',first,first);assert.equal(csv.trim().split(/\r?\n/).length,exact.length+1);assert.ok(csv.includes((exact[0].payment/100).toFixed(2)));assert.equal(lp.reportRows(s,'','1999-01-01','1999-01-01').length,0);assert.throws(()=>lp.reportRows(s,'','2026-12-31','2026-01-01'));assert.throws(()=>lp.reportRows(s,'','2026-02-30',''));});

test("native print is scoped to report markup",()=>{const fs=require('node:fs');const css=fs.readFileSync('apple-ui.css','utf8'),html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8');assert.match(css,/body\.report-printing>\*:not\(\.report-print-root\)/);assert.match(css,/@media print/);assert.match(html,/id="report-print"/);assert.match(app,/window\.print\(\)/);assert.match(app,/preview\.innerHTML/);assert.match(app,/afterprint/);assert.match(fs.readFileSync("apple-ui.js","utf8"),/closest\(\x27\.report-preview\x27\)/);});
