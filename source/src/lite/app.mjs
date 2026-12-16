import {showTip,switchMode} from '../mode.mjs';
import {bindSimple} from './simple.mjs';

import {prepareReceipt} from './receipt-photo.mjs';
import {closeAnimatedDialog,animatePopover,bindSelectPopovers,focusVisibleChoice,markMissingField,openValidationSheet,showCategoryActions} from '../popovers.mjs';
import {spendingRoom, isCredit} from '../engine/credit.mjs';
import {editAmount,normalizedAmount,validAmount,fitEntryMoney,fitFieldPlaceholder} from '../amount-pad.mjs';
import {openHelp,attachHelp,placeHelp,flyHelp} from './first-use-help.mjs';
import {incomeOccurrences} from '../engine/planning.mjs';
import * as ledger from '../ledger.mjs';
import {createSections} from './section-controller.mjs';
import {historyDisclosure, recordRows, field, dateFieldText} from './sections.mjs';
import * as screen from './screens.mjs';
import {monthEnd,primaryAccount,expenseShortfall} from '../engine/month-budget.mjs';
import {localDate,refundRemaining} from '../engine/operations.mjs';
import {money,uid} from '../engine/model.mjs';
import {categoryNestBlock,categoryAction} from '../engine/block02.mjs';
import {bindMenuGlyph} from '../motion.mjs';
import {bindUpdate} from '../update.mjs';
import {bottomNav,homeScreen,planScreen,planEventOrders} from './experience.mjs';
import {demoMode,reviewMode} from '../demo.mjs';
import {bindPlanDrawer} from './plan-drawer.mjs';
import {bindHomeEntry} from '../home-entry.mjs';
import {bindBottomNav} from '../bottom-nav.mjs';
import {bindPhoneRotation} from '../phone-rotation.mjs';


const root=document.querySelector('#finrate');
root.classList.toggle('fr-ios-standalone',navigator.standalone===true);
const host=root.querySelector('.fr-route-host');
function switchDemo(enabled){
  const url=new URL(location.href);
  if(enabled)url.searchParams.set('demo','1');
  else url.searchParams.delete('demo');
  location.assign(url);
}
if(reviewMode)root.dataset.review='';
const openLayoutDiagnostics=null;
if(demoMode){
  root.classList.add('fr-demo-mode');
  const exitDemo=reviewMode?'':'<button type="button" aria-label="Выйти из демо"><span class="fr-press-label">Выйти</span></button>';
  host.parentElement.insertAdjacentHTML('beforebegin','<div class="fr-demo-strip"><span>Демо с вымышленными данными</span>'+exitDemo+'</div>');
  if(!reviewMode)root.querySelector('.fr-demo-strip button').onclick=()=>switchDemo(false);
}
bindSelectPopovers(host);
const themeColor=document.querySelector('meta[name="theme-color"]');
const colorScheme=matchMedia('(prefers-color-scheme:dark)');
const colorSample=document.createElement('canvas').getContext('2d');
function syncStatusBar(){
  const surface=getComputedStyle(document.documentElement).getPropertyValue('--fr-mobile-theme').trim();
  if(!surface||!colorSample)return;
  colorSample.clearRect(0,0,1,1);
  colorSample.fillStyle=surface;
  colorSample.fillRect(0,0,1,1);
  const [r,g,b]=colorSample.getImageData(0,0,1,1).data;
  const next='rgb('+r+','+g+','+b+')';
  if(themeColor.content!==next)themeColor.content=next;
}
const shadedOverlay='dialog,.fr-account-popover-layer';
const statusBarObserver=new MutationObserver(records=>{
  if(records.some(record=>record.type==='attributes'?record.target.matches(shadedOverlay):
    [...record.addedNodes,...record.removedNodes].some(node=>
      node.nodeType===1&&(node.matches(shadedOverlay)||node.querySelector(shadedOverlay)))))syncStatusBar();
});
statusBarObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
colorScheme.addEventListener('change',syncStatusBar);
syncStatusBar();

const menuButton=root.querySelector('.fr-persistent-menu');
const updateMenu=bindMenuGlyph(menuButton);
const parseMonth=date=>{const [year,month]=date.slice(0,7).split('-').map(Number);return new Date(year,month-1,15,12);};
let route='home', menuGroup=null, menuScroll=0, draft=null, previous=null, initial=null, origin='home', originScroll=0, editing=false;
let buffer='', query='', operationQuery='', categoryForm=null, showCreate=false;
let calendar=parseMonth(localDate());
let planMonth;
const planOrderKey='finrate-plan-event-order'+(demoMode?'-demo':'');
let planOrder='date';
try{
  const savedOrder=localStorage.getItem(planOrderKey);
  if(Object.hasOwn(planEventOrders,savedOrder))planOrder=savedOrder;
}catch{}
let onOperationSaved, currentDrawer, openHomeEntry;
let menuParent='home',menuParentScroll=0,restoreMenuSection;
const drawerStates=new Map();
let operationParent='home', sectionParent='home', sectionScroll=0, categoryRoot='', fixedAccount='';
let operationFilters={}, pendingFilters={}, filterQuery='', filterScroll=0, pickedFilters=[];
let repeatSource=null;
let pendingCategory='', pendingDate='', quickReviewBack='amount';
const expandedQuickCategories=new Set(), expandedFilterCategories=new Set();
let categoryScroll=0, filterFocus, accountFocus, dateFocus;
const guidanceKey='finrate-guidance-v1'+(demoMode?'-demo':'');
let seenGuidance=new Set();
try{seenGuidance=new Set(JSON.parse(localStorage.getItem(guidanceKey)||'[]'));}catch{}
try{if(localStorage.getItem(ledger.reviewHelpKey)==='seen')seenGuidance.add('review-operation');}catch{}
function rememberGuidance(topic){
  seenGuidance.add(topic);
  try{localStorage.setItem(guidanceKey,JSON.stringify([...seenGuidance]));}catch{}
}
const sectionGuidance={trend:'summary',summary:'summary',accounts:'accounts',payments:'payments',
  'credit-intro':'credit','income-plans':'income-plans','income-choice':'income-choice',distribution:'distribution',
  savings:'savings','transfer-accounts':'transfer','transfer-intro':'transfer','data-management':'data-management',categories:'categories'};

function guideScreen(){
  let topic, inFlow=false;
  if(route==='home')topic='welcome';
  if(route==='plan')topic='plan';
  if(route==='amount'&&showQuickCategories()){topic=draft.kind+'-amount';inFlow=true;}
  if(route==='category'){topic='choose-category';inFlow=true;}
  if(route==='review'){topic='review-operation';inFlow=!previous;}
  if(route==='operations')topic='operation-history';
  if(route==='section'){
    const flow=sections.guidanceForStep();
    topic=flow||sectionGuidance[sections.page()];
    inFlow=Boolean(flow);
  }
  const title=host.querySelector('.fr-header :is(.fr-title,.fr-brand)');
  if(!topic||!title||title.closest('.fr-header').querySelector('.fr-month-info'))return;
  const auto=inFlow&&!seenGuidance.has(topic);
  const trigger=attachHelp(title,topic);
  layoutScreen();
  if(!auto)return;
  openHelp(topic,true,null,null,null,{
    seen:()=>rememberGuidance(topic),
    closed:()=>trigger.focus({preventScroll:true})
  },trigger);
}
let note='', error='', busy=false, leave=null, accountChoice='';

const doc=ledger.document;
const listNode=()=>host.querySelector('.fr-operation-list,.np-body');
function move(to) {
  if(route==='category')categoryScroll=host.querySelector('[data-category-results]')?.scrollTop??categoryScroll;
  route=to;render();
}
function closeMenu(){
  restoreMenuSection?.();
  restoreMenuSection=null;
  move(menuParent);
  if(listNode())listNode().scrollTop=menuParentScroll;
}
function resetDraft(){repeatSource=null;categoryScroll=0;accountFocus=undefined;dateFocus=undefined;expandedQuickCategories.clear();quickReviewBack='amount';onOperationSaved=null;categoryRoot='';fixedAccount='';accountChoice='';draft=null;previous=null;initial=null;editing=false;error='';leave=null;}
const sectionRoutes=new Set(['summary','accounts','categories','transfer','payments','income-plans','savings','data-management','credit-intro']);
const sections=createSections(host,{
  redraw:()=>move('section'),
  help:openHelp,
  exit:()=>{
    move(sectionParent);
    if(listNode())listNode().scrollTop=sectionScroll;
  },
  startOperation:(kind,context)=>{sections.remember();start(kind,context);},
  openOperation:id=>openRecord(id)
});
function openSection(page,props) {
  sectionParent=route;
  sectionScroll=listNode()?.scrollTop||0;
  sections.open(page,props);
}
function selectRecord(id) {
  const item=doc().operations.find(o=>o.id===id);
  if(!item)return;
  if(route==='section')return sections.openRecord(id);
  if(['transfer','adjustment','refund'].includes(item.kind)||doc().payments?.links.some(l=>l.operationId===id)){
    sectionParent=route;
    sectionScroll=listNode()?.scrollTop||0;
    return sections.openRecord(id);
  }
  return openRecord(id);
}
const isQuickExpense=()=>origin==='home'&&draft?.kind==='expense'&&!previous;
const isDirectIncome=()=>draft?.kind==='income'&&!previous&&
  (origin==='home'||origin==='section'&&sections.page()==='income-choice');
