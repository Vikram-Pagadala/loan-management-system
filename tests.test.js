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
