
(function(){
 'use strict';
 const steps=[["Orient yourself in the dashboard", "Review draft and active examples, outstanding principal and overdue installments. Use the reference date to explore changes to scheduled status.", "overview", "Dashboard"], ["Create and manage an example", "Open the draft form, select a sample purpose, and enter principal, illustrative rate, term and first due date. Create a draft, then edit or delete it in the register.", "draft", "Draft management"], ["Inspect the installment schedule", "Open an example from the register or select an ID in Balance and payoff progress. Review the integer-cent amortization schedule with payment, interest, principal and scheduled balance.", "schedule", "Schedule and payoff"], ["Try a simulated repayment", "Select an active example (or start a draft simulation), choose a suitable sample date and record the next installment. Review the changed balance or undo the latest entry. No actual payment occurs.", "repayments", "Repayment history"], ["Review overdue items and compare scenarios", "Review unpaid installments due on or before the reference date. Then open the rate and term comparison and calculate an alternative schedule without changing your saved record.", "due", "Due and overdue"], ["Export and review activity", "Download a selected or full sample schedule CSV; inspect recorded changes and reset local sample data if desired.", "reports", "Reports and activity"]];
 const brand="LoanPath";
 const intro="Explore loan management with sample records and illustrative calculations. This is a browser-local educational workspace; never enter real financial information.";
 const key='workspace-guide-seen-v1:'+brand;
 const dialog=document.getElementById('workspace-guide'),trigger=document.getElementById('workspace-guide-open');
 const title=document.getElementById('workspace-guide-title'),description=document.getElementById('workspace-guide-description');
 const progress=document.getElementById('workspace-guide-progress'),back=document.getElementById('workspace-guide-back');
 const next=document.getElementById('workspace-guide-next'),explore=document.getElementById('workspace-guide-explore');
 let index=0,opener=null;
 function remember(){try{window.localStorage.setItem(key,'1');}catch(_){}}
 function seen(){try{return window.localStorage.getItem(key)==='1';}catch(_){return false;}}
 function render(){
   if(index===0){
     title.textContent='Welcome to '+brand;
     description.textContent=intro;
     progress.textContent='Quick tour · '+steps.length+' steps';
     explore.hidden=true;back.hidden=true;next.textContent='Start tour';
   }else{
     const step=steps[index-1];title.textContent=step[0];description.textContent=step[1];
     progress.textContent='Step '+index+' of '+steps.length;
     explore.hidden=false;explore.textContent='Explore '+step[3];back.hidden=false;next.textContent=index===steps.length?'Finish':'Next';
   }
 }
 function open(){if(dialog.open||typeof dialog.showModal!=='function')return;opener=document.activeElement;index=0;render();dialog.showModal();next.focus();}
 function close(){if(dialog.open)dialog.close();}
 trigger.addEventListener('click',open);
 document.getElementById('workspace-guide-close').addEventListener('click',close);
 document.getElementById('workspace-guide-skip').addEventListener('click',close);
 back.addEventListener('click',()=>{index=Math.max(0,index-1);render();next.focus();});
 next.addEventListener('click',()=>{if(index===steps.length){close();return;}index++;render();next.focus();});
 explore.addEventListener('click',()=>{
   if(index<1)return;const id=steps[index-1][2];close();
   window.location.hash=id;
   window.setTimeout(()=>{const target=document.getElementById(id)||document.getElementById('main');
     if(!target)return;if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
     target.focus({preventScroll:false});
   },60);
 });
 dialog.addEventListener('close',()=>{remember();const focus=opener&&opener!==document.body&&opener.isConnected?opener:trigger;focus?.focus();});
 if(!seen()){if(document.getElementById('workspace-shell')?.hidden&&typeof document.addEventListener==='function')document.addEventListener('workspace:enter',open,{once:true});else open();}
})();