const isQuickOperation=()=>isQuickExpense()||isDirectIncome();
const showQuickCategories=()=>isQuickOperation()&&!editing;
const operationCategoryOrder=()=>isQuickOperation()?'quick':'';
const isDirty=()=>JSON.stringify(draft)!==initial;
function start(kind,context={}){
  resetDraft();
  origin=route;originScroll=listNode()?.scrollTop||0;
  onOperationSaved=context.onSaved;
  categoryRoot=context.categoryRoot||'';fixedAccount=context.accountId||'';
  draft={id:uid(),kind,amount:'',categoryId:context.categoryId||'',date:localDate(),accountId:fixedAccount||null,note:'',creditDueDate:''};
  initial=JSON.stringify(draft);buffer='';move('amount');
}
function startHomeEntry(kind){
  if(route!=='home')return;
  return start(kind);
}
function operationResults(){
  const d=doc(), filters=operationFilters;
  const rows=d.operations.filter(o=>(!filters.receipt||o.receipt)&&(!filters.note||o.note?.trim()));
  const result=recordRows(d,rows,operationQuery,filters);
  return     ((filters.receipt||filters.note)&&!result.includes('data-operation=')?'<p class="fr-no-operations">Нет записей с выбранными условиями.</p><button class="fr-section-secondary" data-action="clear-search">Сбросить поиск и фильтры</button>':result);
}
function operationsScreen(){
  const {kind,account,from,to,categories}=operationFilters;
  const active=[kind,account,from,to,categories?.length,operationFilters.note,operationFilters.receipt].filter(Boolean).length;
  return screen.heading('Операции')+`<div class="fr-toolbar"><input type="search" class="fr-payment-actions-input" data-search-operation
    aria-label="Поиск по категории, подкатегории, сумме или заметке" placeholder="Поиск" value="${screen.esc(operationQuery)}">
    <button type="button" class="fr-filter-button" data-action="filter-open" aria-label="Фильтры${active?', выбрано '+active:''}"><span>Фильтры</span>${active?`<span class="fr-filter-count" aria-hidden="true">${active}</span>`:''}</button></div>
    <div class="fr-operation-list" data-operation-results>${operationResults()}</div>`;
}
function filterScreen(){
  const all=['','Все'];
  const d=doc(),historicalAccounts=new Set(d.operations.flatMap(o=>[o.accountId,o.toAccountId,o.refundToAccountId]));
  const fields=[
    {key:'kind',label:'Тип',options:[all,['expense','Расход'],['income','Доход'],['refund','Возврат'],['transfer','Погашение']]},
    {key:'from',label:'С даты',type:'date',required:false},
    {key:'to',label:'По дату',type:'date',required:false}
  ];
  const selectedIds=new Set(pendingFilters.categories);
  const selected=doc().categories.filter(c=>selectedIds.has(c.id)&&
    !(c.parentId&&filterFamily(c.parentId).every(id=>selectedIds.has(id))));
  const canPick=!pendingFilters.kind||['income','expense'].includes(pendingFilters.kind);
  return screen.heading('Фильтры')+`<div class="np-body fr-filters-body">
    ${fields.slice(0,1).map(f=>field({...f,required:false},pendingFilters[f.key])).join('')}
    <div class="fr-section-field"><span>Категории</span><button class="fr-section-secondary" type="button"
      data-action="filter-category" ${canPick?'':'disabled'}>${screen.esc(selected.length>1?'Выбрано: '+selected.length:selected[0]?.name||'Все категории')}</button></div>
    <div class="fr-find" role="group" aria-label="Вложения">${[['receipt','С чеком'],['note','С заметкой']].map(([key,label])=>
     `<button type="button" data-action="attachment-filter" data-id="${key}" aria-pressed="${!!pendingFilters[key]}">${label}</button>`).join('')}</div>
    ${fields.slice(1).map(f=>field(f,pendingFilters[f.key])).join('')}
    <p role="alert" class="fr-create-error">${screen.esc(error)}</p></div>
    <div class="fr-filter-actions"><button type="button" class="fr-section-secondary" data-action="filter-reset">Сбросить</button>
    <button type="button" class="fr-primary" data-action="filter-apply">Показать</button></div>`;
}
function filterFamily(id){
  return [id,...doc().categories.filter(c=>c.parentId===id).map(c=>c.id)];
}
function filterState(id,direct=false){
  if(!id)return !pickedFilters.length;
  const rows=direct?[id]:filterFamily(id);
  const count=rows.filter(value=>pickedFilters.includes(value)).length;
  return count===rows.length?true:count?'mixed':false;
}
function filterCategories(){
  const kinds=['expense','income'].filter(kind=>!pendingFilters.kind||kind===pendingFilters.kind);
  return kinds.map(kind=>screen.categoryTiles(doc().categories.filter(c=>c.type===kind),{
    query:filterQuery,expanded:expandedFilterCategories,
    selected:category=>pickedFilters.includes(category.id),
    directRow:(category)=>screen.categoryTileButton(category,
      `data-filter-id="${screen.esc(category.id)}" data-filter-direct`,
      {child:true,label:'Без подкатегории',selected:filterState(category.id,true)}),
    row:(category,child)=>screen.categoryTileButton(category,`data-filter-id="${screen.esc(category.id)}"`,
      {child,selected:filterState(category.id)})
  })).join('')||'<p class="fr-no-operations">Категории не найдены.</p>';
}
function returnToOperations(){
  error='';move('operations');listNode().scrollTop=filterScroll;
}
function reviewHints(){
  const d=doc(), a=d.accounts.find(x=>x.id===draft.accountId), amount=money(draft.amount);
  const repeatable=previous&&!isDirty()&&previous.kind==='expense'&&!previous.referenceId&&!previous.pending&&
    previous.allocations.length===1&&d.categories.some(c=>c.id===draft.categoryId&&!c.archived&&!c.deletedAt);
  if(previous&&!isDirty()||previous?.cancelled||a?.archived||previous?.pending)return {repeatable};
  const duplicate=d.operations.some(o=>o.id!==draft.id&&!o.cancelled&&!o.pending&&o.kind===draft.kind&&
    o.amount===amount&&o.date===draft.date&&o.accountId===draft.accountId&&o.allocations.length===1&&o.allocations[0].categoryId===draft.categoryId);
  let hint='';
  if(!a)hint='Остатки счетов не изменятся';
  else if(!isCredit(a)){
    const sign=draft.kind==='expense'?-1:1;
    const delta=amount-(previous?.accountId===a.id?previous.amount:0);
    const after=ledger.fact().balances[a.id]+sign*delta;
    hint=after<0&&sign*delta<0?'Не хватает '+screen.amountText(-after):'После сохранения '+screen.amountText(after);
  }else if(!previous&&draft.kind==='expense'){
    const left=spendingRoom(d,a.id)-amount;
    hint=left<0?'Не хватает '+screen.amountText(-left):'Будет доступно '+screen.amountText(left);
  }
  return {hint,duplicate,repeatable,repeating:!!repeatSource};
}
function openRecord(id){
  const item=doc().operations.find(o=>o.id===id);
  if(!item)return;
  resetDraft();
  previous=item;origin=route;originScroll=listNode()?.scrollTop||0;
  draft={id:item.id,kind:item.kind,amount:String(item.amount/100).replace('.',','),categoryId:item.allocations[0]?.categoryId,
    date:item.date,accountId:item.accountId,note:item.note,creditDueDate:item.creditDueDate||'',receipt:item.receipt};
  initial=JSON.stringify(draft);move('review');
}
function finish(){
  const to=origin,scroll=originScroll;
  busy=false;
  resetDraft();move(to);
  const list=listNode();if(list)list.scrollTop=scroll;
}

