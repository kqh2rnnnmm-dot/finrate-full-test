import {receiptTotalLimit} from './engine/receipt-policy.mjs';
import {clearedFirstUse} from './engine/reset-policy.mjs';
import {FinRate} from './engine/service.mjs';
import {createStore} from './engine/store.mjs';
import {environmentKey} from './environment.mjs';
import {authorizeVault, createVault, seal} from './engine/crypto.mjs';
import {createAccess} from './engine/device-access.mjs';
import {addCategory, fail, money, newDocument, totals, uid} from './engine/model.mjs';
import {cancelOperation, saveOperation} from './engine/operations.mjs';

import {demoMode,populateDemo} from './demo.mjs';

export const dataUsedKey = 'finrate-fu-data-used'+(demoMode?'-demo':'');
export const reviewHelpKey = 'finrate-operation-review-help-v1'+(demoMode?'-demo':'');
const database = demoMode?'finrate-full-demo-v1':'finrate-full-test-restart-v1';
const store = createStore(environmentKey(database));
const engine = new FinRate(store);

function emptyDocument(currency) {
  const document = newDocument(currency);
  for (const name of ['Продукты','Кафе и рестораны','Жильё','Транспорт','Связь','Здоровье','Дети','Покупки']) addCategory(document,{name});
  for (const name of ['Зарплата','Дополнительный доход','Прочие поступления']) addCategory(document,{name,type:'income'});
  return document;
}

export async function resetAll(expected) {
  return engine.exclusive(async()=>{
    if(engine.document!==expected)fail('STALE');
    const replacement=await initialVault(expected.currency);
    await store.reset(engine.record,{replacement});
    try {
      localStorage.removeItem(dataUsedKey);
      localStorage.removeItem(reviewHelpKey);
      localStorage.removeItem('finrate-guidance-v1'+(demoMode?'-demo':''));
      if(!demoMode)localStorage.removeItem('finrate-first-use-intros');
    } catch {}
    location.reload();
  });
}

export async function clearFinancial(expected,options){
  return engine.exclusive(async()=>{
    if(engine.document!==expected)fail('STALE');
    const next=clearedFirstUse(expected,options);
    const vault=await seal(next,engine.key,engine.record.vault.slots);
    await store.clearFinancial(vault,engine.record);
    try {localStorage.setItem(dataUsedKey,'1');} catch {}
    location.reload();
  });
}

async function initialVault(currency,withDemo=false) {
  const password = uid() + uid();
  const data=emptyDocument(currency);
  if(withDemo)populateDemo(data);
  const {vault} = await createVault(data,password);
  const auth = await authorizeVault(vault,password);
  try {
    const access = await createAccess(vault,auth.raw,'none');
    return {vault,access};
  } finally { auth.raw.fill(0); }
}

export async function boot() {
  if (!await store.read()) {
    const {vault,access} = await initialVault(undefined,demoMode);
    try { await store.commit(vault,undefined,{access}); }
    catch (error) { if (error.code !== 'STALE') throw error; }
  }
  await engine.unlockLocal();
}

export const document = () => engine.document;
export const exportBackup = password => engine.exportLocalBackup(password);
export const restoreBackup = (file,password) => engine.restoreLocalBackup(file,password);
export const resetPreview = mode => engine.resetPreview(mode);
export const prepareReset = (intent,file,password) => engine.prepareLocalReset(intent,file,password);
export const applyReset = (proof,phrase) => engine.resetData(proof,phrase);
export const discardReset = () => engine.discardReset();
export const mutate = (action, fn) => engine.mutate(action,fn);
export const fact = range => totals(document(),range);
export const addOperationCategory = entry => engine.mutate('category.add',doc=>addCategory(doc,entry));
export const cancel = id => engine.mutate('operation.cancel',doc=>cancelOperation(doc,id));

function checkReceiptSpace(doc,id,receipt) {
  if(!receipt)return;
  const used=doc.operations.reduce((total,row)=>total+(row.id===id?0:row.receipt?.length||0),0);
  if(used+receipt.length>receiptTotalLimit)fail('RECEIPT_SPACE');
}

export function saveReceipt(previous,receipt) {
  return engine.mutate('operation.edit',doc=>{
    const row=doc.operations.find(item=>item.id===previous.id);
    if(!row||JSON.stringify(row)!==JSON.stringify(previous))fail('EDIT_STALE');
    if(row.kind!=='expense'||row.cancelled||doc.accounts.some(a=>a.id===row.accountId&&a.archived))fail('SELECTION');
    if(row.receipt===(receipt||undefined))return false;
    checkReceiptSpace(doc,row.id,receipt);
    if(receipt)row.receipt=receipt;
    else delete row.receipt;
  });
}

export function save(draft, previous) {
  return engine.mutate(previous?'operation.edit':'operation.add',doc=>{
    const category = doc.categories.find(item=>item.id===draft.categoryId);
    const account = doc.accounts.find(item=>item.id===draft.accountId);
    const retained=category?.deletedAt&&previous?.allocations.some(a=>a.categoryId===category.id);
    if (!category || category.type!==draft.kind || (category.archived&&!retained) || (draft.accountId!==null&&!account) || account?.archived) fail('SELECTION');
    const amount = money(draft.amount);
    if (amount<=0 || amount>99999999999 || draft.note.length>500) fail('AMOUNT');
    if(previous&&doc.operations.some(o=>o.kind==='refund'&&o.referenceId===previous.id&&!o.cancelled)&&previous.accountId!==draft.accountId)fail('REFUND_LINKED');
    const credit=account?.financeType==='credit';
    const creditFunding=credit&&draft.kind==='expense'&&(previous?.creditFunding==='purchase'||previous?.accountId!==account.id)?'purchase':undefined;
    const allocations=previous?.amount===amount&&previous.allocations[0]?.categoryId===draft.categoryId?
      previous.allocations:[{categoryId:draft.categoryId,amount}];
    if(draft.receipt!==previous?.receipt)checkReceiptSpace(doc,draft.id,draft.receipt);
    return saveOperation(doc,{
      id:draft.id, kind:draft.kind, accountId:draft.accountId, date:draft.date,
      amount, note:draft.note, receipt:draft.receipt||null, creditFunding, creditDueDate:credit?draft.creditDueDate||undefined:'', allocations
    },previous?{editId:previous.id,editBase:JSON.stringify(previous)}:undefined);
  });
}
