const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(__dirname, 'guide.js'), 'utf8');
function boot(storage = new Map(), blocked=false) {
  const elements = new Map();
  const document = {getElementById: id => elements.get(id), activeElement:null};
  function el(id) {
    const handlers = {};
    return { id, open:false, hidden:false, textContent:'', isConnected:true,
      addEventListener:(type,fn)=>{handlers[type]=fn;}, hasAttribute:()=>false,setAttribute(){},
      focus(){document.activeElement=this;},click(){handlers.click?.();},
      showModal(){this.open=true;},close(){this.open=false;handlers.close?.();}};
  }
  for(const match of html.matchAll(/\bid="([^"]+)"/g))elements.set(match[1],el(match[1]));
  document.body=el('body');document.activeElement=document.body;
  const window={location:{hash:''},setTimeout:fn=>fn(),localStorage:{getItem(k){if(blocked)throw Error('blocked');return storage.get(k);},setItem(k,v){if(blocked)throw Error('blocked');storage.set(k,v);}}};
  vm.runInNewContext(source,{window,document});
  return {window, document, elements, storage};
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