function openCategory(){pendingCategory=draft.categoryId;query='';showCreate=false;move('category');}
function openCalendar(){pendingDate=draft.date;dateFocus=draft.date;calendar=parseMonth(draft.date);move('date');}
const hasAccounts=()=>doc().accounts.some(a=>!a.archived);
function afterDate(){return fixedAccount?chooseAccount(fixedAccount):showReview();}
function selectedCategory(id){
  draft.categoryId=id;
  if(isQuickOperation()&&!editing)quickReviewBack=route;
  if(editing||isQuickOperation())showReview();else openCalendar();
}
function showReview(){editing=false;move('review');}
function openAccountSelection(){
  accountChoice=draft.accountId;
  accountFocus=accountChoice||'';
  move('account');
}
const canCreateOperationAccount=()=>route==='account'&&editing&&!previous&&!fixedAccount;
function selectedAccountWarning(){
  if(draft.kind!=='expense'||!accountChoice||!validAmount(draft.amount))return {};
  const d=doc(),account=d.accounts.find(a=>a.id===accountChoice&&!a.archived), balances=ledger.fact().balances;
  const shortfall=isCredit(account)?Math.max(0,money(draft.amount)-spendingRoom(previous?.accountId===accountChoice?
    {...d,operations:d.operations.filter(o=>o.id!==previous.id)}:d,accountChoice)):expenseShortfall(account,balances[accountChoice],money(draft.amount),previous);
  const transfer=shortfall>0&&account?.financeType!=='credit'&&d.accounts.some(a=>!a.archived&&a.financeType!=='credit'&&
    a.id!==accountChoice&&balances[a.id]>0);
  return {shortfall,transfer};
}
function chooseAccount(id){
  if(draft.accountId!==id) draft.creditDueDate='';
  draft.accountId=id;
  const account=doc().accounts.find(a=>a.id===id);
  if(draft.kind==='expense'&&account?.credit?.grace.mode==='statement'&&!draft.creditDueDate){
    pendingDate=draft.creditDueDate;calendar=parseMonth(draft.date);
    return move('credit-date');
  }
  return showReview();
}
function getLeave(onDiscard){
  leave={from:route,onDiscard};move('unsaved');
}
function back(){
  if(busy)return;
  switch(route){
    case 'home': return;
    case 'menu': return closeMenu();
    case 'help': return move('menu');
    case 'section': return sections.back();
    case 'operations': return move(operationParent);
    case 'plan': return move('home');
    case 'filters': return returnToOperations();
    case 'filter-picker': return move('filters');
    case 'cancel': return showReview();
    case 'unsaved': {const from=leave.from;leave=null;return move(from);}
    case 'amount':
      if(editing)return showReview();
      if(isDirty()||buffer)return getLeave(finish);
      return finish();
    case 'category':
      if(showCreate)return action('category-create-menu');
      if(editing)return showReview();
      if(!showQuickCategories())buffer=draft.amount;
      return move('amount');
    case 'date':
      if(editing)return showReview();
      return openCategory();
    case 'credit-date': return editing?showReview():fixedAccount?openCalendar():openAccountSelection();
    case 'account':
      if(editing)return showReview();
      return openCalendar();
    case 'review':
      if(repeatSource){
        const source=repeatSource;
        const restore=()=>{resetDraft();previous=source.item;draft=source.draft;initial=JSON.stringify(draft);showReview();};
        return isDirty()?getLeave(restore):restore();
      }
      if(previous&&isDirty())return getLeave(finish);
      if(previous)return finish();
      if(isQuickOperation()){
        buffer=draft.amount;
        return quickReviewBack==='category'?openCategory():move('amount');
      }
      return openCalendar();
    case 'receipt': return leaveReceipt();
    case 'note':
      if(note!==draft.note&&!previous?.cancelled)return getLeave(showReview);
      return showReview();
    case 'category-new':
      if(categoryForm.name.trim()&&categoryForm.name!==categoryForm.initial)return getLeave(()=>move('category'));
      return move('category');
  }
}

function edit(field){
  if(field==='receipt'&&draft?.kind==='expense'){receiptVisit={returnTo:'review'};error='';return move('receipt');}
  if(previous&&doc().accounts.some(a=>a.id===previous.accountId&&a.archived)&&field!=='note')return;
  if(previous?.cancelled&&field!=='note'||field==='account'&&fixedAccount)return;
  editing=true;error='';
  if(field==='amount'){buffer=draft.amount;move('amount');}
  if(field==='date')openCalendar();
  if(field==='category')openCategory();
  if(field==='account'&&!fixedAccount)openAccountSelection();
  if(field==='credit-date'){pendingDate=draft.creditDueDate;calendar=parseMonth(draft.creditDueDate||draft.date);move('credit-date');}
  if(field==='note'){
    note=draft.note;move('note');
    if(!note.trim())host.querySelector('textarea:not([readonly])')?.focus({preventScroll:true});
  }
}

function enterKey(key){
  if(route==='section')return sections.key(key);
  buffer=editAmount(buffer,key);
  const output=host.querySelector('output');
  output.textContent=screen.enteredMoney(buffer);
  output.classList.toggle('fr-empty',!buffer);
  fitEntryMoney(output);
  for(const button of host.querySelectorAll('[data-action=next],[data-action=quick-category],[data-action=quick-more]'))button.disabled=!validAmount(buffer);
}

async function save(){
  if(busy||previous?.cancelled)return;
  busy=true;error='';render();
  try{
    await ledger.save(draft,previous);
    if(!onOperationSaved)return finish();
    const done=onOperationSaved;
    busy=false;
    resetDraft();
    return done();
  }
  catch(cause){
    error={
      RECEIPT_SPACE:'Нет места для новых фото чеков. Удалите старое фото или сохраните расход без нового фото.',
      SIZE:'Хранилище FinRate заполнено. Попробуйте сохранить расход без нового фото.',
      REFUND_LINKED:'Сначала отмените связанный возврат.',
      CREDIT_DUE:'Проверьте срок погашения. Он не может быть раньше даты покупки.',
      CREDIT_LIMIT:'На выбранном счёте недостаточно средств.',
      INSUFFICIENT_FUNDS:'На выбранном счёте недостаточно средств.',
      STALE:'Данные изменились в другой вкладке. Откройте приложение заново.',
      EDIT_STALE:'Запись изменилась. Откройте её заново.',
      STORAGE_QUOTA_ABORTED:'Недостаточно места на устройстве. Операция не записана.'
    }[cause.code]||'Не удалось сохранить. Проверьте сумму и дату.';
    busy=false;
    if(['CREDIT_LIMIT','INSUFFICIENT_FUNDS'].includes(cause.code)&&!fixedAccount){editing=true;return openAccountSelection();}
    render();
  }
}
function leaveReceipt(){
  const target=receiptVisit?.returnTo;
  receiptVisit=null;error='';
  return target==='amount'?move('amount'):showReview();
}

