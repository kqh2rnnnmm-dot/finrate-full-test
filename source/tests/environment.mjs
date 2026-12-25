import assert from 'node:assert/strict';
import {environmentName, environmentKey, scopedStorage} from '../src/environment.mjs';
function memoryStorage(){
 const map=new Map();
 return {get length(){return map.size},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),clear:()=>map.clear()};
}
assert.equal(environmentName(undefined),'main');
assert.throws(()=>environmentName('wrong'));
const raw=memoryStorage();
const keys=['finrate-view-v1','finrate-guidance-v1','finrate-postponed-build','finrate-full-test-restart-v1','finrate-full-demo-v1'];
for(const key of keys){
 assert.equal(environmentKey(key,'main'),key);
 assert.equal(new Set(['main','review','experiment'].map(e=>environmentKey(key,e))).size,3);
}
const stores=['main','review','experiment'].map(e=>scopedStorage(()=>raw,e));
for(let i=0;i<3;i++)stores[i].setItem('same','value-'+i);
assert.deepEqual(stores.map(s=>s.getItem('same')),['value-0','value-1','value-2']);
stores[1].removeItem('same');
assert.deepEqual(stores.map(s=>s.getItem('same')),['value-0',null,'value-2']);
assert.equal(stores[2].getItem('missing'),null);
assert.throws(()=>stores[2].clear());
assert.equal(stores[0].getItem('same'),'value-0');
console.log('environment namespace: PASS');
