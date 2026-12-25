import * as ledger from '../src/ledger.mjs';
import {saveOperation,localDate} from '../src/engine/operations.mjs';
export async function snapshot(){await ledger.boot();return structuredClone(ledger.document());}
export async function record(amount){
 await ledger.boot();
 await ledger.mutate('test.environment',d=>saveOperation(d,{id:'env-test-'+amount,kind:'expense',date:localDate(),amount,accountId:null,allocations:[{categoryId:d.categories.find(c=>c.type==='expense'&&!c.archived).id,amount}]}));
 return structuredClone(ledger.document());
}
export async function reset(){await ledger.boot();await ledger.resetAll(ledger.document());}