async function saveReceiptChange(photo) {
  if(busy||route!=='receipt'||!draft||receiptReadonly())return;
  if(previous){
    busy=true;error='';render();
    try{
      await ledger.saveReceipt(previous,photo);
      previous=doc().operations.find(row=>row.id===previous.id);
      initial=JSON.stringify({...JSON.parse(initial),receipt:previous.receipt});
    }catch(cause){
      error={
        RECEIPT_SPACE:'Нет места для новых фото чеков. Удалите старое фото и попробуйте снова.',
        SIZE:'Недостаточно места для фото чека.',
        STORAGE_QUOTA_ABORTED:'Недостаточно места на устройстве.',
        EDIT_STALE:'Операция изменилась. Откройте её заново.'
      }[cause.code]||'Не удалось сохранить изменение фото.';
      busy=false;
      return render();
    }
    busy=false;
  }
  draft.receipt=photo||undefined;
  return leaveReceipt();
}
async function cancel(){
  if(busy)return;
  busy=true;error='';render();
  try{await ledger.cancel(previous.id);return finish();}
  catch(cause){
    error={
      STALE:'Данные изменились в другой вкладке. Откройте приложение заново.',
      REFUND_LINKED:'Сначала отмените возврат по этой операции.',
      FEE_LINKED:'Отмените перевод, чтобы отменить его комиссию.',
      INSUFFICIENT_FUNDS:'Отмена приведёт к недостатку средств на счёте.',
      CREDIT_LIMIT:'Отмена привела бы к превышению кредитного лимита.'
    }[cause.code]||'Не удалось отменить операцию. Попробуйте ещё раз.';
    busy=false;
    render();
  }
}
async function createCategory(){
  if(busy)return;
  if(!categoryForm.name.trim()){
    markMissingField(host.querySelector('[data-name]'),true);
    return openValidationSheet(host.querySelector('[data-action=save-category]'));
  }
  busy=true;
  const {name,parentId,editId,initial:oldName}=categoryForm,id=uid();
  try{
    if(editId){
      if(name.trim()!==oldName)await ledger.mutate('category.rename',d=>categoryAction(d,editId,'rename',{name:name.trim()}));
      if(query&&!name.trim().toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')))query='';
      move('category');
      focusChoice('category',editId);
      return;
    }
    await ledger.addOperationCategory({id,name:name.trim(),type:draft.kind,parentId:parentId||null});
    busy=false;
    if(categoryRoot&&parentId!==categoryRoot)categoryRoot='';
    pendingCategory=id;showCreate=false;query='';
    route='category';
    return selectedCategory(id);
  }catch(cause){
    categoryForm.error=cause.code==='NAME_EXISTS'?'Такое название уже есть.':editId?'Не удалось переименовать категорию.':'Не удалось создать категорию.';
    if(editId){
      host.querySelector('.fr-create-error').textContent=categoryForm.error;
      return;
    }
    busy=false;render();
  }finally{
    busy=false;
  }
}

const categoryNestHints={
  unavailable:'Категория больше недоступна.',
  subcategory:'Это уже подкатегория.',
  children:'У категории есть свои подкатегории.',
  merged:'С этой категорией уже объединяли другие категории.',
  operations:'Категория используется в операциях или их истории.',
  drafts:'Категория используется в сохранённом черновике.',
  plans:'Категория используется в планах.',
  budget:'Категория используется в распределении или накоплениях.'
};

function showCategoryNestReason(trigger,category,reason){
  const popup=document.createElement('dialog');
  popup.className='fr-info-dialog fr-category-nest-reason';
  popup.setAttribute('aria-labelledby','fr-category-nest-title');
  popup.setAttribute('aria-describedby','fr-category-nest-description');
  popup.innerHTML=`<div class="fr-info-panel"><strong id="fr-category-nest-title">Сделать подкатегорией</strong>
    <p id="fr-category-nest-description">Категорию «${screen.esc(category.name)}» нельзя сделать подкатегорией. ${reason}</p>
    <button type="button" class="fr-section-secondary" data-dialog-primary autofocus>Понятно</button></div>`;
  trigger.closest('.fr-screen').append(popup);
  popup.onclick=event=>{
    if(event.target===popup||event.target.closest('button'))closeAnimatedDialog(popup);
  };
  popup.oncancel=event=>{event.preventDefault();closeAnimatedDialog(popup);};
  popup.addEventListener('close',()=>{
    popup.remove();
    trigger.focus({preventScroll:true});
  },{once:true});
  popup.showModal();
  animatePopover(popup);
}

function openCategoryActions(trigger){
  if(busy||host.querySelector('dialog[open]'))return;
  const id=trigger.dataset.category;
  const data=doc(), category=data.categories.find(c=>c.id===id);
  if(!category)return;
  const block=categoryNestBlock(data,category);
  const parents=!block?data.categories.filter(c=>c.id!==id&&c.type===category.type&&
    !c.parentId&&!c.archived&&!c.deletedAt&&!c.mergedInto&&!data.monthBudget?.goals.some(goal=>goal.categoryId===c.id)):[];
  const dialog=document.createElement('dialog');
  dialog.className='fu-action-sheet fr-category-context';
  dialog.dataset.edge='bottom';
  dialog.setAttribute('aria-labelledby','fr-category-context-title');
  dialog.tabIndex=-1;
  const closeButton='<button type="button" class="fr-section-secondary" data-dialog-primary data-context-close>Закрыть</button>';
  dialog.innerHTML=`<h2 id="fr-category-context-title">${screen.esc(category.name)}</h2>
    <div class="fu-sheet-inner">
      <button type="button" class="fr-section-secondary" data-category-step="rename">Переименовать</button>
      <button type="button" class="fr-section-secondary${parents.length?'':' fr-category-nest-unavailable'}"
        data-category-step="nest"${parents.length?'':' aria-haspopup="dialog"'}>Сделать подкатегорией</button>
    </div>${closeButton}`;
  host.querySelector('.fr-screen').append(dialog);
  let changed=false, saving=false;
  dialog.addEventListener('click',event=>{
    if(saving||dialog.dataset.closing)return;
    if(event.target===dialog||event.target.closest('[data-context-close]'))return closeAnimatedDialog(dialog);
    const option=event.target.closest('[data-category-step]');
    if(!option)return;
    if(option.dataset.categoryStep==='rename'){
      categoryForm={editId:id,name:category.name,initial:category.name,error:''};
      dialog.close();
      move('category-new');
      return host.querySelector('[data-name]')?.focus({preventScroll:true});
    }
    if(!parents.length)return showCategoryNestReason(option,category,
      categoryNestHints[block]||'Нет подходящей категории, в которую можно её добавить.');
    const field=`<label class="fr-category-parent-field">Родительская категория<select name="parentId" required>
        <option value="">Выбрать категорию</option>${parents.map(c=>`<option value="${screen.esc(c.id)}">${screen.esc(c.name)}</option>`).join('')}
      </select></label>`;
    dialog.innerHTML=`<h2 id="fr-category-context-title">Сделать подкатегорией</h2>
      <form class="fu-sheet-inner" novalidate>${field}<p class="fr-create-error" role="alert"></p>
        <button type="submit" class="fr-section-secondary" data-dialog-primary>Перенести</button>
        <button type="button" class="fr-section-secondary" data-context-close>Отмена</button>
      </form>`;
    const parent=dialog.querySelector('select');
    parent.focus({preventScroll:true});
    parent.addEventListener('change',()=>{if(parent.value)markMissingField(parent,false);});
  });
  dialog.addEventListener('submit',async event=>{
    event.preventDefault();
    if(saving||dialog.dataset.closing)return;
    const form=event.target, parentId=new FormData(form).get('parentId');
    const submit=form.querySelector('[type=submit]');
    const parent=form.elements.namedItem('parentId');
    markMissingField(parent,!parentId);
    if(!parentId)return openValidationSheet(submit);
    const error=form.querySelector('[role=alert]');
    saving=busy=true;
    submit.disabled=true;
    try{
      await ledger.mutate('category.nest',d=>categoryAction(d,id,'nest',{parentId}));
      if(categoryRoot===id)categoryRoot=parentId;
      expandedQuickCategories.add(parentId);
      changed=true;
      closeAnimatedDialog(dialog);
    }catch(cause){
      error.textContent=cause.code==='NAME_EXISTS'?'Такое название уже есть.':
        cause.code==='CATEGORY_IN_USE'?'Категория уже используется.':'Не удалось изменить категорию.';
    }finally{
      saving=busy=false;
      submit.disabled=false;
    }
  });
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    if(!saving)closeAnimatedDialog(dialog);
  });
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(route==='category'){
      if(changed)move('category');
      focusChoice('category',id);
    }
  },{once:true});
  dialog.showModal();
  dialog.focus({preventScroll:true});
  animatePopover(dialog,false,{edge:'bottom'});
}

function bindCategoryHold(frame){
  let hold, suppress=false;
  const choice=event=>event.target.closest('[data-category]');
  function cancel(){
    clearTimeout(hold?.timer);
    hold=null;
  }
  frame.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    suppress=false;
    const row=choice(event);
    if(!row)return;
    hold={id:event.pointerId,x:event.clientX,y:event.clientY,timer:setTimeout(()=>{
      if(!row.isConnected)return;
      suppress=true;
      openCategoryActions(row);
    },500)};
  });
  frame.addEventListener('pointermove',event=>{
    if(hold?.id===event.pointerId&&Math.hypot(event.clientX-hold.x,event.clientY-hold.y)>=8)cancel();
  });
  for(const type of ['pointerup','pointercancel','pointerleave']){
    frame.addEventListener(type,event=>{if(hold?.id===event.pointerId)cancel();});
  }
  frame.addEventListener('click',event=>{
    if(!suppress||event.detail===0)return;
    suppress=false;
    event.preventDefault();
    event.stopPropagation();
  },true);
  frame.addEventListener('contextmenu',event=>{
    const row=choice(event);
    if(!row)return;
    event.preventDefault();
    if(event.button===2&&event.pointerType!=='touch')openCategoryActions(row);
  });
  frame.addEventListener('keydown',event=>{
    const row=choice(event);
    if(!row||event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;
    event.preventDefault();
    openCategoryActions(row);
  });
}

function openPlanSettings(trigger){
  if(busy||host.querySelector('dialog[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='fu-action-sheet fr-plan-settings';
  dialog.dataset.edge='bottom';
  dialog.setAttribute('aria-labelledby','fr-plan-settings-title');
  dialog.tabIndex=-1;
  dialog.innerHTML=`<h2 id="fr-plan-settings-title">Порядок событий</h2>
    <div class="fu-sheet-inner">
      <div class="fr-plan-order-options" role="group" aria-label="Порядок событий">
      ${Object.entries(planEventOrders).map(([id,label])=>`<button type="button" class="fr-selection-choice" data-action="plan-event-order-select"
        data-id="${id}" aria-pressed="${id===planOrder}"><span>${screen.esc(label)}</span>${screen.icon('check')}</button>`).join('')}
      </div>
    </div>
    <button type="button" class="fr-section-secondary" data-dialog-primary data-sheet-close>Закрыть</button>`;
  host.querySelector('.fr-screen').append(dialog);
  dialog.addEventListener('click',event=>{
    if(event.target===dialog||event.target.closest('[data-sheet-close]'))closeAnimatedDialog(dialog);
  });
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    closeAnimatedDialog(dialog);
  });
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(route==='plan')render();
    const focus=trigger.isConnected?trigger:host.querySelector('[data-action=tab-plan]');
    focus?.focus({preventScroll:true});
  },{once:true});
  dialog.showModal();
  dialog.focus({preventScroll:true});
  animatePopover(dialog,false,{edge:'bottom'});
}

