
(function(){
 'use strict';
 const steps=[["Orient yourself in the dashboard", "Review draft and active examples, outstanding principal and overdue installments. Use the reference date to explore changes to scheduled status.", "overview", "Dashboard"], ["Create and manage an example", "Open the draft form, select a sample purpose, and enter principal, illustrative rate, term and first due date. Create a draft, then edit or delete it in the register.", "draft", "Draft management"], ["Inspect the installment schedule", "Open an example from the register or select an ID in Balance and payoff progress. Review the integer-paise amortization schedule with payment, interest, principal and scheduled balance.", "payoff", "Schedule and payoff"], ["Try a simulated repayment", "Select an active example (or start a draft simulation), choose a suitable sample date and record the next installment. Review the changed balance or undo the latest entry. No actual payment occurs.", "repayments", "Repayment history"], ["Review overdue items and compare scenarios", "Review unpaid installments due on or before the reference date. Then open the rate and term comparison and calculate an alternative schedule without changing your saved record.", "scenario", "Rate and term scenarios"], ["Export and review activity", "Choose All schedules or Selected schedule, set From date / To date, then use Download filtered CSV or Print / Save as PDF; Reset report dates clears the date filter. inspect recorded changes and reset local sample data if desired.", "reports", "Reports and activity"]];
/* Safe, non-modal spotlight. Only workflow navigation is automated. */
function createSpotlight(doc,win,dialog){
 let target=null,badge=null,timer=null,serial=0;
 const clear=()=>{serial++;if(timer!=null)win.clearTimeout?.(timer);target?.classList?.remove('guide-spotlight-target');badge?.remove?.();target=null;badge=null;};
 const position=()=>{if(!target||!badge)return;const r=target.getBoundingClientRect();if(r.bottom<0||r.top>win.innerHeight){badge.hidden=true;return}badge.hidden=false;badge.style.left=Math.max(8,Math.min(win.innerWidth-115,r.left+Math.min(30,r.width/2)))+'px';badge.style.top=(r.top>=42?Math.max(5,r.top-34):Math.min(win.innerHeight-34,r.bottom+6))+'px';badge.textContent=r.top>=42?'↓ Click here':'↑ Click here'};
 const show=(selector)=>{clear();const stamp=serial;timer=win.setTimeout(()=>{if(stamp!==serial||!dialog.open)return;const node=doc.querySelector?.(selector);if(!node||!node.getBoundingClientRect||node.getClientRects().length===0)return;target=node;target.classList.add('guide-spotlight-target');if(doc.createElement){badge=doc.createElement('span');badge.className='guide-spotlight-arrow';badge.setAttribute('aria-hidden','true');doc.body.append(badge)}target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const bounds=target.getBoundingClientRect(),panel=dialog.getBoundingClientRect?.();if(panel&&bounds.bottom>panel.top-12&&bounds.top<panel.bottom&&win.scrollBy){win.scrollBy({top:bounds.bottom-panel.top+30,behavior:'instant'})}position();},100)};
 win.addEventListener?.('scroll',position,true);win.addEventListener?.('resize',position);
 return {show,clear,focus(){target?.focus?.({preventScroll:true})},get target(){return target}};
}

 const targets=[["#as-of", "Click Reference date to choose an illustrative date."], ["#type", "Click Example type, choose a sample purpose and enter illustrative terms."], ["#selected", "Click the Loan record selector and choose a sample loan to view its schedule."], ["#payment-date", "Click Simulated payment date to choose a sample date. A real payment never occurs."], ["#scenario-rate", "Click the comparison rate field to enter a hypothetical rate."], ["#export-selected", "Click the selected schedule export button to download sample CSV only."]];
 const brand="LoanPath";
 const intro="Explore loan management with sample records and illustrative calculations. This is a browser-local educational workspace; never enter real financial information.";
 const key='workspace-guide-seen-v1:'+brand;
 const dialog=document.getElementById('workspace-guide'),trigger=document.getElementById('workspace-guide-open');
 const title=document.getElementById('workspace-guide-title'),description=document.getElementById('workspace-guide-description');
 const progress=document.getElementById('workspace-guide-progress'),back=document.getElementById('workspace-guide-back');
 const next=document.getElementById('workspace-guide-next'),explore=document.getElementById('workspace-guide-explore');
 let index=0,opener=null;
 const spotlight=createSpotlight(document,window,dialog);
 function navigate(){if(index<1){spotlight.clear();return;}const step=steps[index-1];window.location.hash=step[2];spotlight.show(targets[index-1][0]);}
 function remember(){try{window.localStorage.setItem(key,'1');}catch(_){}}
 function seen(){try{return window.localStorage.getItem(key)==='1';}catch(_){return false;}}
 function render(){
   if(index===0){
     title.textContent='Welcome to '+brand;
     description.textContent=intro;
     progress.textContent='Quick tour · '+steps.length+' steps';
     explore.hidden=true;back.hidden=true;next.textContent='Start tour';
   }else{
     const step=steps[index-1];title.textContent=step[0];description.textContent=step[1]+" "+targets[index-1][1];
     progress.textContent='Step '+index+' of '+steps.length;
     explore.hidden=false;explore.textContent='Explore '+step[3];back.hidden=false;next.textContent=index===steps.length?'Finish':'Next';
   }
 }
 function open(){if(dialog.open||typeof dialog.showModal!=='function')return;opener=document.activeElement;index=0;render();(dialog.show?dialog.show():dialog.showModal());next.focus();}
 function close(){spotlight.clear();if(dialog.open)dialog.close();}
 trigger.addEventListener('click',open);
 document.getElementById('workspace-guide-close').addEventListener('click',close);
 document.getElementById('workspace-guide-skip').addEventListener('click',close);
 back.addEventListener('click',()=>{index=Math.max(0,index-1);render();if(dialog.show)navigate();next.focus();});
 next.addEventListener('click',()=>{if(index===steps.length){close();return;}index++;render();if(dialog.show)navigate();next.focus();});
 explore.addEventListener('click',()=>{
   if(index<1)return;const target=spotlight.target;const id=steps[index-1][2];if(target)opener=target;close();
   if(target&&dialog.show){target.focus({preventScroll:true});return;}
   window.location.hash=id;
   window.setTimeout(()=>{const target=document.getElementById(id)||document.getElementById('main');
     if(!target)return;if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
     target.focus({preventScroll:false});
   },60);
 });
 dialog.addEventListener('close',()=>{spotlight.clear();remember();const focus=opener&&opener!==document.body&&opener.isConnected?opener:trigger;focus?.focus();});
 document.getElementById('access-signout')?.addEventListener('click',close);
 document.addEventListener?.('keydown',event=>{if(dialog.open&&event.key==='Escape'){event.preventDefault();close();}});
 if(!seen()){if(document.getElementById('workspace-shell')?.hidden&&typeof document.addEventListener==='function')document.addEventListener('workspace:enter',open,{once:true});else open();}
})();
