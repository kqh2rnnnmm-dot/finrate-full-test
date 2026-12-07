import {copy,newDocument,validateDocument,fail} from './model.mjs';
import {defaultPlanning,planningMode} from './planning.mjs';
import {uiPreferences} from './ui-settings.mjs';
export const RESET_MODES=Object.freeze({
 financial:{title:'Очистить финансовые данные',word:'ОЧИСТИТЬ ФИНАНСЫ',action:'Очистить финансовые данные'},
 categories:{title:'Очистить данные и категории',word:'ОЧИСТИТЬ КАТЕГОРИИ',action:'Очистить данные и категории'},
 all:{title:'Полный сброс FinRate',word:'СБРОСИТЬ FINRATE',action:'Удалить все данные'}
});
const rootKeys=new Set(['schema','datasetId','currency','createdAt','updatedAt','revision','accounts','categories','operations','events','drafts','operationEdits','categoryEdits','accountEdits','settings','planning','payments','debts','goals','limits','monthBudget']);
const settingKeys=new Set(['defaultOperation','theme','autoLock','lastAccountId','appearance','topPalette','bottomPalette','homeTiles','homeTileStyle','edgeSide','colorPalette','notificationsEnabled','financialNotifications','systemNotifications','limitEarlyWarnings','limitWarningPercent']);
const known=(object,keys)=>Object.keys(object||{}).every(k=>keys.has(k));
export function assertResetMode(mode){if(!Object.hasOwn(RESET_MODES,mode))fail('FORMAT');}
export function assertResetSupported(d,mode){
 assertResetMode(mode);if(mode==='all')return;
 if(!known(d,rootKeys)||!known(d.settings,settingKeys)||d.categories.some(c=>!known(c,new Set(['id','name','type','parentId','archived','mergedInto','deletedAt'])))||d.settings.homeTiles.some(t=>!known(t,new Set(['metric','accountId','creditMetric','goalId']))))fail('RESET_UNSUPPORTED');
}
export function resetSummary(d,mode,safety,entry){
 assertResetSupported(d,mode);
 return {mode,accounts:d.accounts.length,categories:d.categories.filter(c=>!c.parentId).length,subcategories:d.categories.filter(c=>c.parentId).length,operations:d.operations.length,plans:d.planning?.incomes.length||0,occurrences:d.planning?.occurrences.length||0,links:d.planning?.links.length||0,...(d.payments?{paymentPlans:d.payments.plans.length,paymentOccurrences:d.payments.occurrences.length,paymentLinks:d.payments.links.length}:{}),...(d.debts?{personalDebts:d.debts.items.length,debtLinks:d.debts.links.length}:{}),...(d.goals?{goals:d.goals.items.length,reserves:d.goals.reserves.length,reserveActions:d.goals.actions.length,reserveUses:d.goals.actions.filter(a=>a.kind==='use').length}:{}),...(d.limits?{limitRules:d.limits.rules.length,activeLimits:d.limits.rules.filter(r=>!r.archived).length,archivedLimits:d.limits.rules.filter(r=>r.archived).length}:{}),drafts:d.drafts.length,events:d.events.length,edits:d.operationEdits.length+d.accountEdits.length+d.categoryEdits.length,safety,entry:entry.mode,currency:d.currency,autoLock:d.settings.autoLock};
}
export function clearedDocument(d,mode){
 assertResetSupported(d,mode);if(mode==='all')fail('FORMAT');
 const n=newDocument(d.currency);n.datasetId=d.datasetId;n.createdAt=d.createdAt;n.revision=d.revision+1;
 if(mode==='financial'){
  n.categories=copy(d.categories);n.settings=copy(d.settings);n.settings.lastAccountId=null;
  n.settings.homeTiles=d.settings.homeTiles.map(t=>({metric:t.metric==='credit'?'account':t.metric}));
  if(d.monthBudget)n.monthBudget={rates:[],goals:[],assignments:[],
    excludeSavings:d.monthBudget.excludeSavings,step:d.monthBudget.step};
 }else Object.assign(n.settings,uiPreferences(),{edgeSide:'right',homeTileStyle:'numbers'});
 n.settings.autoLock=d.settings.autoLock;
 n.planning={...defaultPlanning(),mode:mode==='financial'?planningMode(d):'month',onboarding:'skipped'};
 return validateDocument(n);
}
// Compare the complete parsed container independent of JSON property ordering.
export function sameContainer(a,b){const stable=x=>x&&typeof x==='object'?Array.isArray(x)?x.map(stable):Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;return JSON.stringify(stable(a))===JSON.stringify(stable(b));}

export function clearedFirstUse(d,options){
 const n=clearedDocument(d,'financial');
 if(!options.categories)n.categories=[];
 if(options.accounts){
  n.accounts=copy(d.accounts.filter(a=>!a.deletedAt));
  for(const account of n.accounts){
   account.opening=0;
   if(account.credit){
    delete account.credit.openingOwn;
    delete account.credit.openingLots;
    delete account.credit.statement;
   }
  }
  if(n.monthBudget&&d.monthBudget.primaryAccountId)n.monthBudget.primaryAccountId=d.monthBudget.primaryAccountId;
 }
 const detach=row=>{
  if(!options.accounts||row.accountId&&!n.accounts.some(a=>a.id===row.accountId))row.accountId=null;
  if(!options.categories)row.categoryId=null;
  return row;
 };
 if(options.plans&&d.planning){
  n.planning.incomes=copy(d.planning.incomes.filter(plan=>!plan.deletedAt));
  for(const plan of n.planning.incomes){detach(plan);plan.schedules?.forEach(detach);}
 }
 const paymentNames=d.payments?.names||[];
 if(options.payments==='keep'&&d.payments){
  n.payments={version:1,plans:copy(d.payments.plans.filter(plan=>!plan.deletedAt)),occurrences:[],links:[],names:copy(paymentNames)};
  for(const plan of n.payments.plans){delete plan.history;plan.versions.forEach(detach);}
 }else if(options.payments==='names'){
  const names=[...new Set([...paymentNames,...(d.payments?.plans||[]).filter(p=>!p.deletedAt).map(p=>p.versions.at(-1).name)])];
  n.payments={version:1,plans:[],occurrences:[],links:[],names};
 }
 return validateDocument(n);
}