function action(id,detail){
  if(busy)return;
  if(sectionRoutes.has(id))return openSection(id,route==='plan'&&planMonth?{month:planMonth}:undefined);
  switch(id){
    case 'back': return back();
    case 'operations': operationParent=route;return move(id);
    case 'tab-home': case 'tab-operations': case 'tab-summary': case 'tab-plan': {
      currentDrawer?.close(false);
      const target=id.slice(4);
      if((route==='section'&&sections.page()==='trend'&&target==='summary')||route===target)return;
      sections.resetNavigation();
      operationParent='home';
      if(target==='plan')planMonth=undefined;
      if(target==='summary'){
        sectionParent='home';sectionScroll=0;return sections.open('trend');
      }
      return move(target);
    }
    case 'layout-diagnostics': return openLayoutDiagnostics?.();
    case 'switch-mode': {
      if(busy||sections.busy())return;
      const apply=()=>switchMode(false);
      if(sections.dirty()||draft&&(isDirty()||menuParent==='amount'&&buffer||menuParent==='note'&&note!==draft.note))
        return getLeave(apply);
      return apply();
    }
    case 'demo-enter': return switchDemo(true);
    case 'plan-distribution': return openSection('distribution',{month:planMonth});
    case 'plan-income': return openSection('income-occurrence',{id:detail});
    case 'open-card': return openSection('account',{id:detail});
    case 'plan-payment': return openSection('payment-detail',{id:detail});
    case 'plan-event-order-select':
      if(!host.querySelector('.fr-plan-settings[open]')||!Object.hasOwn(planEventOrders,detail))return;
      planOrder=detail;
      try{localStorage.setItem(planOrderKey,planOrder);}catch{}
      return closeAnimatedDialog(host.querySelector('.fr-plan-settings[open]'));
    case 'help': return move('help');
    case 'quick-more':
      if(!showQuickCategories()||!validAmount(buffer))return;
      draft.amount=normalizedAmount(buffer);
      return openCategory();
    case 'quick-category':
      if(!showQuickCategories()||!validAmount(buffer))return;
      draft.amount=normalizedAmount(buffer);
      return selectedCategory(detail);
    case 'replay-guidance':
      seenGuidance.clear();
      try{localStorage.removeItem(guidanceKey);localStorage.removeItem(ledger.reviewHelpKey);}catch{}
      return move('home');
    case 'date-next':
      if(!pendingDate)return;
      if(route==='date'&&draft.date!==pendingDate&&doc().accounts.find(a=>a.id===draft.accountId)?.credit?.grace.mode!=='statement')draft.creditDueDate='';
      if(route==='credit-date'){draft.creditDueDate=pendingDate;return showReview();}
      draft.date=pendingDate;
      return editing?showReview():afterDate();
    case 'clear-search': operationQuery='';operationFilters={};return render();
    case 'attachment-filter': {
      pendingFilters[detail]=!pendingFilters[detail];
      host.querySelector('[data-action=attachment-filter][data-id="'+detail+'"]').setAttribute('aria-pressed',String(pendingFilters[detail]));
      return;
    }
    case 'filter-open':
      filterScroll=listNode().scrollTop;pendingFilters={...operationFilters};error='';return move('filters');
    case 'filter-reset':
      pendingFilters={};error='';return render();
    case 'filter-apply':
      if(pendingFilters.from&&pendingFilters.to&&pendingFilters.from>pendingFilters.to){
        error='Начальная дата позже конечной.';return render();
      }
      operationFilters={...pendingFilters};filterScroll=0;return returnToOperations();
    case 'filter-category':
      filterQuery='';expandedFilterCategories.clear();filterFocus=pendingFilters.categories?.at(-1);pickedFilters=[...(pendingFilters.categories||[])];return move('filter-picker');
    case 'filter-category-save':
      pendingFilters.categories=[...pickedFilters];pendingFilters.exactCategories=true;return move('filters');
    case 'section-save-share': case 'transfer-accept': return sections.action(id);
    case 'fund-expense': {
      const warning=selectedAccountWarning();
      if(route==='account'&&warning.transfer)sections.fundExpense(accountChoice,warning.shortfall,()=>move('account'));
      return;
    }
    case 'month-result-info': {
      const dialog=host.querySelector('.fr-info-dialog');
      const trigger=host.querySelector('[data-action=month-result-info]');
      return showTip(dialog,trigger,placeHelp,flyHelp);
     }
     case 'operation-account-new': {
      if(!canCreateOperationAccount())return;
      sections.newAccount({
        operationKind:draft.kind,
        exit:()=>{
          move('account');
          host.querySelector('[data-action="operation-account-new"]')?.focus({preventScroll:true});
        },
        created:id=>{
          accountChoice=id;
          if(selectedAccountWarning().shortfall)error='На выбранном счёте недостаточно средств.';
          return chooseAccount(id);
        }
      });
      return host.querySelector('[data-section-form] input[name="name"]')?.focus();
    }
    case 'repeat-expense': {
      if(!previous||busy||!reviewHints().repeatable)return;
      repeatSource={item:previous,draft};
      previous=null;
      draft={...draft,id:uid(),date:localDate(),note:'',receipt:undefined,creditDueDate:''};
      initial=JSON.stringify(draft);
      return showReview();
    }
    case 'refund': {
      if(isDirty()){error='Сначала сохраните изменения расхода.';return render();}
      const scroll=host.querySelector('.fr-review-body')?.scrollTop||0;
      return sections.refundForm(previous,()=>{move('review');host.querySelector('.fr-review-body').scrollTop=scroll;});
    }
    case 'next':
      if(!validAmount(buffer))return;
      draft.amount=normalizedAmount(buffer);
      if(editing)return showReview();
      return openCategory();
    case 'save': {
      const account=doc().accounts.find(item=>item.id===draft.accountId);
      if(!previous&&draft.kind==='expense'&&account?.credit?.grace.mode==='statement'&&!draft.creditDueDate)return edit('credit-date');
      return void save();
    }
    case 'show-events': return currentDrawer?.open();
    case 'plan-settings': return openPlanSettings(host.querySelector('[data-action=plan-settings]'));
    case 'receipt-start':
      if(route!=='amount'||draft?.kind!=='expense'||previous)return;
      receiptVisit={returnTo:'amount'};error='';
      return move('receipt');
    case 'receipt-attach':
      if(!receiptVisit?.preview||receiptVisit.loading)return;
      return void saveReceiptChange(receiptVisit.preview);
    case 'receipt-remove':
      if(!receiptVisit?.loading)return void saveReceiptChange(null,null);
      return;
    case 'accept-note':
      if(note.length<=500&&!previous?.cancelled)draft.note=note;
      return showReview();
    case 'category-create-menu':
      showCreate=!showCreate;
      return showCategoryActions(host,showCreate);
    case 'new-category': case 'new-subcategory':
      categoryForm={sub:id==='new-subcategory',name:query.trim(),initial:'',parentId:'',error:''};
      move('category-new');
      return host.querySelector('[data-name]')?.focus({preventScroll:true});
    case 'save-category': return void createCategory();
    case 'stay': return back();
    case 'discard': {const discard=leave.onDiscard;leave=null;return discard();}
    case 'cancel': error='';return move('cancel');
    case 'cancel-confirm': return void cancel();
  }
}

