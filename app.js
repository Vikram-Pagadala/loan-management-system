'use strict';
const $=id=>document.getElementById(id),lp=window.LoanPath,key='loanpath-demo-v1';
let raw=null;try{raw=localStorage.getItem(key);}catch(_){}
let state=lp.restore(raw),selected='',editing='';
const value=lp.money;
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;}
function opts(select,choices){select.replaceChildren(...choices.map(([v,l])=>{const o=node('option',l);o.value=v;return o;}));}
function msg(text,error=false){$('status').textContent=text;$('status').className='notice'+(error?' error':'');}
function update(next,text){state=next;let stored=true;try{localStorage.setItem(key,JSON.stringify(state));}catch(_){stored=false;}render();msg(text+(stored?'':' Changes are held in this page only.'));globalThis.PortfolioMotion?.feedback($('status'),stored?'success':'info');}
function empty(body,columns,text){const row=node('tr'),cell=node('td',text);cell.colSpan=columns;row.append(cell);body.append(row);}
function metric(title,number,detail){const c=node('article',null,'metric');c.append(node('span',title),node('strong',number),node('small',detail));return c;}
function badge(st){const td=node('td');td.append(node('span',st,'status '+st.toLowerCase().replace(' ','-')));return td;}

function insight(title,detail){
 const panel=node('section',null,'insight-card');
 panel.append(node('h3',title),node('p',detail,'insight-note'));
 return panel;
}
function chartRow(panel,label,val,total,display,fillClass=''){
 const row=node('div',null,'insight-row'),head=node('div',null,'insight-label');
 head.append(node('span',label),node('strong',display));
 const track=node('div',null,'insight-track'),fill=node('span',null,'insight-fill '+fillClass);
 track.setAttribute('aria-hidden','true');fill.style.width=(total?Math.min(100,100*val/total):0)+'%';track.append(fill);row.append(head,track);panel.append(row);
}

