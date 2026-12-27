const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(__dirname, 'guide.js'), 'utf8');
function boot(storage = new Map(), blocked=false, spotlightMode=false) {
  const elements = new Map();
  const document = {getElementById: id => elements.get(id), activeElement:null};
  function el(id) {
    const handlers = {};
    return { id, open:false, hidden:false, textContent:'', isConnected:true,
      addEventListener:(type,fn)=>{handlers[type]=fn;}, hasAttribute:()=>false,setAttribute(){},
      focus(){document.activeElement=this;},click(){handlers.click?.();},
      ...(spotlightMode?{show(){this.open=true;}}:{}),showModal(){if(spotlightMode)throw Error('modal blocks spotlight');this.open=true;},getBoundingClientRect(){return {top:650,bottom:750};},close(){this.open=false;handlers.close?.();}};
  }
  for(const match of html.matchAll(/\bid="([^"]+)"/g))elements.set(match[1],el(match[1]));
  document.body=el('body');document.activeElement=document.body;
  let lastSelector='',targetClicks=0;const classes=new Set();
  if(spotlightMode){const target={classList:{add:n=>classes.add(n),remove:n=>classes.delete(n)},getBoundingClientRect:()=>({top:80,bottom:124,left:20,width:160}),getClientRects:()=>[{}],scrollIntoView(){},focus(){},click(){targetClicks++}};document.querySelector=s=>{lastSelector=s;return target;};document.body.append=()=>{};document.createElement=()=>({style:{},setAttribute(){},remove(){}});}
  const window={innerWidth:390,innerHeight:800,location:{hash:''},setTimeout:fn=>fn(),localStorage:{getItem(k){if(blocked)throw Error('blocked');return storage.get(k);},setItem(k,v){if(blocked)throw Error('blocked');storage.set(k,v);}}};
  vm.runInNewContext(source,{window,document});
  return {window, document, elements, storage,get lastSelector(){return lastSelector},get targetClicks(){return targetClicks},classes};
}
test('walkthrough opens on first visit, supports steps, dismiss, and reopen',()=>{
  const b=boot(),get=id=>b.elements.get('workspace-guide'+(id?'-'+id:''));
  assert.equal(get('').open,true);
  assert.match(get('title').textContent,/Welcome/);
  get('next').click();assert.match(get('progress').textContent,/Step 1 of 6/);
  get('next').click();assert.match(get('progress').textContent,/Step 2 of 6/);
  get('back').click();assert.match(get('progress').textContent,/Step 1 of 6/);
  get('skip').click();assert.equal(get('').open,false);
  assert.equal(b.storage.size,1);assert.match([...b.storage.keys()][0],/^workspace-guide-seen-v1:/);
  const revisit=boot(b.storage);assert.equal(revisit.elements.get('workspace-guide').open,false);
  get('open').click();assert.equal(get('').open,true);assert.match(get('title').textContent,/Welcome/);
  get('next').click();get('explore').click();assert.equal(get('').open,false);assert.ok(b.window.location.hash);
  get('open').click();for(let n=0;n<7;n++)get('next').click();assert.equal(get('').open,false);
});
test('walkthrough tolerates blocked browser storage',()=>{
  const b=boot(new Map(),true);assert.equal(b.elements.get('workspace-guide').open,true);
  b.elements.get('workspace-guide-close').click();assert.equal(b.elements.get('workspace-guide').open,false);
});

test('non-modal tour navigates workflow and spotlights exact control without auto-click',()=>{
 const b=boot(new Map(),false,true),get=id=>b.elements.get('workspace-guide'+(id?'-'+id:''));
 get('next').click();assert.equal(b.window.location.hash,'overview');assert.equal(b.lastSelector,'#as-of');assert.ok(b.classes.has('guide-spotlight-target'));
 get('next').click();assert.equal(b.window.location.hash,'draft');assert.equal(b.lastSelector,'#type');
 get('back').click();assert.equal(b.lastSelector,'#as-of');
 get('explore').click();assert.equal(b.targetClicks,0);assert.equal(b.classes.size,0);
});