function floatListControls(page){
  if(page?.matches('[data-screen="filter-picker"]'))return;
  const body=page?.querySelector(':scope > :is(.np-body,.fr-menu-list,.fr-operation-list,.fr-payment-actions-list,.fr-category-browser,.fr-section-form)');
  if(!body||!page.querySelector(':scope > .fr-header'))return;
  const preceding=[];
  for(let node=body.previousElementSibling;node;node=node.previousElementSibling)preceding.push(node);
  if(!preceding.every(node=>node.matches('.fr-header,.fr-month,.fr-fixed-month,.fr-toolbar,.fr-payment-actions-search,.fu-help-search,.fr-section-tabs,.fr-section-calendar,.month-switch')))return;
  page.classList.add('fu-underlap');
  body.classList.remove('fu-underlap-body');
  const top=page.getBoundingClientRect().top;
  page.style.setProperty('--fu-overlap',Math.max(0,body.getBoundingClientRect().top-top)+'px');
  body.classList.add('fu-underlap-body');
  const island=body.querySelector(':scope > .fr-category-search')||preceding[0];
  page.style.setProperty('--fu-top-edge',Math.max(0,island.getBoundingClientRect().bottom-top)+'px');
}
function fitBottomIslands(page){
  const frame=page?.querySelector(':scope > .fr-section-form')||page;
  const island=frame?.querySelector(':scope > :is(.fr-bottom-nav,.fr-action-islands,.fr-filter-actions,.fr-floating-history,.fr-payment-tab-island,.fr-primary:not([hidden]))');
  if(!island||getComputedStyle(island).position!=='absolute')return;
  const scroll=frame.querySelector(':scope > :is(.np-body,.fr-operation-list,.fr-payment-actions-list,.fr-review-body), :scope > .fr-accounts-browser > .np-body');
  if(!scroll)return;
  const boundary=island.getBoundingClientRect().top;
  const overlap=scroll.getBoundingClientRect().bottom-boundary;
  if(overlap<=0)return;
  scroll.style.setProperty('--fu-bottom-clearance',Math.ceil(overlap+16)+'px');
  scroll.classList.add('fu-bottom-scroll');
}
function layoutScreen(){
  if(root.inert)return;
  for(const header of host.querySelectorAll('.fr-header')){
    const title=header.querySelector('.fr-title');
    if(!title)continue;
    const monthInfo=header.querySelector(':scope > .fr-month-info');
    if(monthInfo){
      const group=document.createElement('div');
      group.className='fu-title-group';
      title.before(group);
      group.append(title,monthInfo);
    }
    header.classList.add('fr-centered-header');
    const bounds=header.getBoundingClientRect();
    const back=header.querySelector('.fr-back')?.getBoundingClientRect();
    const actions=[...header.querySelectorAll(':scope > button:not(.fr-back,.fu-help-trigger)'),menuButton]
      .map(button=>button.getBoundingClientRect()).filter(rect=>rect.width>0&&rect.left>bounds.left+bounds.width/2);
    const left=back?.width?back.right+6:bounds.left+16;
    const right=Math.min(bounds.right-16,...actions.map(rect=>rect.left-6));
    header.style.setProperty('--fr-title-left',Math.max(0,left-bounds.left)+'px');
    header.style.setProperty('--fr-title-right',Math.max(0,bounds.right-right)+'px');
    const group=title.closest('.fu-title-group')||title;
    const center=bounds.left+bounds.width/2;
    const available=Math.max(0,right-left);
    const centered=Math.max(0,2*Math.min(center-left,right-center));
    const setWidth=width=>group.style.setProperty('--fr-title-max-width',width+'px');
    title.style.removeProperty('font-size');
    setWidth(available);
    const wordRange=document.createRange();
    const textNode=title.firstChild;
    const words=textNode?.nodeType===Node.TEXT_NODE?[...textNode.data.matchAll(/[^\s]+/gu)]:[];
    const longestWord=()=>{
      let max=0;
      for(const word of words){
        wordRange.setStart(textNode,word.index);
        wordRange.setEnd(textNode,word.index+word[0].length);
        max=Math.max(max,wordRange.getBoundingClientRect().width);
      }
      return max;
    };
    const originalSize=parseFloat(getComputedStyle(title).fontSize);
    const wordWidth=longestWord();
    if(wordWidth>title.clientWidth&&title.clientWidth){
      title.style.fontSize=Math.max(14,Math.floor(originalSize*(title.clientWidth-1)/wordWidth))+'px';
    }
    const lineHeight=parseFloat(getComputedStyle(title).lineHeight);
    const availableHeight=title.getBoundingClientRect().height;
    // Allow two centered lines before using the asymmetric space beside the controls.
    setWidth(centered);
    const width=centered>0&&longestWord()<=title.clientWidth+0.5&&title.getBoundingClientRect().height<=Math.max(availableHeight,2*lineHeight)+0.5
      ?centered:available;
    setWidth(width);
    const titleHeight=title.getBoundingClientRect().height;
    if(group!==title){
      const text=document.createRange();
      text.selectNodeContents(title);
      const longestLine=Math.max(0,...Array.from(text.getClientRects(),rect=>rect.width));
      const chrome=group.getBoundingClientRect().width-title.getBoundingClientRect().width;
      setWidth(Math.min(width,Math.ceil(longestLine+chrome+1)));
      if(title.getBoundingClientRect().height>titleHeight+0.5||longestWord()>title.clientWidth+0.5)setWidth(width);
    }
    const room=Math.max(0,available-group.getBoundingClientRect().width)/2;
    const offset=center-(left+right)/2;
    group.style.setProperty('--fr-title-offset',Math.max(-room,Math.min(room,offset))+'px');
    const wraps=titleHeight>lineHeight+1;
    header.classList.toggle('fu-title-wrap',wraps);
    header.style.setProperty('--fr-header-content-height',wraps?Math.max(96,Math.ceil(titleHeight+32))+'px':'80px');
  }
  const page=host.querySelector('.fr-payment-screen')||host.firstElementChild;
  floatListControls(page);
  fitBottomIslands(page);
  sections.layoutAccountPanel();
  screen.fitQuickCategories(host.querySelector('.fr-quick-categories'));
  host.querySelectorAll('.fu-money-field,.fr-amount-display output,[data-drawer-money]').forEach(fitEntryMoney);
  host.querySelectorAll('.fu-field input[placeholder]').forEach(fitFieldPlaceholder);
}
const rotation=bindPhoneRotation(root,restoring=>{
  layoutScreen();
  if(restoring)sections.layoutViewport();
});