function charts(){
 const data=lp.chartData(state),target=$('overview-charts');target.replaceChildren();
 const statuses=insight('Loan status mix','Share of all stored sample example records.');
 const count=data.statuses.reduce((n,r)=>n+r[1],0);
 data.statuses.forEach(([label,v])=>chartRow(statuses,label,v,count,String(v)));
 const principal=insight('Principal progress by loan','Recorded principal paid as of the selected date.');
 if(!data.principal.length)principal.append(node('p','No active simulations.','insight-note'));
 data.principal.forEach(r=>chartRow(principal,r.id,r.paid,r.total,value(r.paid)+' / '+value(r.total)));
 const installments=insight('Unpaid installment risk','Overdue and due-today share of remaining installments by example.');
 if(!data.installments.length)installments.append(node('p','No active simulations.','insight-note'));
 data.installments.forEach(r=>chartRow(installments,r.id,r.overdue+r.due,r.remaining,(r.overdue+r.due)+' / '+r.remaining,'risk'));
 target.append(statuses,principal,installments);
}
function dashboard(){const s=lp.dashboard(state);$('metrics').replaceChildren(metric('Active examples',s.active,s.completed+' completed'),metric('Drafts',s.drafts,'Not simulated'),metric('Outstanding',value(s.balance),'Illustrative INR'),metric('Overdue installments',s.overdue,'Across active examples'));charts();}
function register(){
 const body=$('loans');body.replaceChildren();const filter=$('filter').value;
 const list=state.loans.filter(l=>!filter||lp.summary(l,state.asOf).status===filter);
 if(!list.length){empty(body,5,'No matching loan examples.');return;}
 list.forEach(l=>{
  const s=lp.summary(l,state.asOf),row=node('tr'),title=node('td'),action=node('td'),open=node('button','Open','outline');
  title.append(node('strong',l.id),node('br'),node('span',l.type));open.type='button';open.addEventListener('click',()=>{selected=l.id;selectedDetails();renderReport();$('selected').focus();});action.append(open);
  if(l.status==='Draft'){
   const edit=node('button','Edit','outline'),remove=node('button','Delete','outline');edit.type=remove.type='button';
   edit.addEventListener('click',()=>{editing=l.id;fillDraft(l);$('draft-title').textContent='Edit '+l.id;$('save-draft').textContent='Save draft';$('type').focus();});
   remove.addEventListener('click',()=>{if(window.confirm('Delete sample draft '+l.id+'?')){if(editing===l.id)clearDraft();update(lp.removeDraft(state,l.id),'Draft deleted.');}});
   action.append(document.createTextNode(' '),edit,document.createTextNode(' '),remove);
  }
  row.append(title,node('td',value(l.principalCents)),node('td',l.annualRate+'% / '+l.termMonths+' mo'),badge(s.status),action);body.append(row);
 });
}
function fillDraft(l){$('type').value=l.type;$('principal').value=(l.principalCents/100).toFixed(2);$('rate').value=l.annualRate;$('term').value=l.termMonths;$('first-due').value=l.firstDue;}
function clearDraft(){editing='';fillDraft({type:lp.loanTypes[0],principalCents:600000,annualRate:7.5,termMonths:12,firstDue:state.asOf<'2000-01-01'||state.asOf>'2100-01-01'?'2027-01-01':state.asOf});$('draft-title').textContent='Create an example draft';$('save-draft').textContent='Create draft';}
function selectedDetails(){
 const l=lp.get(state,selected),s=l?lp.summary(l,state.asOf):null;
 const schedule=$('schedule-rows'),history=$('payment-history');schedule.replaceChildren();history.replaceChildren();$('comparison').replaceChildren();$('loan-summary').replaceChildren();$('progress-area').replaceChildren();
 $('payment-date').value=state.asOf;$('payment-date').max=state.asOf;
 $('activate').disabled=!l||l.status!=='Draft';$('undo-pay').disabled=!l||!l.paid.length;
 $('payment-form').querySelector('button').disabled=!l||l.status!=='Active'||l.paid.length>=lp.schedule(l).length||l.paid.some(p=>p.date>state.asOf);
 $('scenario-form').querySelector('button').disabled=!l;$('export-selected').disabled=!l;
 if(!l){$('next-payment').textContent='Choose an example.';empty(schedule,6,'No record selected.');empty(history,3,'No repayments.');return;}
 $('loan-summary').append(metric('Illustrative balance',value(s.balance),'INR as of selected date'),metric('Paid to date',value(s.paidAmount),'Includes scheduled interest'),metric('Remaining installments',s.remaining,'Of '+s.total),metric('Projected interest',value(s.totalInterest),'Entire hypothetical schedule'));
 const block=node('div',null,'progress-area'),bar=node('progress');bar.max=l.principalCents;bar.value=s.principalPaid;bar.setAttribute('aria-label','Principal repayment progress');block.append(node('span','Principal progress: '+Math.round(100*s.principalPaid/l.principalCents)+'% · '+s.status),bar);$('progress-area').append(block);
 lp.paymentRows(l,state.asOf).forEach(r=>{const row=node('tr');row.append(node('td',r.number+' · '+r.due),node('td',value(r.payment)),node('td',value(r.interest)),node('td',value(r.principal)),node('td',value(r.balance)),badge(r.status));schedule.append(row);});
 if(!l.paid.length)empty(history,3,'No installments recorded.');else l.paid.forEach(p=>{const row=node('tr');row.append(node('td','#'+p.number),node('td',p.date+(p.date>state.asOf?' (future reference date)':'')),node('td',value(lp.schedule(l)[p.number-1].payment)));history.append(row);});
 const future=l.paid.some(p=>p.date>state.asOf);
 $('next-payment').textContent=l.status==='Draft'?'Start the example simulation first.':future?'Advance the reference date to the latest recorded repayment before adding another.':s.remaining?'Next scheduled installment: '+value(s.nextPayment)+'.':'All installments have been recorded.';
 $('scenario-rate').value=l.annualRate;$('scenario-term').value=l.termMonths;
}
function dueList(){
 const body=$('due-rows');body.replaceChildren();
 const list=state.loans.filter(l=>l.status==='Active').flatMap(l=>lp.paymentRows(l,state.asOf).filter(r=>['Overdue','Due today'].includes(r.status)).map(r=>({...r,id:l.id}))).sort((a,b)=>a.due.localeCompare(b.due));
 if(!list.length){empty(body,4,'No unpaid installments due on this date.');return;}
 list.forEach(r=>{const row=node('tr');row.append(node('td',r.id+' / #'+r.number),node('td',r.due),node('td',value(r.payment)),badge(r.status));body.append(row);});
}
function activity(){const target=$('history');target.replaceChildren();if(!state.history.length){empty(target,4,'No new activity yet.');return;}[...state.history].reverse().forEach(h=>{const row=node('tr');row.append(node('td',h.at),node('td',h.loanId),node('td',h.kind),node('td',h.detail.replace(/(\d+\.\d{2}) demo units/g,(_,amount)=>value(Math.round(Number(amount)*100)))));target.append(row);});}
function render(){ $('as-of').value=state.asOf;dashboard();register();const el=$('selected');opts(el,state.loans.map(l=>[l.id,l.id+' — '+l.type]));if(!lp.get(state,selected))selected=state.loans[0]?.id||'';el.value=selected;el.disabled=!selected;selectedDetails();dueList();activity();renderReport();}
opts($('type'),lp.loanTypes.map(t=>[t,t]));clearDraft();
$('draft-form').addEventListener('submit',e=>{e.preventDefault();const input={type:$('type').value,principal:$('principal').value,annualRate:$('rate').value,termMonths:$('term').value,firstDue:$('first-due').value};try{const mode=editing,next=mode?lp.editDraft(state,mode,input):lp.createDraft(state,input);selected=mode||next.loans.at(-1).id;clearDraft();update(next,mode?'Draft updated.':'Example draft created.');}catch(err){msg(err.message,true);}});
$('cancel-edit').addEventListener('click',clearDraft);
$('filter').addEventListener('change',register);
$('as-of').addEventListener('change',e=>{try{update(lp.asOf(state,e.target.value),'Reference date updated.');}catch(err){render();msg(err.message,true);}});
$('selected').addEventListener('change',e=>{selected=e.target.value;selectedDetails();renderReport();});
$('activate').addEventListener('click',()=>{try{if(editing===selected)clearDraft();update(lp.startSimulation(state,selected),'Draft simulation started.');}catch(err){msg(err.message,true);}});
$('payment-form').addEventListener('submit',e=>{e.preventDefault();try{update(lp.recordPayment(state,selected,$('payment-date').value),'Synthetic installment recorded.');}catch(err){msg(err.message,true);}});
$('undo-pay').addEventListener('click',()=>{if(window.confirm('Undo latest simulated installment?')){try{update(lp.undoPayment(state,selected),'Latest simulated installment removed.');}catch(err){msg(err.message,true);}}});
$('scenario-form').addEventListener('submit',e=>{e.preventDefault();try{const l=lp.get(state,selected);if(!l)throw new Error('Select an example first.');const comparison=lp.compare(l,$('scenario-rate').value,$('scenario-term').value),t=node('table'),head=node('thead'),hr=node('tr'),body=node('tbody');['Measure','Baseline','Alternative'].forEach(x=>{const th=node('th',x);th.scope='col';hr.append(th);});head.append(hr);t.append(head,body);[['First installment',comparison.baselineFirst,comparison.scenarioFirst],['Total interest',comparison.baseline.totalInterest,comparison.scenario.totalInterest],['Projected total',comparison.baseline.projectedTotal,comparison.scenario.projectedTotal]].forEach(([label,a,b])=>{const row=node('tr');row.append(node('td',label),node('td',value(a)),node('td',value(b)));body.append(row);});$('comparison').replaceChildren(t);msg('Hypothetical comparison calculated. No saved data was changed.');}catch(err){msg(err.message,true);}});
const reportScope=()=> $('report-scope').value==='selected'?selected:'';
const reportBounds=()=>[$('report-from').value||'',$('report-to').value||''];
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderReport(){const [from,to]=reportBounds(),id=reportScope(),status=$('report-status'),preview=$('report-preview');let rows;try{rows=lp.reportRows(state,id,from,to);status.textContent=rows.length+' matching installments';$('export-all').disabled=false;$('report-print-button').disabled=false;}catch(e){status.textContent=e.message;preview.innerHTML='';$('export-all').disabled=true;$('report-print-button').disabled=true;return;}const totals=k=>rows.reduce((s,r)=>s+r[k],0),range=(from||'Any start')+' to '+(to||'Any end');const head=['Loan','Installment','Due date','Status','Payment (INR)','Principal (INR)','Interest (INR)','Scheduled balance (INR)'];preview.innerHTML='<h2>LoanPath · Schedule report</h2><p>Range: '+safe(range)+' · Scope: '+safe(id||'All schedules')+' · Reference date: '+safe(state.asOf)+' · INR (₹)</p><div class="report-summary"><span>Installments: '+rows.length+'</span><span>Scheduled payments: '+value(totals('payment'))+'</span><span>Principal: '+value(totals('principal'))+'</span><span>Interest: '+value(totals('interest'))+'</span></div><div class="report-table" tabindex="0" role="region" aria-label="Report data table"><table><thead><tr>'+head.map(x=>'<th scope="col">'+safe(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+[r.id,r.number,r.due,r.status,value(r.payment),value(r.principal),value(r.interest),value(r.balance)].map(x=>'<td>'+safe(x)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="8">No matching installments.</td></tr>')+'</tbody></table></div>';}
function printReport(){const preview=document.getElementById("report-preview"),slot=document.getElementById("report-print");if(!preview||!slot||!window.print)return;slot.innerHTML=preview.innerHTML;document.body.classList.add("report-printing");const finish=()=>{document.body.classList.remove("report-printing");slot.innerHTML="";};window.addEventListener("afterprint",finish,{once:true});try{window.print();}catch(error){finish();throw error;}}
function exportCsv(id){const blob=new Blob([lp.csv(state,id,...reportBounds())],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=node('a');link.href=url;link.download='loanpath-'+(id||'all')+'-'+state.asOf+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);msg('Synthetic schedule exported.');}
$('export-all').addEventListener('click',()=>exportCsv(reportScope()));for(const id of ['report-scope','report-from','report-to'])$(id).addEventListener('change',renderReport);$('report-reset').addEventListener('click',()=>{$('report-from').value='';$('report-to').value='';renderReport()});$('report-print-button').addEventListener('click',printReport);
$('reset').addEventListener('click',()=>{if(window.confirm('Reset all local sample loan records and activity history?')){selected='';$('report-from').value='';$('report-to').value='';$('report-scope').value='all';const next=lp.seed();$('filter').value='';clearDraft();update(next,'Demo restored.');}});
document.addEventListener('workspace:enter',renderReport);window.addEventListener('hashchange',()=>{if(location.hash==='#reports')renderReport()});render();
