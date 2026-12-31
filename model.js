(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();else root.LoanPath=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const loanTypes=['Education example','Equipment example','Vehicle example','Home improvement example'];
 const money=minor=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(minor/100);
 const clone=x=>JSON.parse(JSON.stringify(x));
 function date(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
 function timestamp(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString()===s;}
 function moneyToCents(value){const s=String(value).trim();if(!/^\d+(\.\d{1,2})?$/.test(s))throw new Error('Principal needs no more than two decimal places.');const [w,f='']=s.split('.');const result=Number(w)*100+Number(f.padEnd(2,'0'));if(!Number.isSafeInteger(result))throw new Error('Principal out of range.');return result;}
 function dueDate(firstDue,offset){
   if(!date(firstDue)||!Number.isInteger(offset)||offset<0)throw new Error('Invalid date offset.');
   const [year,month,day]=firstDue.split('-').map(Number),target=new Date(0);
   target.setUTCFullYear(year,month-1+offset,1);target.setUTCHours(0,0,0,0);
   const end=new Date(target);end.setUTCMonth(end.getUTCMonth()+1,0);
   target.setUTCDate(Math.min(day,end.getUTCDate()));return target.toISOString().slice(0,10);
 }
 function validateParams(p){
   if(!p||!loanTypes.includes(p.type)||!Number.isInteger(p.principalCents)||p.principalCents<100||p.principalCents>100000000||!Number.isFinite(p.annualRate)||p.annualRate<0||p.annualRate>40||!Number.isInteger(p.termMonths)||p.termMonths<1||p.termMonths>360||!date(p.firstDue)||p.firstDue<'2000-01-01'||p.firstDue>'2100-01-01')throw new Error('Choose example type, principal ₹1–₹10,00,000, rate 0–40%, term 1–360 months and a valid first due date (2000–2100).');
   return p;
 }
 function schedule(params){
   validateParams(params);
   const {principalCents,annualRate,termMonths,firstDue}=params,r=annualRate/1200;
   // log1p/expm1 improves numerical stability at very small positive rates.
   const exact=r===0?principalCents/termMonths:principalCents*r/(-Math.expm1(-termMonths*Math.log1p(r)));
   const regular=Math.max(1,Math.round(exact));let balance=principalCents;
   const rows=[];
   for(let i=1;i<=termMonths&&balance>0;i++){
     const interest=Math.round(balance*r);
     const payment=i===termMonths?balance+interest:Math.min(balance+interest,Math.max(regular,interest+1));
     const principal=payment-interest;balance-=principal;
     rows.push({number:i,due:dueDate(firstDue,i-1),payment,interest,principal,balance});
   }
   return rows;
 }
 function seed(){return{version:1,asOf:'2026-12-26',loans:[
   {id:'LN-001',type:'Education example',principalCents:600000,annualRate:7.5,termMonths:12,firstDue:'2026-10-01',status:'Active',paid:[{number:1,date:'2026-10-01'},{number:2,date:'2026-11-02'}]},
   {id:'LN-002',type:'Equipment example',principalCents:1500000,annualRate:6.25,termMonths:24,firstDue:'2026-12-31',status:'Active',paid:[]},
   {id:'LN-003',type:'Vehicle example',principalCents:1000000,annualRate:0,termMonths:18,firstDue:'2027-01-31',status:'Draft',paid:[]}
 ],history:[],nextId:4};}
 const get=(state,id)=>state.loans.find(l=>l.id===id);
 function validate(state){
   if(!state||state.version!==1||!date(state.asOf)||!Array.isArray(state.loans)||!Array.isArray(state.history))throw new Error('Invalid demo storage.');
   const seen=new Set();
   for(const loan of state.loans){
     validateParams(loan);
     if(!/^LN-\d{3,}$/.test(loan.id)||seen.has(loan.id)||!['Draft','Active'].includes(loan.status)||!Array.isArray(loan.paid))throw new Error('Invalid record.');
     const rows=schedule(loan);
     if(loan.status==='Draft'&&loan.paid.length||loan.paid.length>rows.length||loan.paid.some((p,i)=>!p||p.number!==i+1||!date(p.date)||(i&&p.date<loan.paid[i-1].date)))throw new Error('Invalid repayment data.');
     seen.add(loan.id);
   }
   if(state.history.some(h=>!h||typeof h.loanId!=='string'||!/^LN-\d{3,}$/.test(h.loanId)||!['Draft created','Draft edited','Draft deleted','Simulation started','Repayment recorded','Repayment undone'].includes(h.kind)||!timestamp(h.at)||typeof h.detail!=='string'||h.detail.length>200))throw new Error('Invalid activity history.');
   const highest=state.loans.reduce((n,l)=>Math.max(n,Number(l.id.slice(3))),0);
   const issued=state.history.reduce((n,h)=>Math.max(n,Number(h.loanId.slice(3))),highest);
   if(!Number.isSafeInteger(state.nextId)||state.nextId<=issued)throw new Error('Invalid sequence.');
   return clone(state);
 }
 const restore=raw=>{if(!raw)return seed();try{return validate(JSON.parse(raw));}catch(_){return seed();}};
 function params(input){if(!String(input.annualRate??'').trim()||!String(input.termMonths??'').trim())throw new Error('Rate and term are required.');return validateParams({type:input.type,principalCents:moneyToCents(input.principal),annualRate:Number(input.annualRate),termMonths:Number(input.termMonths),firstDue:input.firstDue});}
 function event(s,id,kind,detail){s.history.push({loanId:id,kind,detail,at:new Date().toISOString()});return s;}
 function createDraft(state,input){const p=params(input),s=clone(state),id='LN-'+String(s.nextId++).padStart(3,'0');s.loans.push({id,...p,status:'Draft',paid:[]});return event(s,id,'Draft created',p.type);}
 function editDraft(state,id,input){const s=clone(state),l=get(s,id);if(!l||l.status!=='Draft')throw new Error('Only drafts can be edited.');Object.assign(l,params(input));return event(s,id,'Draft edited',l.type);}
 function removeDraft(state,id){const l=get(state,id);if(!l||l.status!=='Draft')throw new Error('Only drafts can be deleted.');const s=clone(state);s.loans=s.loans.filter(x=>x.id!==id);return event(s,id,'Draft deleted',l.type);}
 function startSimulation(state,id){const s=clone(state),l=get(s,id);if(!l||l.status!=='Draft')throw new Error('Choose a draft.');l.status='Active';return event(s,id,'Simulation started','Illustrative schedule activated');}
 function recordPayment(state,id,day){
   const s=clone(state),l=get(s,id);if(!l||l.status!=='Active')throw new Error('Activate the draft before adding repayments.');
   if(!date(day)||day>s.asOf||(l.paid.length&&day<l.paid.at(-1).date))throw new Error('Use a valid date not after the reference date or before the previous installment.');
   const item=schedule(l)[l.paid.length];if(!item)throw new Error('All scheduled installments are already recorded.');
   l.paid.push({number:item.number,date:day});return event(s,id,'Repayment recorded','Installment '+item.number+'; '+money(item.payment)+'; date '+day);
 }
 function undoPayment(state,id){
   const s=clone(state),l=get(s,id);if(!l||l.status!=='Active'||!l.paid.length)throw new Error('No recorded installment to undo.');
   const p=l.paid.pop();return event(s,id,'Repayment undone','Removed installment '+p.number);
 }
 function asOf(state,value){if(!date(value))throw new Error('Choose a valid reference date.');return{...clone(state),asOf:value};}
 function paymentRows(loan,day){return schedule(loan).map(row=>{
   const p=loan.paid.find(x=>x.number===row.number&&x.date<=day);
   return {...row,status:loan.status==='Draft'?'Draft':p?'Paid':row.due<day?'Overdue':row.due===day?'Due today':'Upcoming',paidDate:p?.date||''};
 });}
 function summary(loan,day){
   const rows=paymentRows(loan,day),paid=rows.filter(r=>r.status==='Paid'),last=paid.at(-1);
   return {balance:last?last.balance:loan.principalCents,paidAmount:paid.reduce((n,r)=>n+r.payment,0),principalPaid:loan.principalCents-(last?last.balance:loan.principalCents),interestPaid:paid.reduce((n,r)=>n+r.interest,0),overdue:rows.filter(r=>r.status==='Overdue').length,dueToday:rows.filter(r=>r.status==='Due today').length,remaining:rows.length-paid.length,total:rows.length,totalInterest:rows.reduce((n,r)=>n+r.interest,0),projectedTotal:rows.reduce((n,r)=>n+r.payment,0),nextPayment:rows.find(r=>!['Paid','Draft'].includes(r.status))?.payment||0,status:loan.status==='Draft'?'Draft':paid.length===rows.length?'Completed':'Active'};
 }
 function dashboard(s){const active=s.loans.filter(l=>l.status==='Active'),details=active.map(l=>summary(l,s.asOf));return{drafts:s.loans.length-active.length,active:details.filter(d=>d.status==='Active').length,completed:details.filter(d=>d.status==='Completed').length,balance:details.reduce((n,d)=>n+d.balance,0),overdue:details.reduce((n,d)=>n+d.overdue,0),paid:details.reduce((n,d)=>n+d.paidAmount,0)};}
 function chartData(state){
  const totals=dashboard(state), active=state.loans.filter(l=>l.status==='Active').map(l=>({loan:l,summary:summary(l,state.asOf)}));
  return {
    statuses:[['Drafts',totals.drafts],['Active',totals.active],['Completed',totals.completed]],
    principal:active.map(({loan,summary:d})=>({id:loan.id,paid:d.principalPaid,remaining:d.balance,total:loan.principalCents})),
    installments:active.map(({loan,summary:d})=>({id:loan.id,overdue:d.overdue,due:d.dueToday,remaining:d.remaining}))
  };
 }
 function compare(loan,rate,months){const baseline=summary({...loan,paid:[]},loan.firstDue),scenario=summary({...loan,annualRate:Number(rate),termMonths:Number(months),paid:[]},loan.firstDue);return{baseline,scenario,baselineFirst:schedule(loan)[0].payment,scenarioFirst:schedule({...loan,annualRate:Number(rate),termMonths:Number(months)})[0].payment};}
 function reportRows(state,onlyId='',from='',to=''){if((from&&!date(from))||(to&&!date(to))||(from&&to&&from>to))throw new Error('Choose valid report dates: From must not be after To.');return state.loans.filter(l=>!onlyId||onlyId===l.id).flatMap(l=>paymentRows(l,state.asOf).filter(r=>(!from||r.due>=from)&&(!to||r.due<=to)).map(r=>({...r,id:l.id,type:l.type})));}
 function csv(state,onlyId='',from='',to=''){
   const cell=v=>{let s=String(v);if(typeof v==='string'&&(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s)))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
   const rows=reportRows(state,onlyId,from,to).map(r=>[r.id,r.type,state.asOf,r.number,r.due,r.status,(r.payment/100).toFixed(2),(r.principal/100).toFixed(2),(r.interest/100).toFixed(2),(r.balance/100).toFixed(2),r.paidDate,'INR']);
   return [['Loan ID','Example type','Reference date','Installment','Due date','Status','Payment (demo units)','Principal (demo units)','Interest (demo units)','Scheduled balance (demo units)','Simulated payment date','Currency'],...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
 }
 return{money,reportRows,chartData,loanTypes:[...loanTypes],seed,restore,validate,params,createDraft,editDraft,removeDraft,startSimulation,recordPayment,undoPayment,asOf,paymentRows,schedule,summary,dashboard,compare,csv,get,dueDate,moneyToCents};
});