function render(){
  const oldDrawer=host.querySelector('[data-plan-drawer]');
  if(oldDrawer&&currentDrawer)drawerStates.set(oldDrawer.dataset.drawerSurface,currentDrawer.snapshot());
  currentDrawer?.dispose();
  const oldMenu=host.querySelector('#fr-menu-panel');
  if(oldMenu)menuScroll=oldMenu.scrollTop;
  const tab=['home','operations','plan'].includes(route)?route:route==='section'&&['trend','summary'].includes(sections.page())?'summary':null;
  updateMenu(route,!!tab);
  root.dataset.route=route;
  let markup;
  switch(route){
    case 'home': markup=homeScreen(doc(),localDate(),demoMode);break;
    case 'plan': markup=planScreen(doc(),localDate(),planMonth,planOrder);break;
    case 'menu': markup=screen.menu(menuGroup,demoMode,demoMode);break;
    case 'help': markup='';break;
    case 'amount':
      markup=screen.keypad(draft.kind,buffer,validAmount(buffer),undefined,undefined,showQuickCategories()
        ?screen.quickExpenseFooter(screen.rankedCategories(doc(),draft.kind).slice(0,screen.quickCategoryLimit),validAmount(buffer),draft.categoryId)
        :undefined,draft.kind==='expense'&&!editing&&!previous?
          `<button type="button" class="fr-category-new" data-action="receipt-start" aria-label="Добавить фото чека">${screen.icon('receipt')}</button>`:'');
      break;
    case 'category':
      markup=screen.categoryPicker(doc(),{...draft,categoryId:pendingCategory},query,showCreate,categoryRoot,'operation',
        operationCategoryOrder(),expandedQuickCategories);
      break;
    case 'category-new':
      markup=screen.createCategoryScreen(categoryForm,doc().categories.filter(c=>c.type===draft.kind&&!c.parentId&&!c.archived&&!c.mergedInto));break;
    case 'date': markup=screen.calendar(draft.kind,calendar.getFullYear(),calendar.getMonth(),pendingDate,localDate());break;
    case 'credit-date': markup=screen.calendar(draft.kind,calendar.getFullYear(),calendar.getMonth(),pendingDate,localDate(),'Срок по выписке');break;
    case 'account':
      markup=screen.accounts(doc(),Object.fromEntries(doc().accounts.filter(isCredit).map(a=>[a.id,spendingRoom(doc(),a.id)])),accountChoice,draft.kind,{
        ...selectedAccountWarning(),primaryId:primaryAccount(doc())?.id,canCreate:false
      });break;
    case 'review': {
      markup=screen.review(doc(),draft,previous,isDirty(),error,busy,
        doc().accounts.some(a=>a.id===previous?.accountId&&a.archived),
        previous?.kind==='expense'&&!previous.cancelled&&!previous.referenceId&&refundRemaining(doc(),previous.id).some(x=>x.amount>0),
        isQuickOperation()?{today:localDate()}:null,previous?historyDisclosure(doc(),previous):'',reviewHints());
      break;
    }
    case 'receipt': markup=screen.receiptScreen(draft.receipt,receiptReadonly(),error,receiptVisit,busy,!!previous);break;
    case 'note': markup=screen.noteScreen(note,previous?.cancelled||doc().accounts.some(a=>a.id===previous?.accountId&&a.archived));break;
    case 'operations': markup=operationsScreen();break;
    case 'filters': markup=filterScreen();break;
    case 'filter-picker':
      markup=screen.heading('Категории')+
        `<div class="fr-payment-actions-search"><input type="search" data-filter-search aria-label="Поиск категории" placeholder="Поиск"
        value="${screen.esc(filterQuery)}"></div><div class="fr-payment-actions-list fr-filter-categories">
        <div class="fr-category-tile"><div class="fr-category-tile-head">${screen.categoryTileButton({name:'Все категории'},'data-filter-id=""',{selected:!pickedFilters.length})}</div></div>
        <div data-filter-results>${filterCategories()}</div></div>`+screen.primary('ОК','filter-category-save');
      break;
    case 'section': markup=sections.render();break;
    case 'unsaved': markup=screen.unsaved();break;
    case 'cancel': {
      const balance=ledger.fact().balances[previous.accountId]-previous.amount;
      const message=previous.accountId===null?'Операция перестанет учитываться в сводке.':previous.kind==='income'&&!previous.pending&&balance<0
        ? 'После отмены остаток на счёте станет отрицательным: '+screen.amountText(balance)+'.'
        : 'Остаток на счёте изменится.';
      markup=screen.heading('Отменить операцию?')+
      `<div class="fr-unsaved-content"><p class="fr-unsaved-message">${screen.esc(message)}</p><div class="fr-unsaved-actions"><button type="button" class="fr-primary fr-cancel-confirm" data-action="cancel-confirm" ${busy?'disabled':''}>Отменить операцию</button><button type="button" class="fr-unsaved-discard" data-action="back" ${busy?'disabled':''}>Оставить операцию</button></div><p role="alert">${screen.esc(error)}</p></div>`;break;
    }
  }
  const core=tab?'data-core="'+tab+'"':'';
  if(host.contains(menuButton))host.after(menuButton);
  host.innerHTML=`<section class="fr-screen" data-screen="${route}" ${core} ${route==='section'?'data-section-page':''}>${markup}${tab?bottomNav(tab):''}</section>`;
  for(const element of root.querySelectorAll('.fr-demo-strip,.fr-persistent-menu'))element.inert=false;
  const drawer=host.querySelector('[data-plan-drawer]');
  if(drawer)drawer.parentElement.append(menuButton);
  bindSimple(host);
  currentDrawer=bindPlanDrawer(drawer,drawerStates.get(drawer?.dataset.drawerSurface));
  bindBottomNav(host.querySelector('.fr-bottom-nav'),action,openPlanSettings);
  openHomeEntry=bindHomeEntry(host.querySelector('.fr-home-entry'),startHomeEntry);
  if(route==='help')openHelp('',false,host.firstElementChild,()=>move('menu'),layoutScreen);
  if(route==='section')sections.restore();
  layoutScreen();
  if(route==='section')sections.restoreScroll();
  if(route==='menu')host.querySelector('#fr-menu-panel').scrollTop=menuScroll;
  if(route==='category'){
    bindCategoryHold(host.firstElementChild);
    host.querySelector('[data-category-results]').scrollTop=categoryScroll;
    if(pendingCategory)focusChoice('category',pendingCategory);
  }
  if(route==='amount'&&showQuickCategories()&&draft.categoryId)focusVisibleChoice(host.querySelector('[data-action=quick-category][aria-pressed=true]'));
  if(route==='filter-picker'&&filterFocus!==undefined)focusVisibleChoice(host.querySelector(`[data-filter-id="${CSS.escape(filterFocus)}"]:not([data-filter-direct])`));
  if(route==='account'&&accountFocus!==undefined)focusChoice('account',accountChoice||'');
  if((route==='date'||route==='credit-date')&&dateFocus)focusChoice('date',pendingDate);
  guideScreen();
  rotation.rendered();
}

function focusChoice(key,value){focusVisibleChoice(host.querySelector(`[data-${key}="${CSS.escape(value)}"]`));}

function monthChange(delta){
  const date=route==='plan'?parseMonth(planMonth||localDate()):calendar;
  const next=new Date(date.getFullYear(),date.getMonth()+delta,15,12);
  if(next.getFullYear()<100||next.getFullYear()>9999)return;
  if(route==='plan')planMonth=String(next.getFullYear()).padStart(4,'0')+'-'+String(next.getMonth()+1).padStart(2,'0');
  else calendar=next;
  render();
  host.querySelector(`[data-month="${delta}"]`)?.focus({preventScroll:true});
}

function openFieldCalendar(trigger){
  if(host.querySelector('.fu-date-dialog'))return;
  const input=trigger.parentElement.querySelector('[data-date-value]');
  const {label,min,max}=input.dataset;
  const canReset=!input.hasAttribute('data-required');
  const today=localDate();
  let selected=input.value;
  let month=parseMonth(selected||today);
  const dialog=document.createElement('dialog');
  dialog.className='fu-date-dialog';
  dialog.setAttribute('aria-label',label);
  dialog.innerHTML=`<div class="fu-date-calendar" tabindex="-1" autofocus>
    <h2>${screen.esc(label)}</h2><div data-picker-grid></div>
    <div class="fu-date-actions">
      <button type="button" data-date-${canReset?'clear':'close'}>${canReset?'Сбросить':'Закрыть'}</button>
      <button type="button" class="fu-date-confirm" data-date-confirm aria-label="Готово">${screen.icon('check')}</button>
    </div></div>`;
  const grid=dialog.querySelector('[data-picker-grid]');
  const confirm=dialog.querySelector('[data-date-confirm]');
  function paint(){
    grid.innerHTML=screen.calendarGrid(month.getFullYear(),month.getMonth(),selected,today,{min,max});
    updateSelection();
  }
  function updateSelection(){
    confirm.disabled=!selected;
    for(const day of grid.querySelectorAll('[data-date]'))day.setAttribute('aria-pressed',String(day.dataset.date===selected));
  }
  function finish(value){
    trigger.setAttribute('aria-expanded','false');
    dialog.close();
    dialog.remove();
    if(value!==undefined&&value!==input.value){
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    const focus=trigger.isConnected?trigger:host.querySelector(`.fu-date-field:has(input[name="${CSS.escape(input.name)}"]) [data-date-open]`);
    focus?.focus({preventScroll:true});
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish();});
  dialog.addEventListener('click',event=>{
    event.stopPropagation();
    const button=event.target.closest('button');
    if(event.target===dialog||button?.hasAttribute('data-date-close'))return finish();
    if(!button||button.disabled)return;
    if(button.hasAttribute('data-date-clear'))return finish('');
    if(button.hasAttribute('data-date-confirm'))return finish(selected);
    if(button.dataset.date){
      selected=button.dataset.date;
      if(button.classList.contains('fr-calendar-today')&&
        (month.getFullYear()!==Number(selected.slice(0,4))||month.getMonth()+1!==Number(selected.slice(5,7)))){
        month=parseMonth(selected);
        paint();
        grid.querySelector('.fr-calendar-today').focus({preventScroll:true});
      }else {updateSelection();focusVisibleChoice(button);}
      return;
    }
    const delta=Number(button.dataset.month);
    if(!delta)return;
    const next=new Date(month.getFullYear(),month.getMonth()+delta,15,12);
    if(next.getFullYear()<100||next.getFullYear()>9999)return;
    month=next;
    paint();
    grid.querySelector(`[data-month="${delta}"]`)?.focus({preventScroll:true});
  });
  paint();
  host.append(dialog);
  trigger.setAttribute('aria-expanded','true');
  dialog.showModal();
  focusVisibleChoice(grid.querySelector('[data-date][aria-pressed=true]'));
}

host.addEventListener('click',event=>{
  if(busy)return;
  const dateTrigger=event.target.closest('[data-date-open]');
  if(dateTrigger)return openFieldCalendar(dateTrigger);
  if(route==='category'&&showCreate&&!event.target.closest('.fr-operation-create-menu,[data-action=category-create-menu],.fr-back'))
    return action('category-create-menu');
  const summary=event.target.closest('summary');
  if(summary&&route==='menu'){
    event.preventDefault();
    const group=summary.parentElement;
    menuGroup=group.open?null:group.dataset.menuGroup;
    host.querySelectorAll('details').forEach(detail=>{detail.open=detail.dataset.menuGroup===menuGroup;});
    return;
  }
  const label=event.target.closest('[data-full-name]');
  if(label&&label.scrollWidth>label.clientWidth&&!label.classList.contains('fr-full-name')){
    label.classList.add('fr-full-name');
    return;
  }
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  const data=button.dataset;
  if(data.help!==undefined)return openHelp(data.help,data.helpBrief!==undefined,null,null,null,null,button);
  if(data.filterId!==undefined){
    const id=data.filterId;
    filterFocus=id;
    const affected=button.hasAttribute('data-filter-direct')?[id]:filterFamily(id);
    const remove=affected.every(value=>pickedFilters.includes(value));
    pickedFilters=!id?[]:remove?pickedFilters.filter(value=>!affected.includes(value)):[...new Set([...pickedFilters,...affected])];
    for(const choice of host.querySelectorAll('[data-filter-id]')){
      const selected=filterState(choice.dataset.filterId,choice.hasAttribute('data-filter-direct'));
      choice.setAttribute('aria-pressed',String(selected));
    }
    return focusVisibleChoice(button);
  }
  if(route==='home'&&data.entry)return openHomeEntry?.(data.entry);
  if(data.sectionAction)return sections.action(data.sectionAction,data.id);
  if(data.action)return action(data.action,data.id);
  if(data.edit)return edit(data.edit);
  if(data.key)return enterKey(data.key);
  if(data.quickFold){
    const open=button.getAttribute('aria-expanded')!=='true';
    button.setAttribute('aria-expanded',String(open));
    button.closest('.fr-category-tile').querySelector('.fr-category-tile-children').hidden=!open;
    const expanded=route==='section'?sections.expandedCategories():route==='filter-picker'?expandedFilterCategories:expandedQuickCategories;
    if(open)expanded.add(data.quickFold);
    else expanded.delete(data.quickFold);
    focusVisibleChoice(button);
    return;
  }
  if(data.category){pendingCategory=data.category;return selectedCategory(data.category);}
  if(data.parent){
    categoryForm.parentId=data.parent;
    render();
    return host.querySelector('[data-name]')?.focus({preventScroll:true});
  }
  if(data.month)return monthChange(Number(data.month));
  if(data.date){
    pendingDate=data.date;dateFocus=data.date;return render();
  }
  if(data.account!==undefined&&route==='account'){
    const id=data.account||null;
    if(id&&!doc().accounts.some(a=>a.id===id&&!a.archived&&(draft.kind!=='income'||a.financeType!=='credit')))return;
    accountChoice=id;accountFocus=data.account;
    return selectedAccountWarning().shortfall?render():chooseAccount(id);
  }
  if(data.operation)return selectRecord(data.operation);
});
function syncDateDisplay(event){
  const input=event.target;
  if(!input.matches('[data-date-value]'))return;
  const trigger=input.parentElement.querySelector('[data-date-open]');
  const label=input.dataset.label;
  const text=dateFieldText(input.value,label);
  trigger.querySelector('[data-date-display]').textContent=text;
  trigger.setAttribute('aria-label',input.value?label+' '+text:label);
  trigger.removeAttribute('aria-invalid');
}
host.addEventListener('input',syncDateDisplay);
host.addEventListener('change',syncDateDisplay);
let receiptVisit=null;
const receiptReadonly=()=>!!previous?.cancelled||doc().accounts.some(a=>a.id===previous?.accountId&&a.archived);
host.addEventListener('change',async event=>{
  const picker=event.target;
  if(busy||route!=='receipt'||!picker.matches('[data-receipt-file]')||!picker.files.length||receiptReadonly())return;
  const visit=receiptVisit;
  if(!visit||visit.loading)return;
  const file=picker.files[0];
  const attempt=Symbol();
  visit.attempt=attempt;
  const isCurrent=()=>receiptVisit===visit&&visit.attempt===attempt&&route==='receipt';
  visit.loading=true;
  error='';
  render();
  let prepared;
  try {
    prepared=await prepareReceipt(file);
    if(isCurrent())Object.assign(visit,{preview:prepared.photo});
  }catch(cause){
    if(isCurrent())error=cause.message;
  }finally{
    visit.loading=false;
    if(isCurrent())render();
  }
});
host.addEventListener('input',event=>{
  const input=event.target;
  if(input.hasAttribute('data-search-category')){
    query=input.value;
    host.querySelector('[data-category-results]').innerHTML=screen.categoryRows(doc(),draft.kind,pendingCategory,query,categoryRoot,'operation',operationCategoryOrder(),expandedQuickCategories);
  }
  if(input.hasAttribute('data-search-operation')){
    operationQuery=input.value;
    host.querySelector('[data-operation-results]').innerHTML=operationResults();
  }
  if(route==='filters'&&input.name){
    pendingFilters[input.name]=input.value;
    if(input.name==='kind'){
      if(input.value)pendingFilters.categories=(pendingFilters.categories||[]).filter(id=>doc().categories.some(c=>c.id===id&&c.type===input.value));
      render();host.querySelector('[data-select-trigger=kind]').focus({preventScroll:true});
    }
  }
  if(input.matches('[data-filter-search]')){
    filterQuery=input.value;
    host.querySelector('[data-filter-results]').innerHTML=filterCategories();
  }
  if(input.hasAttribute('data-name')){
    categoryForm.name=input.value;
    if(input.value.trim())markMissingField(input,false);
  }
  if(input.matches('.fr-note-textarea')){
    note=input.value;
    const count=host.querySelector('.fr-note-count');
    count.textContent=note.length+' / 500';
    count.classList.toggle('fr-over-limit',note.length>500);
    host.querySelector('[data-action=accept-note]').disabled=note.length>500;
  }
});
menuButton.onclick=()=>{
  if(route==='menu')return closeMenu();
  menuParent=route;
  menuParentScroll=listNode()?.scrollTop||0;
  if(route==='section'){
    const parent=sectionParent,scroll=sectionScroll;
    const restore=sections.suspendNavigation();
    restoreMenuSection=()=>{
      sectionParent=parent;
      sectionScroll=scroll;
      restore();
    };
  }
  move('menu');
};
root.addEventListener('click',event=>{
  if(event.target.closest('.fr-plan-drawer'))return;
  if(event.target.closest('.fr-bottom-nav'))return;
  if(event.target.closest('dialog'))return;
  if(currentDrawer?.close()){
    event.preventDefault();
    event.stopPropagation();
  }
},{capture:true});
root.addEventListener('pointerdown',event=>{
  if(route==='menu'&&!event.target.closest('.fr-menu-list,.fr-persistent-menu,.fr-back,.fr-update-banner'))closeMenu();
});
let touchStart=null;
host.addEventListener('touchstart',event=>{
  touchStart=route==='menu'&&event.touches.length===1?event.touches[0]:null;
},{passive:true});
host.addEventListener('touchend',event=>{
  if(touchStart&&route==='menu'){
    const end=event.changedTouches[0];
    if(end&&end.clientX-touchStart.clientX>60&&end.clientX-touchStart.clientX>Math.abs(end.clientY-touchStart.clientY)*1.5)closeMenu();
  }
  touchStart=null;
},{passive:false});

document.addEventListener('pointerdown',()=>document.documentElement.removeAttribute('data-finrate-keyboard'),{capture:true});
document.addEventListener('keydown',event=>{
  if(event.key==='Tab')document.documentElement.setAttribute('data-finrate-keyboard','');
  if(root.inert){if(event.key==='Escape')event.preventDefault();return;}
  if(!doc())return;
  if(event.key==='Escape'){if(document.querySelector('dialog[open]'))return;event.preventDefault();if(!currentDrawer?.close())back();return;}
  if(!['amount','section'].includes(route)||!host.querySelector('.fr-keypad')||event.metaKey||event.ctrlKey||event.altKey||event.target.matches('input,textarea'))return;
  if(/^\d$/.test(event.key)||[',','.','Backspace'].includes(event.key)){
    event.preventDefault();enterKey(event.key==='Backspace'?'backspace':event.key==='.'?',':event.key);
  }
});
ledger.boot().then(()=>{
  render();
  document.getElementById("startup")?.remove();
  bindUpdate(root,apply=>{
    if(busy||sections.busy()||route==='unsaved')return;
    const activeDraft=draft&&(isDirty()||route==='amount'&&buffer!==draft.amount||
      route==='note'&&note!==draft.note||route==='category-new'&&categoryForm.name!==categoryForm.initial);
    if(activeDraft||sections.dirty())getLeave(apply);
    else apply();
  });
}).catch(()=>{
  document.getElementById('startup')?.remove();
  host.innerHTML='<p class="fr-body" role="alert">Тестовое хранилище недоступно. Откройте приложение в обычной вкладке Safari и обновите страницу.</p>';
});

host.addEventListener('click',event=>{
 const button=event.target.closest('[data-amount-tip]');
 if(!button)return;
 const dialog=document.createElement('dialog');
 dialog.className='fr-info-dialog';
 dialog.innerHTML='<div class="fr-info-panel"><strong>О сумме</strong><p></p><button class="fr-primary" data-tip-ok>Понятно</button></div>';
 dialog.querySelector('p').textContent=button.dataset.amountTip;
 host.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 showTip(dialog,button,placeHelp,flyHelp);
});

