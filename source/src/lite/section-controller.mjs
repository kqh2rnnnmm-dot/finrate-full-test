import {cardRows} from './card-plan.mjs';
import {trendScreen} from './experience.mjs';
import {animatePopover,closeAnimatedDialog,focusVisibleChoice,markMissingField,openValidationSheet,showCategoryActions} from '../popovers.mjs';
import {editAmount,normalizedAmount,validAmount,readEntryMoney,formatEntryMoney,fitEntryMoney} from '../amount-pad.mjs';
import * as ledger from '../ledger.mjs';
import {topics} from './first-use-help.mjs';
import * as ui from './sections.mjs';
import {heading, esc, amountText, capitalizeMonth, dateText, monthText, recentOperationRows, operationRows, categoryTileButton, categoryTiles, parentCategoryTiles, categoryPicker, categoryRows, accountMark, accountType, accountFieldContents, categoryLabel, keypad, enteredMoney, icon, unsaved, accountChoices, withoutAccount, calendarDays} from './screens.mjs';
import {addAccount, addCategory, archive, money, rename, uid, fail, postings, addSafe, totals} from '../engine/model.mjs';
import {saveOperation, cancelOperation, localDate, refundRemaining} from '../engine/operations.mjs';
import {reconcileAccount, restoreAccount, categoryAction, deleteAccount, deleteCategory, setAccountPolicy, transferPreview} from '../engine/block02.mjs';
import {creditSummary, creditLedger, isCredit, setStatement, spendingRoom} from '../engine/credit.mjs';
import * as budget from '../engine/month-budget.mjs';
import * as income from '../engine/planning.mjs';
import * as payments from '../engine/scheduled-payments.mjs';
import {RECURRENCES,daysInScheduleMonth} from '../engine/recurring-income.mjs';

const doc = ledger.document;
const date = localDate;
const todayMonth = () => date().slice(0,7);
const categoryTypes=[['expense','Расходы'],['savings','Накопления'],['income','Доходы']];
const blank = ['', 'Выбрать'];
const scheduleTitles={weekly:'Дни недели',monthly:'Числа месяца',yearly:'Месяц и число'};
const scheduleWeekdays=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const fullWeekdays=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const scheduleMonth=(month,format='long')=>new Intl.DateTimeFormat('ru-RU',{month:format,timeZone:'UTC'}).format(new Date(Date.UTC(2000,month-1,1)));
const scheduleList=(repeat,days,month)=>{
  if(repeat==='weekly')return days.map(day=>scheduleWeekdays[day]).join(', ');
  if(repeat==='yearly')return days.join(', ')+' '+scheduleMonth(month);
  return days.join(', ');
};
const number = (key,label,required=true) => ({key,label,type:'money',required,placeholder:label});
const text = (key,label) => ({key,label});
const day = (key,label,required=true) => ({key,label,type:'date',required});
const choices = (key,label,options,required=true) => ({key,label,options,required});
const check = (key,label) => ({key,label,type:'checkbox',required:false});
const accountName = id => doc().accounts.find(a=>a.id===id)?.name || '';
const currentAccount = id => doc().accounts.find(a=>a.id===id);
const currentCategory = id => doc().categories.find(c=>c.id===id);
const categoryName = id => {
  const {name,parent} = categoryLabel(doc(),id);
  return parent ? parent+' / '+name : name;
};
const accountOptions = predicate => [blank,...doc().accounts.filter(a=>!a.archived && (!predicate || predicate(a)))
  .map(a=>[a.id,a.name,accountType(a)])];
const paymentFields=()=>[number('amount','Сумма оплаты'),day('date','Дата оплаты'),
  ...(doc().accounts.some(a=>isCredit(a)&&!a.archived)?[choices('accountId','Способ оплаты',[['ordinary','Обычный расход'],...accountOptions(isCredit).slice(1)])]:[]),
  day('creditDueDate','Срок по выписке')];
const categoryField = kind => ({key:'categoryId',label:'Категория',type:'category-picker',kind,options:categoryOptions(kind)});
const categoryOptions = kind => doc().categories.filter(c=>c.type===kind&&!c.archived&&!c.mergedInto)
  .map(c=>[c.id,categoryName(c.id)]);
const numeric = n => n === undefined ? '' : String(n/100);
const asAmount = value => {
  const n = money(value);
  if (n <= 0 || n > 99999999999) fail('AMOUNT');
  return n;
};
const percent = value => {
  const plain = value.trim().replace(',','.');
  if (plain === '') return 0;
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(plain) || Number(plain)>100) fail('MONTH_PERCENT_TOTAL');
  return Math.round(Number(plain)*100);
};
const amountEntry = (id,kind,v,categoryId=v.categoryId,previous) => {
  const amount = asAmount(v.amount);
  if(currentCategory(categoryId)?.deletedAt&&!previous?.allocations.some(part=>part.categoryId===categoryId))categoryId=null;
  return {id,kind,amount,date:v.date,accountId:v.accountId,allocations:[{categoryId,amount}]};
};
const list = (title,content,side='',top='') => heading(title,'',side)+top+ui.body(content);
const errors = {
  NAME_EXISTS:'Такое название уже есть.', AMOUNT:'Проверьте сумму.', INSUFFICIENT_FUNDS:'На счёте недостаточно средств.',
  NONZERO_ACCOUNT:'Для архива нужен нулевой остаток.', LAST_ACCOUNT:'Должен остаться хотя бы один счёт.',
  CREDIT_OVERPAY:'Погашение превышает долг по карте.', CREDIT_LIMIT:'Превышен кредитный лимит.', CREDIT_DUE:'Укажите срок погашения.', CREDIT_SETTINGS:'Проверьте лимит и правила погашения.',
  MONTH_AVAILABLE:'Для назначения не хватает доступных средств.', MONTH_PERCENT_TOTAL:'Сумма долей должна быть не больше 100%.',
  STALE:'Данные изменились в другой вкладке. Откройте приложение заново.', EDIT_STALE:'Запись изменилась. Откройте её заново.',
  PAYMENT_AMOUNT:'Проверьте сумму и выберите частичную или полную оплату.',
  REFUND_LINKED:'Сначала отмените возврат, связанный с этой оплатой.',
  PAYMENT_DATE:'Проверьте дату оплаты.', PAYMENT_LINK:'Сумма или категория противоречит связанной оплате.',
  CONFIRM:'Введите указанную фразу подтверждения.',
  BACKUP_MISMATCH:'Копия не соответствует текущим данным. Сохраните новую копию.',
  DECRYPT:'Не удалось открыть копию. Проверьте пароль.',
  PASSWORD:'Пароль копии должен содержать от 12 до 1024 символов.',
  REFUND:'Проверьте дату и оставшуюся сумму возврата.',
  PLAN_LINK:'Этот доход уже распределён по ожиданиям или ожидание закрыто.'
};

export function createSections(host, {redraw, exit, startOperation, openOperation, help}) {
  let stack = [];
  let busy = false;
  const state = () => stack.at(-1);
  const expandedCategories=()=>{
    const s=state();
    return s.expandedTiles??=new Set();
  };
  const choiceControl=(action,id)=>host.querySelector(
    `[data-section-action="${CSS.escape(action)}"][data-id="${CSS.escape(id)}"],[data-section-action="${CSS.escape(action)}"]:not([data-id])`);
  const scroll = () => host.querySelector('[data-section-scroll], .fr-operation-list');
  const remember = () => {
    if (!state()) return;
    state().scroll = scroll()?.scrollTop || 0;
    const chart=host.querySelector('.fr-trend-chart');
    if(chart?.clientWidth){
      state().trendOffset=(chart.scrollWidth-chart.clientWidth-chart.scrollLeft)/chart.clientWidth;
    }
  };
  const used = key => {
    const d=doc();
    switch(key){
      case 'accounts': return d.accounts.some(a=>!a.deletedAt);
      case 'credit': return d.accounts.some(a=>!a.deletedAt&&isCredit(a));
      case 'income-plans': return !!d.planning?.incomes.length;
      case 'payments': return !!d.payments?.plans.length;
      case 'savings': return budget.savings(d).length>0;
      case 'distribution': return !!(d.monthBudget?.rates.length||Object.keys(d.monthBudget?.monthShares||{}).length);
      case 'transfer': return d.operations.some(o=>o.kind==='transfer');
      case 'categories': return d.events.some(e=>e.action?.startsWith('category.'));
      case 'data-management':
        try{return localStorage.getItem(ledger.dataUsedKey)==='1';}catch{return false;}
      default: return d.operations.length>0;
    }
  };
  const canTransfer=()=>doc().accounts.filter(a=>!a.archived&&!isCredit(a)).length>=2;
  const helpLink=key=>'<button type="button" class="fu-help-link" data-help="'+key+'"><span class="fr-press-label">Как это работает</span></button>';
  function intro(key,next,label,{detail='',month=''}={}) {
    const topic=topics[key], topicKey=key==='distribution-offer'?'distribution':key;
    const first=!used(topicKey);
    return heading(topic.title)+ui.body((month?ui.monthControl(month):'')+
      ui.panel('<div class="fu-intro"><p>'+esc(first?topic.summary:topic.empty||topic.summary)+'</p>'+
      (detail?'<p>'+esc(detail)+'</p>':'')+(first?helpLink(topicKey):'')+'</div>'))+
      bottom(actionIsland(label,next)+ui.actionButton('Позже','intro-later',key));
  }
  function enter(page, props={}) {
    remember();
    stack.push({page,scroll:0,error:'',...props});
    redraw();
  }
  function pop() {
    const closed=stack.pop();
    if(closed?.download)URL.revokeObjectURL(closed.download);
    if (closed?.returnTo) return closed.returnTo();
    if (stack.length) redraw();
    else exit();
  }
  function dirty(s) {
    if (s.page==='transfer-amount') return s.buffer!==s.initial;
    if (s.page==='form') return JSON.stringify(s.values)!==s.initial||s.repayMonth!==s.initialRepayMonth||s.openingDebtCount!==s.initialOpeningDebtCount;
    if (s.page==='batch-review') return s.items.some(item=>item.reviewed);
    if (s.page==='transfer-accounts') return JSON.stringify(s.draft)!==s.initial;
    if (['distribution','share-detail'].includes(s.page)) return JSON.stringify(s.values)!==s.initial;
    return false;
  }
  async function toggleSummarySavings(){
    const dialog=host.querySelector('.fr-info-dialog[open]');
    const control=dialog?.querySelector('[role=switch]');
    if(!control||control.getAttribute('aria-busy')==='true')return;
    const include=control.getAttribute('aria-checked')==='true';
    control.setAttribute('aria-busy','true');
    try {
      await ledger.mutate('budget.savings-visibility',d=>budget.setBudgetPreference(d,'excludeSavings',include));
      control.setAttribute('aria-checked',String(!include));
      dialog.querySelector('[role=status]').textContent='';
    } catch {
      dialog.querySelector('[role=status]').textContent='Не удалось сохранить настройку.';
    } finally {
      control.removeAttribute('aria-busy');
    }
  }
  function back() {
    if(state().page==='form-categories'&&state().showCreate)return action('form-category-menu');
    if (busy) return;
    if(state().accountPanel)return action('account-panel-close');
    if (dirty(state())) enter('discard');
    else pop();
  }
  function form(title,fields,defaults,save,options={}) {
    const values = Object.fromEntries(fields.map(f=>[f.key, defaults[f.key] ?? (f.type==='checkbox'?false:'')]));
    enter('form',{title,fields,values,save,initial:JSON.stringify(values),...options});
    if(fields.length===1&&!fields[0].type){
      host.querySelector('[data-section-form] input[type=text]')?.focus({preventScroll:true});
    }
  }
  async function commit(action,fn,done=pop,apply=ledger.mutate) {
    if (busy) return;
    remember();
    const current = state();
    busy = true;
    current.error = '';
    redraw();
    try {
      await apply(action,fn);
      busy = false;
      done();
    } catch (error) {
      busy = false;
      current.error = errors[error.code] || 'Не удалось сохранить. Проверьте введённые данные.';
      redraw();
    }
  }
  const confirm = (title,message,submitLabel,action,fn,done,{danger=false,cancellable=false}={}) =>
    enter('confirm',{title,message,submitLabel,action,fn,done,danger,cancellable});
  const removeEntity = (title,message,submitLabel,action,fn,done=()=>{stack.pop();pop();}) =>
    confirm(title,message,submitLabel,action,fn,done,{danger:true,cancellable:true});
  const monthLabel=month=>monthText(new Date(month+'-15T12:00:00'));
  const backupPassword={key:'password',label:'Пароль копии',type:'password',maxlength:1024};
  const backupFile={key:'backup',label:'Файл резервной копии',type:'file'};
  const quickClear={categories:true,accounts:true,plans:false,payments:'remove'};
  function dataTask(fn,done){
    return commit('data.management',null,done,fn);
  }
  function reviewReset(options){
    enter('reset-review',{options,expected:doc()});
  }
  function consequences(options){
    if(!options)return 'Будут удалены операции, категории, планы, платежи и настройки. Вернутся стартовые категории.';
    const categories=options.categories?'Категории сохранятся.':'Категории будут удалены.';
    const accounts=options.accounts?'Карточки счетов сохранятся. Остатки и долги обнулятся.':'Счета будут удалены.';
    const plans=options.plans?'Планы доходов сохранятся.':'Планы доходов будут удалены.';
    const payments={keep:'Настройки платежей сохранятся.',names:'Сохранятся только названия платежей. Суммы и расписания будут удалены.',remove:'Платежи будут удалены.'}[options.payments];
    return ['Операции, история, черновики, накопления и распределение будут удалены.',categories,plans,payments].join(' ');
  }

  const editBase = op => ({editId:op.id,editBase:JSON.stringify(op)});

  const monthShares = month => Object.fromEntries(budget.expenseCategories(doc())
    .map(c=>[c.id,String(budget.rateAt(doc(),c.id,month)/100 || '')]));
  const sharePercentFormat=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});

  function openShare(id,selectedMonth) {
    const parent = state();
    const parentDraft = parent?.page==='distribution';
    const fromCategoryMonth = parent?.page==='summary-category';
    const month = selectedMonth||parent?.month||todayMonth();
    const values = parentDraft ? {...parent.values} : monthShares(month);
    enter(id?'share-detail':'distribution',{
      single:id,title:id?currentCategory(id).name:'Распределение доходов',values,initial:JSON.stringify(values),month,parentDraft,
      fromCategoryMonth,period:monthLabel(month)
    });
  }
  function changeShareMonth(s,month) {
    s.values=monthShares(month);
    s.initial=JSON.stringify(s.values);
    s.month=month;
    s.scroll=0;
    s.error='';
    redraw();
  }
  function shares(s) {
    return Object.fromEntries(Object.entries(s.values).map(([id,value])=>[id,percent(String(value))]));
  }
  function shareBounds(s,parsed,distribution,id,total){
    const minimum=s.minimums.byCategory.get(id)?.amount||0;
    const min=budget.minimumShare(s.plan,minimum);
    const current=parsed[id]||0;
    const amount=distribution.amounts.get(id)||0;
    const room=amount+distribution.free;
    // Find the highest manual rate whose rounded-down amount fits the exact remaining kopecks.
    const maxForAmount=s.plan?Number(((BigInt(Math.min(room,s.plan))+1n)*10000n-1n)/BigInt(s.plan)):0;
    const max=Math.max(min,current,Math.min(10000-total+current,maxForAmount,10000));
    return {min,max,current,amount,locked:!s.plan||minimum>s.plan};
  }
  function sharePercent(amount,plan){
    if(!plan)return '—';
    const rounded=Number((BigInt(amount)*10000n+BigInt(plan)/2n)/BigInt(plan))/100;
    return sharePercentFormat.format(rounded)+'%';
  }
  function updateShare(s) {
    const parsed=shares(s), total=Object.values(parsed).reduce(addSafe,0);
    const distribution=budget.distributionAmounts(s.plan,s.minimums,parsed);
    const {allocated,free,incomeGap,allocationGap}=distribution;
    host.querySelector('[data-share-total-label]').textContent=allocationGap?'Нужно на все категории':'Распределено по категориям';
    host.querySelector('[data-share-total]').textContent=allocationGap?amountText(allocated):sharePercent(allocated,s.plan);
    host.querySelector('[data-share-free-amount]').textContent=amountText(free);
    const progress=host.querySelector('[data-share-progress]');
    if(progress){
      const assigned=Math.min(allocated,s.plan);
      progress.firstElementChild.style.width=(assigned/s.plan*100)+'%';
      progress.setAttribute('aria-label','Распределено '+amountText(assigned)+' из '+amountText(s.plan));
    }
    host.querySelector('[data-share-error]').textContent=incomeGap?'На обязательные платежи не хватает '+amountText(incomeGap):
      allocationGap?'Нужно перераспределить '+amountText(allocationGap):'';
    host.querySelector('[data-action=section-save-share]').disabled=busy||!s.plan||total>10000;
    host.querySelectorAll('[data-share-input]').forEach(input=>{
      const bounds=shareBounds(s,parsed,distribution,input.dataset.id,total);
      const value=Math.max(bounds.min,bounds.current)/100;
      const panel=input.closest('.fr-share-panel');
      const slider=panel.querySelector('[data-share-slider]');
      slider.min=bounds.min/100;
      slider.max=bounds.max/100;
      slider.step=bounds.min%100||bounds.max%100||bounds.current%100?'0.01':'1';
      slider.value=value;
      const span=bounds.max-bounds.min;
      slider.style.setProperty('--fr-range-progress', (span?(value*100-bounds.min)/span*100:0)+'%');
      slider.setAttribute('aria-valuetext',sharePercent(bounds.amount,s.plan)+' · '+amountText(bounds.amount));
      slider.disabled=bounds.locked||bounds.min===bounds.max;
      input.disabled=bounds.locked;
      if(input!==document.activeElement)input.value=bounds.locked?'—':String(value).replace('.',',');
      panel.querySelector('[data-share-amount]').textContent=amountText(bounds.amount);
      const required=s.minimums.byCategory.get(input.dataset.id)?.amount||0;
      const manual=panel.querySelector('[data-share-extra]');
      if(manual)manual.textContent=bounds.amount>required?'Сверх минимума · '+amountText(bounds.amount-required):'';
    });
  }
  function saveShare(s) {
    let values;
    try {values=shares(s);} catch {return;}
    if (Object.values(values).reduce((a,b)=>a+b,0)>10000) return;
    if (s.parentDraft) {
      stack.at(-2).values[s.single] = s.values[s.single];
      return pop();
    }
    enter('share-scope',{owner:s,values,scope:s.single?undefined:'future'});
  }
  function applyShareScope(s,scope){
    const owner=s.owner;
    return commit('budget.shares',d=>{
      const changes=owner.single?{[owner.single]:s.values[owner.single]}:s.values;
      const overview=budget.monthlyOverview(d,owner.month);
      const baseline=Object.fromEntries(budget.expenseCategories(d).map(c=>[c.id,budget.rateAt(d,c.id,owner.month)]));
      const next=Object.fromEntries(Object.keys(baseline).map(id=>[id,changes[id]??baseline[id]]));
      const amounts=rates=>budget.distributionAmounts(overview.expected,overview.paymentMinimums,rates);
      if(amounts(next).allocated>Math.max(overview.expected,amounts(baseline).allocated))fail('MONTH_PERCENT_TOTAL');
      budget.saveMonthShares(d,owner.month,changes);
      if(scope==='future'){
        const month=budget.nextBudgetMonth(owner.month);
        budget.saveShares(d,month,changes);
      }
    },()=>{
      stack.pop(); // Scope picker
      if(stack.at(-2)?.page==='distribution-offer'){
        stack.pop(); // Distribution editor
        stack.at(-2).month=owner.month;
      }
      pop();
    });
  }

  function finishCategoryCreation(kind,parentId) {
    if(['category-type-picker','category-parent'].includes(stack.at(-2)?.page)){
      stack.pop();
      const categories=stack.at(-2);
      categories.tab=kind;
      categories.query='';
      if(parentId)categories.expandedTiles=new Set([parentId]);
    }
    pop();
  }

  function categoryForm(parentId=null,kind=state().tab,category=null) {
    const id = category?.id || uid();
    form(category?'Название':parentId?'Новая подкатегория':'Новая категория',[text('name','Название')],
      {name:category?.name || (parentId?'':state().query||'')}, (v)=>commit(category?'category.rename':'category.add',
        d=>category?categoryAction(d,id,'rename',{name:v.name.trim()}):addCategory(d,{id,name:v.name.trim(),type:kind,parentId}),
        ()=>finishCategoryCreation(kind,parentId)));
  }
  function readOpeningDebts(values,count) {
    return Array.from({length:count},(_,i)=>{
      const amount=values['debtAmount'+i],due=values['debtDue'+i];
      if(!amount&&!due)return null;
      if(!amount||!due)fail('CREDIT_DUE');
      return {amount:asAmount(amount),due};
    }).filter(Boolean);
  }
  function readOpeningDebtsForPreview(values,count) {
    return Array.from({length:count},(_,i)=>{
      const value=values['debtAmount'+i];
      const decimal=(value||'').replace('.',',');
      return validAmount(decimal)?money(normalizedAmount(decimal)):0;
    }).reduce((sum,amount)=>sum+amount,0);
  }
  function openingDebtFields(count) {
    return Array.from({length:count},(_,i)=>[number('debtAmount'+i,'Сумма долга '+(i+1),false),
      day('debtDue'+i,'Погасить до',false)]).flat();
  }
  function openingDebtForm(a) {
    const opening=a.credit.openingLots||(a.opening<0?[{amount:-a.opening,due:''}]:[]);
    const count=Math.max(opening.length,1);
    const defaults=Object.fromEntries(opening.flatMap((lot,i)=>[['debtAmount'+i,numeric(lot.amount)],['debtDue'+i,lot.due]]));
    form('Долги при настройке',openingDebtFields(count),defaults,v=>commit('account.opening-debt',d=>{
      const original=d.accounts.find(x=>x.id===a.id);
      const openingLots=readOpeningDebts(v,state().openingDebtCount);
      const debt=openingLots.reduce((sum,lot)=>addSafe(sum,lot.amount),0);
      if(debt>original.credit.limit)fail('CREDIT_LIMIT');
      d.accountEdits.push({id:uid(),at:new Date().toISOString(),accountId:a.id,before:structuredClone(original)});
      const openingOwn=original.credit.openingOwn??Math.max(0,original.opening);
      original.opening=openingOwn-debt;
      original.credit={...original.credit,openingLots,openingOwn};
    }),{openingDebtCount:count,initialOpeningDebtCount:count});
  }
  function newAccount(options={}) {
    const id = uid();
    const kinds=[['bank','Безнал'],['cash','Наличные']];
    if(options.operationKind!=='income')kinds.push(['credit','Кредитная карта']);
    form(options.selectedType==='credit'?'Кредитная карта':'Новый счёт',[
      ...(options.selectedType?[]:[choices('kind','Тип счёта',kinds)]),
      text('name',options.selectedType==='credit'?'Название карты':'Название счёта'),{...number('opening','Фактический остаток',false),placeholder:'Сколько на счёте сейчас'},number('limit','Кредитный лимит',false),
      choices('mode','Беспроцентный период',[['months','До конца месяца'],['days','Дней после покупки'],['statement','По выписке']]),
      {key:'days',label:'Количество дней',type:'integer',required:true},
      choices('months','Количество месяцев',['1 месяц','2 месяца','3 месяца','4 месяца','5 месяцев'].map((label,i)=>[String(i+1),label]))
    ],{kind:options.selectedType||'bank',mode:'months',months:'3'},v=>commit('account.add',d=>{
      const kind=options.selectedType||v.kind;
      const credit = kind==='credit';
      const entered=!credit&&v.opening?money(v.opening):0;
      const lots=credit?readOpeningDebts(v,state().openingDebtCount):[];
      const opening=lots.length?-lots.reduce((sum,lot)=>addSafe(sum,lot.amount),0):entered;
      const openingLots=lots.length?lots:null;
      addAccount(d,{id,name:v.name,kind:credit?'bank':kind,financeType:credit?'credit':'debit',opening,
        ...(credit?{credit:{limit:asAmount(v.limit),grace:grace(v),...(openingLots?{openingLots}:{})}}:{})});
    },()=>{
      if(options.created){stack.pop();return options.created(id);}
      stack.pop();
      if(state()?.page==='account-type')stack.pop();

      enter('account',{id});
    }),{dynamic:'account',selectedType:options.selectedType,returnTo:options.exit,openingDebtCount:1,initialOpeningDebtCount:1,
      submitLabel:options.operationKind?'Создать счёт':undefined});
  }
  function grace(v) {
    if (v.mode==='statement') return {mode:v.mode};
    if(v.mode==='months'&&!/^[1-5]$/.test(v.months))fail('CREDIT_DUE');
    const value = Number(v.days);
    return v.mode==='days' ? {mode:v.mode,days:value} : {mode:'months',months:Number(v.months)};
  }
  function creditSettings(a) {
    form('Условия кредитной карты',[
      number('limit','Кредитный лимит'),
      choices('mode','Беспроцентный период',[['months','До конца месяца'],['days','Дней после покупки'],['statement','По выписке']]),
      {key:'days',label:'Количество дней',type:'integer',required:true},
      choices('months','Количество месяцев',['1 месяц','2 месяца','3 месяца','4 месяца','5 месяцев'].map((label,i)=>[String(i+1),label]))
    ],{limit:numeric(a.credit.limit),mode:a.credit.grace.mode,days:String(a.credit.grace.days||''),months:String(a.credit.grace.months||1)},
    v=>commit('account.credit-settings',d=>setAccountPolicy(d,a.id,{
      financeType:'credit',credit:{...a.credit,limit:asAmount(v.limit),grace:grace(v)}
    })),{dynamic:'credit-settings'});
  }
  function repaymentOptions(d,id,asOf) {
    const credit=creditSummary(d,id,asOf,creditLedger({...d,operations:d.operations.filter(o=>o.date<=asOf)}));
    const months=new Map();
    for(const lot of credit.lots){
      const month=lot.due?.slice(0,7);
      if(month&&month<=asOf.slice(0,7))months.set(month,addSafe(months.get(month)||0,lot.amount));
    }
    return {credit,months:new Map([...months].sort())};
  }
  function repayCard(id,operation=null) {
    const base=d=>operation?{...d,operations:d.operations.filter(o=>o.id!==operation.id)}:d;
    const options=v=>{
      const d=base(doc()), current=v.date||date();
      const {credit,months}=repaymentOptions(d,id,current);
      const sources=[['ordinary','Свои деньги']];
      const linked=d.accounts.find(a=>a.id===operation?.accountId&&!isCredit(a));
      if(linked)sources.push([linked.id,linked.name]);
      if(credit.own>0||operation?.accountId===id)sources.push([id,'Свои деньги на карте ('+amountText(credit.own)+')','credit']);
      return {credit,months,sources};
    };
    const initialDate=operation?.date||date();
    const {months}=options({date:initialDate});
    const month=operation?.creditRepayMonth||(operation?'all':months.has(initialDate.slice(0,7))?initialDate.slice(0,7):[...months.keys()].at(-1)||'all');
    const requestId=operation?.id||uid();
    form('Погасить долг',[number('amount','Сумма погашения'),choices('accountId','Откуда',[]),{...day('date','Дата'),max:date()}],{amount:numeric(operation?.amount),date:initialDate,accountId:operation?.accountId||'ordinary'},
      v=>commit(operation?'transfer.edit':'credit.repay',d=>{
        const n=asAmount(v.amount),source=d.accounts.find(a=>a.id===v.accountId&&!a.archived);
        const target=d.accounts.find(a=>a.id===id&&!a.archived);
        if(!source&&v.accountId!=='ordinary'||!target||isCredit(source)&&source.id!==id||v.date>date())fail('SELECTION');
        const {credit,months}=repaymentOptions(base(d),id,v.date);
        const selected=state().repayMonth;
        if(n>(selected==='all'?credit.debt:months.get(selected)||0))fail('CREDIT_OVERPAY');
        if(source?.id===id&&n>credit.own)fail('INSUFFICIENT_FUNDS');
        return saveOperation(d,{id:requestId,kind:'transfer',accountId:source?.id??null,toAccountId:id,amount:n,date:v.date,
          ...(source?.id===id?{creditFunding:'own'}:{}),...(selected!=='all'?{creditRepayMonth:selected}:{})},
          operation?editBase(operation):undefined);
      }),{dynamic:'credit-repay',repayMonth:month,initialRepayMonth:month,repayOptions:options});
  }
  function refundForm(operation,returnTo) {
    const refundId=uid();
    const remaining=refundRemaining(doc(),operation.id).reduce((total,part)=>addSafe(total,part.amount),0);
    form('Возврат',[number('amount','Сумма возврата'),{...text('note','Кто вернул или за что'),required:false},{...day('date','Дата возврата'),min:operation.date,max:date()}],{date:date()},v=>commit('operation.refund',d=>{
      const original=d.operations.find(o=>o.id===operation.id&&!o.cancelled);
      const account=d.accounts.find(a=>a.id===original?.accountId&&!a.archived);
      if(!original||(original.accountId!==null&&!account)||v.date>date()||v.date<original.date)fail('REFUND');
      const amount=asAmount(v.amount),allocations=[];
      let rest=amount;
      for(const part of refundRemaining(d,original.id)){
        const used=Math.min(rest,part.amount);
        if(used)allocations.push({categoryId:part.categoryId,amount:used});
        rest-=used;
      }
      if(rest)fail('REFUND');
      return saveOperation(d,{id:refundId,kind:'refund',note:(v.note||'').trim(),accountId:original.accountId,date:v.date,amount,allocations,referenceId:original.id,
        ...(isCredit(account)?{refundChoice:'keep',creditFunding:'refund'}:{})});
    }),{returnTo,insideBefore:ui.small('Можно записать часть суммы. Возврат уменьшит расходы и не попадёт в доходы.')+ui.pair('Осталось от покупки',remaining)+ui.actionButton('Вернуть всю оставшуюся сумму','refund-full'),refundMax:remaining});
  }
  function transferForm(from='',to='',operation=null,funding=null) {
    if(!operation&&!funding&&!canTransfer()&&!isCredit(currentAccount(from)))return enter('transfer-intro',{from});
    const creditSource=isCredit(currentAccount(from))?from:'';
    const accountId=funding?'':from||budget.primaryAccount(doc(),{allowCredit:false})?.id||'';
    const draft={id:operation?.id||uid(),kind:'transfer',accountId,toAccountId:to,
      amount:numeric(funding?.amount??operation?.amount),date:operation?.date||date()};
    enter('transfer-accounts',{draft,initial:JSON.stringify(draft),operation,creditSource,
      title:'Перевод',funding,returnTo:funding?.done});
    if(funding)enter('transfer-picker',{owner:state(),field:'accountId',selection:''});
  }
  function transferAmount(s,done) {
    const buffer=s.draft.amount.replace('.',',');
    enter('transfer-amount',{title:s.title,buffer,initial:buffer,owner:s,done});
  }
  function saveTransfer(s) {
    return commit(s.operation?'transfer.edit':'transfer.add',d=>{
      const input={...s.draft,amount:asAmount(s.draft.amount)};
      if(input.accountId===input.toAccountId)fail('SELECTION');
      const accounts=[input.accountId,input.toAccountId].map(id=>d.accounts.find(a=>a.id===id));
      if(accounts.some(a=>!a||a.archived))fail('SELECTION');
      if(input.amount>accountTransferPreview(d,input,s.operation).maximum)fail('INSUFFICIENT_FUNDS');
      if(isCredit(accounts[0]))input.creditFunding='own';
      return saveOperation(d,input,s.operation?editBase(s.operation):undefined);
    },()=>{stack.pop();pop();});
  }

  function accountTransferPreview(d,input,operation) {
    const preview=transferPreview(d,input.accountId,input.toAccountId,input.amount,0,{editId:operation?.id});
    if(!isCredit(currentAccount(input.accountId)))return preview;
    const base=operation?{...d,operations:d.operations.filter(o=>o.id!==operation.id)}:d;
    const own=creditSummary(base,input.accountId,date()).own;
    return {...preview,maximum:own,fromAfter:own-input.amount};
  }

  function transferRow(label,action,id,after=null) {
    const a=currentAccount(id);
    const balance=a ? (after??(isCredit(a)?creditSummary(doc(),id,date()).own:ledger.fact().balances[id])) : 0;
    const hint=after===null?'':label==='Откуда'?'Останется ':'Будет ';
    return `<section class="fr-transfer-field"><h2>${label}</h2>
      <button class="fr-transfer-choice" type="button" data-section-action="${action}" ${state().funding&&action==='transfer-target'?'disabled':''}>
      <span class="fr-transfer-choice-copy">${accountFieldContents(a?.name||'Выбрать счёт',a?accountType(a):'',after!==null)}
      ${a?`<span class="fr-transfer-balance">${hint}${amountText(balance)}</span>`:''}</span>
      ${icon(after===null?'down':'pencil')}</button></section>`;
  }

  const hasIncomePlan = d => d.planning?.incomes.some(p=>!p.archived&&!p.deletedAt);
  const showSavingsCategory = d => budget.savings(d).length>0;
  const visibleCategoryTypes = d => categoryTypes.filter(([id])=>id!=='savings'||showSavingsCategory(d));

  function goalForm(goal) {
    const id = goal?.categoryId || uid();
    form(goal?'Изменить цель':'Новая цель',[text('name','Название'),number('target',goal?'Сумма цели':'Целевая сумма'),
      day('due','Срок',false)],{
      name:goal?.name,target:numeric(goal?.target),due:goal?.due
    },v=>commit('savings.goal',d=>budget.saveSavingsGoal(d,{
      id,name:v.name,target:asAmount(v.target),due:v.due,today:date()
    }),()=>finishCategoryCreation('savings')),{insideBefore:ui.small(hasIncomePlan(doc())?'Долю для цели можно задать в разделе «Планы доходов».':'Добавьте план дохода, чтобы откладывать долю от полученных по нему денег.')});
  }
  function incomeForm(source=null) {
    const id = source?.id || uid();
    const last = source?.schedules?.at(-1) || source;
    const now = new Date(date()+'T00:00:00Z');
    const previousDays=type=>last?.repeat===type?last.days:undefined;
    form(source?'Изменить план дохода':'Новый план дохода',[
      number('amount','Сумма'),categoryField('income'),
      choices('repeat','Повторение',Object.entries(RECURRENCES)),
      {key:'schedule',type:'income-schedule'},
      ...(source?[]:[day('start','План действует с')])
    ],{amount:numeric(last?.amount),categoryId:last?.categoryId,repeat:Object.hasOwn(RECURRENCES,last?.repeat)?last.repeat:'monthly',
      schedule:{
        weekly:previousDays('weekly')||[last?.weekday??now.getUTCDay()],
        monthly:previousDays('monthly')||[last?.day||now.getUTCDate()],
        yearly:previousDays('yearly')||[Math.min(last?.day||now.getUTCDate(),daysInScheduleMonth(last?.month||now.getUTCMonth()+1))],
        month:last?.month||now.getUTCMonth()+1
      },accountId:last?.accountId,start:date()},
    v=>{
      const days=v.schedule[v.repeat];
      const month=v.schedule.month;
      return commit('income.plan',d=>income.saveRecurringIncome(d,{
        ...v,id,name:categoryName(v.categoryId),amount:asAmount(v.amount),days,month,
        weekday:v.schedule.weekly[0],day:v.repeat==='yearly'?v.schedule.yearly[0]:v.schedule.monthly[0]
      },source?date():v.start),()=>{
        stack.pop();
        if(!source&&['distribution-intro','distribution'].includes(state().page)){
          if(state().page==='distribution')return redraw();
          state().month=v.start.slice(0,7);return redraw();
        }
        if(!source&&!(state().month&&budget.distributionConfigured(doc(),state().month))&&doc().planning.incomes.filter(p=>!p.deletedAt).length===1){
          const yearAhead=String(Number(v.start.slice(0,4))+1)+v.start.slice(4,7);
          const expected=income.incomeOccurrences(doc(),v.start,budget.monthEnd(yearAhead)).find(row=>row.incomeId===id);
          const month=expected?.date.slice(0,7)||v.start.slice(0,7);
          state().month=month;
          return enter('distribution-offer',{month});
        }
        redraw();
      });
    },{dynamic:'income'});
  }
  function incomeRow(id) {
    const old = doc().planning?.occurrences.find(o=>o.id===id);
    const from = old?.date || id.match(/:\d{4}-\d{2}-\d{2}$/)?.[0].slice(1) ||
      id.match(/:\d{4}-\d{2}(?=:|$)/)?.[0].slice(1).concat('-01') ||
      doc().planning?.incomes.find(plan=>id===plan.id+':once')?.start;
    const start = /^\d{4}-\d{2}-\d{2}$/.test(from)?from:state().month+'-01';
    return income.incomeOccurrences(doc(),start,budget.monthEnd(start.slice(0,7))).find(o=>o.id===id);
  }
  function draftReceiptAccount(preferred){
    const account=currentAccount(preferred);
    return null;
  }
  function directPlannedReceipt(row) {
    if(!row||!row.remaining)return;
    enter('income-direct-review',{
      row, operationId:uid(), values:{amount:numeric(row.remaining),date:date(),accountId:draftReceiptAccount(row.accountId)},
      final:undefined
    });
  }

  function receipt(row, fromHome=false) {
    const id=uid();
    let accountId=draftReceiptAccount(row.accountId);
    const originDepth=stack.length;
    const review=(values,final)=>enter('income-review',{row,values,save:()=>commit('income.receipt',d=>
      income.confirmPlannedIncome(d,row.id,{...amountEntry(id,'income',values,row.categoryId),today:date()},{final}),()=>{
        if(fromHome){stack.length=0;exit();return;}
        stack.length=originDepth;
        redraw();
      })});
    const fields=[{...number('amount','Сумма'),placeholder:'Введите сумму'},day('date','Дата')];
    form('Записать поступление',fields,{amount:numeric(row.remaining),date:date()},values=>{
      const received=asAmount(values.amount);
      if(!values.date||values.date>date())fail('PLANNING');
      const accept=id=>{
        accountId=id;
        const draft={...values,accountId};
        if(received>=row.remaining)return review(draft,false);
        return enter('income-completion',{row,received,final:undefined,onChoice:final=>review(draft,final)});
      };
      if(!doc().accounts.some(a=>!a.archived&&!isCredit(a)))return accept(null);
      enter('receipt-account',{accountId,accept});
    },{submitLabel:'Далее'});
  }

  function paymentForm(plan=null,occurrence=null,template='') {
    const id = plan?.id||uid(), last = occurrence || plan?.versions.at(-1);
    const fields = [text('name','Название'),number('amount','Сумма'),day('start','Дата'),
      choices('amountMode','Вид суммы',[['fixed','Фиксированная'],['variable','Ориентировочная']]),
      
      categoryField('expense')];
    if (occurrence?.paid) fields.splice(fields.findIndex(f=>f.key==='categoryId'),1);
    if (!occurrence) fields.splice(3,0,choices('repeat','Повторение',Object.entries(payments.PAYMENT_REPEATS)));
    const apply=(d,v)=>{
      const patch = {name:v.name,amount:asAmount(v.amount),amountMode:v.amountMode,method:v.method||'manual',
        accountId:v.accountId||null,categoryId:(occurrence?.paid?occurrence.categoryId:v.categoryId)||null};
      if (!occurrence) return payments.savePaymentPlan(d,{...patch,id,start:v.start,repeat:v.repeat},date());
      const changed = payments.editPaymentOccurrence(d,occurrence.id,patch,date());
      const moved = v.start!==occurrence.date && payments.movePayment(d,occurrence.id,v.start,date());
      return changed || moved;
    };
    form(occurrence||plan?'Изменить платёж':'Новый платёж',fields,{
      name:last?.name||template,amount:numeric(last?.amount),start:last?.start||last?.date||(state().page==='payment-calendar'?state().days?.[state().month]:null)||date(),repeat:last?.repeat||'once',
      amountMode:last?.amountMode||'fixed',method:last?.method||'manual',accountId:last?.accountId,categoryId:last?.categoryId
    },v=>commit('payment.plan',d=>apply(d,v)),{
      dynamic:'payment-plan',paymentPreview:apply,
      inside:template?ui.deleteButton('Удалить шаблон','payment-template-delete',template):''
    });
  }
  const paymentCanUpdateFuture=(row,total)=>!row.planDeleted&&row.amountMode==='fixed'&&total!==row.amount;
  const statementPayment=account=>isCredit(account)&&account.credit.grace.mode==='statement';
  function paymentAccountId(preferred){
    const account=currentAccount(preferred);
    return isCredit(account)&&!account.archived?account.id:'ordinary';
  }
  function paymentShortfall(account,amount,previous){
    if(!isCredit(account))return budget.expenseShortfall(account,ledger.fact().balances[account.id],amount,previous);
    const d=doc();
    const before=previous?.accountId===account.id?{...d,operations:d.operations.filter(op=>op.id!==previous.id)}:d;
    return Math.max(0,amount-spendingRoom(before,account.id));
  }
  function paymentEntry(id,values,category,previous){
    const input=amountEntry(id,'expense',values,category,previous);
    const account=currentAccount(input.accountId);
    if(!account&&(!input.accountId||input.accountId==='ordinary'))return {...input,accountId:null};
    if(!account||account.archived)fail('SELECTION');
    const credit=isCredit(account);
    const sameAccount=previous?.accountId===account.id;
    if(!sameAccount&&previous&&doc().operations.some(op=>op.kind==='refund'&&op.referenceId===previous.id&&!op.cancelled))fail('REFUND_LINKED');
    if(paymentShortfall(account,input.amount,previous))fail(credit?'CREDIT_LIMIT':'INSUFFICIENT_FUNDS');
    const creditFunding=credit&&(!sameAccount||previous.creditFunding==='purchase')?'purchase':undefined;
    const creditDueDate=statementPayment(account)?values.creditDueDate:
      credit&&sameAccount&&previous.date===input.date?previous.creditDueDate:'';
    return {...input,creditFunding,creditDueDate};
  }
  function finishPayment(row,total,save,submitLabel='Сохранить') {
    const changesEstimate=paymentCanUpdateFuture(row,total);
    const choose=(final,steps)=>{
      if(final&&changesEstimate){
        return enter('payment-future',{submitLabel,onChoice:change=>save(final,change,steps+1)});
      }
      return save(final,false,steps);
    };
    if(total>=row.amount)return choose(true,1);
    return enter('payment-completion',{total,plan:row.amount,submitLabel,nextOnFull:changesEstimate,onChoice:final=>choose(final,2)});
  }
  function paymentFact(row,op=null) {
    const id = op?.id || uid();
    const info = op && payments.paymentLinkInfo(doc(),op.id);
    const otherClosing = info?.closingOperationId && info.closingOperationId!==id;
    const originalDate = row.originalDate;
    const totalPaid=amount=>row.paid-(op?.amount||0)+amount;
    const submitLabel=({amount})=>{
      if(otherClosing||!validAmount(amount.replace('.',',')))return 'Сохранить';
      const total=totalPaid(money(amount));
      return total<row.amount||paymentCanUpdateFuture(row,total)?'Далее':'Сохранить';
    };
    const save = (input,final,changeFuture,steps) => commit(op?'payment.edit':'payment.record',d=>{
      const result = op ? payments.editPayment(d,id,input,date(),{editBase:JSON.stringify(op),final})
        : payments.confirmPayment(d,row.id,input,date(),{final});
      if (result && changeFuture) {
        const next = new Date(budget.monthEnd(originalDate.slice(0,7))+'T00:00:00Z');
        next.setUTCDate(next.getUTCDate()+1);
        payments.changePaymentFuture(d,row.id,{amount:row.paid-(op?.amount||0)+input.amount},next.toISOString().slice(0,10),date());
      }
      return result;
    },()=>{stack.splice(-steps);redraw();});
    form(op?'Изменить оплату':'Записать оплату',paymentFields(),{
      amount:numeric(op?.amount ?? row.remaining),date:op?.date || date(),
      accountId:op?op.accountId??'ordinary':paymentAccountId(row.accountId),creditDueDate:op?.creditDueDate
    },v=>{
      const input=paymentEntry(id,v,op?.allocations[0]?.categoryId || row.categoryId,op);
      const total=totalPaid(input.amount);
      if(otherClosing)return save(input,false,false,1);
      return finishPayment(row,total,(final,change,steps)=>save(input,final,change,steps));
    },{submitLabel,paymentRecord:op,dynamic:'payment-fact',inside:ui.pair('Запланировано на платёж',row.amount)});
  }

  const operationList = rows => operationRows(doc(),rows);
  const accountOperations=(d,id)=>d.operations.filter(o=>o.accountId===id||o.toAccountId===id||o.refundToAccountId===id);
  const bottom=(left,right='')=>'<div class="fr-action-islands'+(right?' fr-action-pair':'')+'">'+left+right+'</div>';
  const actionIsland=(label,action,disabled=false,{danger=false}={})=>'<button class="fr-primary'+(danger?' fr-section-danger':'')+'" type="button" data-section-action="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  const moreIsland=(action,expanded)=>'<button type="button" class="fr-more-island" data-section-action="'+action+'" aria-haspopup="dialog" '+
    (expanded===undefined?'':'aria-expanded="'+expanded+'"')+'>Ещё</button>';
  const onlyMore=action=>bottom(moreIsland(action));
  function accountInfo(content) {
    return '<div class="fr-account-popover-layer"><button type="button" class="fr-account-dismiss fr-popup-shade" data-section-action="account-panel-close" aria-label="Закрыть"></button>'+
      '<div role="dialog" aria-modal="true" tabindex="-1" aria-label="О сумме" class="fr-account-popover"><p>'+content+'</p></div></div>';
  }
  function creditPeriods(credit) {
    const periods=new Map();
    for(const lot of credit?.lots||[])if(lot.due)periods.set(lot.due,addSafe(periods.get(lot.due)||0,lot.amount));
    return [...periods].sort().map(([day,amount])=>'<div class="fr-credit-due-row">'+ui.pair('До '+dateText(day),amount)+(day<date()?'<span class="fr-overdue">Просрочено</span>':'')+'</div>').join('')+
      (credit?.unknown?ui.pair('Без срока',credit.unknown):'')+(credit?.statementCurrent?ui.pair('По выписке до '+dateText(credit.dueDate),credit.due):'');
  }
  function renderAccount(s,a,credit,d) {
    const rows=accountOperations(d,a.id);
    const recent=[...rows].reverse().sort((left,right)=>right.date.localeCompare(left.date)).slice(0,5);
    const amount=credit?credit.available:ledger.fact().balances[a.id];
    const statement=ui.actionButton('Указать сумму по выписке','credit-statement');
    const tabs=credit?ui.tabs([['due','Беспроцентный\nпериод'],['history','Операции']],s.tab||'due'):'';
    let received=0,spent=0;
    if(!credit)for(const op of rows){
      for(const [id,n] of postings(op)){
        const movementDate=op.kind==='transfer'&&id===op.toAccountId?op.creditDate||op.date:op.debitDate||op.date;
        if(id!==a.id||!movementDate.startsWith(todayMonth()))continue;
        if(n>0)received=addSafe(received,n);else spent=addSafe(spent,-n);
      }
    }
    const history=ui.actionButton('История счёта','account-history',a.id);
    const more=credit?ui.panel(ui.pair('Кредитный лимит',credit.limit)+ui.pair('Общий долг',credit.debt)+ui.pair('Свои деньги на карте',credit.own))+
      history:
      ui.panel(ui.small('Движение · '+monthLabel(todayMonth()))+ui.pair('Поступило',received)+ui.pair('Списано',spent))+history;
    const actions=(a.archived?ui.actionButton('Восстановить счёт','account-restore'):
      (credit?ui.actionButton('Записать покупку','credit-purchase')+ui.actionButton('Условия кредитной карты','credit-settings')+
        ui.actionButton('Долги при настройке','credit-opening')+statement+
        '':ui.actionButton('Скорректировать остаток','account-reconcile'))+
      ui.actionButton('Переименовать','account-rename')+ui.actionButton('Архивировать','account-archive'))+
      ui.deleteButton('Удалить счёт','account-delete');
    const info=credit?'Кредитный лимит за вычетом всего долга. Свои деньги в эту сумму не входят.':'Текущий остаток на счёте с учётом записанных операций.';
    const body=ui.body('<div class="fr-account-total'+(credit?' fr-credit-total':'')+'">'+(credit?ui.small('Можно потратить'):'')+ui.moneyLabel(amount)+
      '<button type="button" class="fr-account-info" data-amount-tip="'+info+'" aria-label="О сумме" aria-expanded="'+(s.accountPanel==='info')+'">'+icon('info')+'</button></div>'+
      '<div class="fr-account-kind">'+accountMark(a)+(a.archived?ui.small('В архиве'):'')+'</div>'+tabs+
      (credit&&s.tab!=='history'?'<div class="fr-account-periods">'+ui.pair('Общий долг',credit.debt)+(creditPeriods(credit)||ui.empty('Долга нет.'))+'</div>'+ui.actionButton('Все сроки','credit-periods'):
        (credit?'':'<h2 class="fr-section-title">Последние операции</h2>')+'<div class="fr-account-recent">'+recentOperationRows(d,recent,a.id)+'</div>'));
    const actionMenu='<button type="button" class="fr-category-new" data-section-action="account-panel-actions" aria-haspopup="dialog" aria-expanded="'+(s.accountPanel==='actions')+'" aria-label="'+(credit?'Действия с картой':'Действия со счётом')+'">'+icon('ellipsis')+'</button>';
    const moreButton=moreIsland('account-panel-more',s.accountPanel==='more');
    const canAct=!a.archived&&(!credit||credit.debt>0);
    const footer=canAct?bottom(actionIsland(credit?'Погасить долг':'Перевод',credit?'credit-repay':'account-transfer'),moreButton):bottom(moreButton);
    return heading(a.name,'',actionMenu,true)+
      '<div class="fr-account-static">'+body+'</div>'+footer+
      (s.accountPanel==='info'?accountInfo(info):
        s.accountPanel?'<template data-section-sheet>'+(s.accountPanel==='more'?more:actions)+'</template>':'');
  }

  const incomeForMonth = month => income.incomeOccurrences(doc(),month+'-01',budget.monthEnd(month));

  function nextOpenIncome(month) {
    let next=month;
    for(let offset=0;offset<12&&next!=='9999-12';offset++){
      next=budget.nextBudgetMonth(next);
      const row=incomeForMonth(next).find(row=>row.remaining>0);
      if(row)return row;
    }
  }
  const freeIncome = op => op.amount-(doc().planning?.links||[])
    .filter(l=>l.operationId===op.id).reduce((sum,l)=>sum+l.amount,0);
  const linkableIncome = () => doc().operations.filter(o=>o.kind==='income'&&!o.cancelled&&!o.pending&&o.date<=date()&&freeIncome(o)>0);
  function linkIncome(row,operationId){
    const operation=linkableIncome().find(o=>o.id===operationId);
    if(!row?.remaining||!operation)return;
    const amount=Math.min(freeIncome(operation),row.remaining);
    return confirm('Связать с планом?',amountText(amount)+' будет учтено по плану «'+row.name+'» на '+dateText(row.date)+
      '. Дата записи — '+dateText(operation.date)+'. Остаток на счёте не изменится.',
      'Связать доход','income.link',d=>income.linkIncome(d,row.id,operationId),()=>{stack.pop();pop();});
  }
  function paymentImpact(d,month,categoryId,previous){
    const overview=budget.monthlyOverview(d,month);
    const minimum=overview.paymentMinimums.byCategory.get(budget.categoryRoot(d,categoryId));
    if(!minimum)return '';
    const rates=Object.fromEntries(budget.expenseCategories(d).map(c=>[c.id,budget.rateAt(d,c.id,month)]));
    const {incomeGap,allocationGap}=budget.distributionAmounts(overview.expected,overview.paymentMinimums,rates);
    const root=currentCategory(budget.categoryRoot(d,categoryId));
    const increase=previous===undefined?0:minimum.amount-previous;
    return ui.panel('<strong>Влияние на план · '+esc(monthLabel(month))+'</strong>'+
      ui.pair('Обязательные платежи · '+root.name,minimum.amount)+
      (increase>0?ui.small('Этот платёж добавит к минимуму '+amountText(increase)):'')+
      (incomeGap?'<p class="fr-create-error">На обязательные платежи не хватает '+amountText(incomeGap)+'</p>':
        allocationGap?'<p class="fr-create-error">Нужно перераспределить '+amountText(allocationGap)+'</p>':'')+
      (previous!==undefined?ui.small('Изменения попадут в план после сохранения платежа.'):'')+
      `<button type="button" class="fr-section-nav" data-section-action="payment-distribution" data-id="${esc(month)}">
        <span>${previous!==undefined?'Посмотреть текущее распределение':'Открыть распределение доходов'}</span>${icon('forward')}</button>`);
  }

  function renderPaymentPreview(s){
    const preview=host.querySelector('[data-payment-preview]');
    if(!preview)return;
    const {start,categoryId,amount}=s.values;
    let markup='';
    if(start&&categoryId&&validAmount(String(amount).replace('.',','))){
      const month=start.slice(0,7);
      const d=structuredClone(doc());
      try{
        const before=budget.monthlyPaymentMinimums(d,month).byCategory.get(budget.categoryRoot(d,categoryId))?.amount||0;
        s.paymentPreview(d,{...s.values,name:s.values.name.trim()||'Запланированный платёж'});
        markup=paymentImpact(d,month,categoryId,before);
      }catch{ /* The form reports invalid payment data on save. */ }
    }
    preview.innerHTML=markup;
  }

  function requiredFields(form,s){
    const missing=[];
    let invalid;
    for(const wrapper of form.querySelectorAll('[data-form-field]')){
      const key=wrapper.dataset.formField;
      const control=wrapper?.querySelector('button,input,select');
      if(!control)continue;
      const native=form.elements.namedItem(key);
      const value=native?.type==='file'?native.files.length:native?.value??s.values[key];
      const empty=typeof value==='string'?!value.trim():!value;
      const partner=key.startsWith('debtAmount')?key.replace('Amount','Due'):key.startsWith('debtDue')?key.replace('Due','Amount'):null;
      const paired=partner&&form.elements.namedItem(partner)?.value;
      const absent=(wrapper.hasAttribute('data-form-required')||!!paired)&&
        (empty||(key==='months'&&!/^[1-5]$/.test(s.values.months)));
      markMissingField(control,absent);
      if(absent)missing.push(control);
      if(!absent&&native?.validity&&!native.validity.valid)invalid??=native;
    }
    return {missing,invalid};
  }

  function paymentDetail(s) {
    const row = payments.paymentOccurrence(doc(),s.id);
    const facts = payments.paymentHistory(doc()).filter(x=>x.occurrence.id===s.id);
    return list(row.name,ui.datedCard({amount:row.amount,label:'Запланировано на платёж',date:row.date,
      status:row.date<date()&&row.remaining>0?'Просрочено':'',tone:'expense',
      extra:ui.pair('Оплачено',row.paid)+ui.pair('Осталось',row.remaining)})+
      (!row.skipped&&!row.planDeleted&&row.categoryId?paymentImpact(doc(),row.date.slice(0,7),row.categoryId):'')+
      (row.status==='open'||row.status==='partial'?ui.actionButton('Записать оплату','pay')+
        ui.actionButton('Изменить','payment-edit'): '')+
      (row.remaining>0&&row.method==='bank'?ui.actionButton('Результат в банке','payment-bank'):'')+
      (facts.length?`<details class="fr-section-panel fr-record-history"><summary><span>История оплат</span>${icon('down')}</summary>${facts.map(({operation:o})=>
        ui.link(dateText(o.date),'payment-record',o.id,ui.moneyLabel(o.amount)+(o.cancelled?ui.small('Отменена'):''))
      ).join('')}</details>`:'')+ui.deleteButton('Удалить платёж','payment-delete',row.planId));
  }

  function render() {
    const s = state(), d = doc();
    if(s.dynamic==='credit-repay'){
      const {credit,months,sources}=s.repayOptions(s.values);
      const choicesMarkup=[['all','Весь долг',credit.debt],...[...months].map(([month,amount])=>[month,monthLabel(month),amount])].map(([id,label,amount])=>
        '<button class="fr-repay-choice" type="button" data-section-action="repay-scope" data-id="'+id+'" aria-pressed="'+(s.repayMonth===id)+'"><span>'+label+'</span>'+ui.moneyLabel(amount)+'</button>').join('');
      return ui.formScreen({...s,busy,insideBefore:choicesMarkup,submitLabel:'Погасить',
        fields:s.fields.filter(f=>f.key!=='accountId'||sources.length>1).map(field=>field.key==='accountId'?{...field,options:sources}:field)});
    }
    switch (s.page) {
      case 'summary-expense-result':
        return ui.expenseResult(monthLabel(s.month),budget.monthlyOverview(d,s.month).categories,s.month<todayMonth());
      case 'summary-more':
      case 'summary': {
        const overview=budget.monthlyOverview(d,s.month);
        const range={from:s.month+'-01',to:budget.monthEnd(s.month)};
        const expected=income.incomeOccurrences(d,range.from,range.to);
        const facts={...overview,monthResult:totals(d,range).result,hasFacts:d.operations.some(o=>!o.cancelled&&!o.pending&&o.date.startsWith(s.month)&&(['income','expense','refund'].includes(o.kind)||o.transferTarget==='external')),
          receivedAgainstPlan:expected.reduce((total,row)=>addSafe(total,row.received),0),
          remaining:expected.reduce((total,row)=>addSafe(total,row.remaining),0)};
        const incomeCategories=new Map();
        for(const operation of d.operations){
          if(operation.kind!=='income'||operation.cancelled||operation.pending||!operation.date.startsWith(s.month))continue;
          const allocations=operation.allocations.length?operation.allocations:[{categoryId:null,amount:operation.amount}];
          for(const allocation of allocations){
            const id=budget.categoryRoot(d,allocation.categoryId)||'';
            incomeCategories.set(id,addSafe(incomeCategories.get(id)||0,allocation.amount));
          }
        }
        const options={
          incomeCategories:[...incomeCategories].map(([id,total])=>({id,total,name:currentCategory(id)?.name||'Без категории'}))
            .sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'ru')),
          incomeOpen:s.incomeOpen,familiar:used('summary'),categoriesOpen:s.categoriesOpen,accounts:false,planned:expected.length>0,
          distributed:expected.length>0&&(budget.distributionConfigured(d,s.month)||overview.paymentMinimums.total>0),
          goals:budget.savings(d).some(g=>!g.closed),hasSavings:budget.savings(d).length>0,
          includeSavings:!budget.budgetPreferences(d).excludeSavings,
          hasPayments:payments.paymentPlans(d).length>0
        };
        return s.page==='summary-more'?ui.summaryDetails(facts,monthLabel(s.month),options):ui.summary(s.month,facts,options);
      }
      case 'trend': return trendScreen(d,s.month,todayMonth());
      case 'summary-category': return renderCategory(s,d);
      case 'summary-income-category': {
        const rows=d.operations.filter(o=>o.kind==='income'&&!o.cancelled&&!o.pending&&o.date.startsWith(s.month)&&
          ((!s.id&&!o.allocations.length)||o.allocations.some(a=>(budget.categoryRoot(d,a.categoryId)||'')===s.id)));
        return list(currentCategory(s.id)?.name||'Без категории',operationRows(d,rows,'',s.id||undefined),'',ui.monthControl(s.month));
      }
      case 'summary-history': {
        const rows=d.operations.filter(o=>o.date.startsWith(s.month));
        return list('Операции за месяц',operationList(rows),'',ui.fixedMonth(monthLabel(s.month)));
      }
      case 'summary-expenses': {
        const values=budget.monthlyOverview(d,s.month);
        const rows=d.operations.filter(o=>o.date.startsWith(s.month)&&!o.cancelled&&!o.pending&&
          (o.kind==='expense'||o.kind==='refund'||o.kind==='transfer'&&o.transferTarget==='external'));
        return list('Расходы',ui.amountOverview(values.expense)+operationList(rows),'',ui.fixedMonth(monthLabel(s.month)));
      }
      case 'received': {
        const rows=d.operations.filter(o=>o.date.startsWith(s.month)&&o.kind==='income'&&!o.cancelled&&!o.pending);
        const period=monthLabel(s.month);
        return list('Получено',ui.amountOverview(rows.reduce((sum,op)=>sum+op.amount,0))+operationList(rows),'',ui.fixedMonth(period));
      }
      case 'money': {
        const values=budget.availableMoney(d),{excludeSavings}=budget.budgetPreferences(d);
        return list('Можно тратить',ui.amountOverview(values.available)+
          ui.pair('На счетах',values.actual)+ui.pair(excludeSavings?'Непотраченные накопления':'Из них в накоплениях',
            excludeSavings&&values.reserved?-values.reserved:values.reserved)+
          ui.link('Накопления','savings'));
      }
      case 'account-type': return list('Тип счёта',[
        ['bank','Безнал'],['cash','Наличные'],['credit','Кредитная карта']
      ].map(([id,label])=>ui.choice(label,'account-type-set',id,s.kind===id)).join(''));
      case 'repay-setup': return intro('credit','repay-add-account','Добавить счёт для погашения',
        {detail:'Выберите обычный счёт, с которого будете погашать кредитку.'});
      case 'credit-intro': {
        const cards=d.accounts.filter(a=>isCredit(a)&&!a.archived);
        if(!cards.length)return intro('credit','credit-new','Добавить кредитную карту');
        return list('Кредитные карты',cards.map(a=>ui.accountCard(a,creditSummary(d,a.id,date()).available,false,'Можно потратить')).join(''),
          ui.plus('credit-new','Добавить кредитную карту'));
      }
      case 'transfer-intro': return intro('transfer',canTransfer()?'transfer-start':'transfer-add-account',
        canTransfer()?'Сделать перевод':'Добавить счёт',{detail:canTransfer()?'':'Для перевода нужны два действующих обычных счёта.'});
      case 'distribution-offer': return intro('distribution-offer','distribution-start','Настроить распределение');
      case 'distribution-intro': {
        const plan=incomeForMonth(s.month).length>0;
        return intro('distribution',plan?'distribution-start':'distribution-add-plan',plan?'Настроить распределение':'Добавить план дохода',
          {month:s.month,detail:plan?'':'На выбранный месяц нет ожидаемого дохода. Выберите другой месяц или добавьте план.'});
      }
      case 'data-management':
        return list('Управление данными',(!used('data-management')?ui.panel('<div class="fu-intro"><p>'+esc(topics['data-management'].summary)+'</p>'+
          helpLink('data-management')+'</div>'):'')+ui.actionButton('Сохранить резервную копию','backup-export')+
          ui.actionButton('Восстановить из копии','backup-restore')+ui.actionButton('Очистка данных','reset-options')+
          (s.error?ui.empty(s.error):''));
      case 'backup-ready':
        return list('Резервная копия',ui.panel('<p>Сохраните файл и запомните пароль копии. Он понадобится для восстановления.</p>')+
          `<a class="fr-section-secondary fr-backup-download" data-backup-download href="${esc(s.download)}" download="FinRate-${date()}.json">Скачать резервную копию</a>`);
      case 'reset-options':
        return list('Очистка данных',ui.actionButton('Очистить финансы, сохранив категории','reset-financial')+
          ui.actionButton('Настроить очистку','reset-custom')+ui.actionButton('Полный сброс FinRate','reset-all'));
      case 'reset-review':
        return list('Перед очисткой',ui.panel('<p>'+esc(consequences(s.options))+'</p><p>Без резервной копии удалённые данные нельзя будет вернуть.</p>')+
          ui.actionButton('Создать резервную копию','backup-export')+
          ui.actionButton(s.backupStarted?'Перейти к подтверждению':'Продолжить без копии','reset-final'));
      case 'reset-final':
        return list('Подтвердить удаление',ui.panel('<p>'+esc(consequences(s.owner.options))+'</p><p>Это действие необратимо. Для восстановления потребуется подходящая резервная копия.</p>')+
          ui.actionButton('Отмена','back')+(s.error?ui.empty(s.error):''))+
          bottom(actionIsland('Удалить данные','reset-apply',busy,{danger:true}));
      case 'form-categories': return categoryPicker(d,{kind:s.kind,categoryId:s.selection},s.query,s.showCreate,'','form','',expandedCategories());
      case 'form-subcategory-parent':
        return heading('В какую категорию?')+`<div class="fr-payment-actions-list" data-section-scroll>${parentCategoryTiles(
          d.categories.filter(c=>c.type===s.kind&&!c.parentId&&!c.archived&&!c.mergedInto),
          id=>`data-section-action="form-subcategory-pick" data-id="${id}"`)}</div>`;
      case 'form-accounts': {
        const selected=currentAccount(s.accountId);
        const shortfall=selected&&!selected.archived?paymentShortfall(selected,
          validAmount(s.owner.values.amount.replace('.',','))?money(s.owner.values.amount):0,s.owner.paymentRecord):0;
        return list('Счёт',s.options.map(([id,label,type])=>`<button type="button" class="fr-form-account"
          data-section-action="form-account-select" data-id="${esc(id)}" aria-pressed="${id===s.accountId}">
          ${accountFieldContents(label,type)}</button>`).join('')+
          (shortfall?ui.empty('На этом счёте не хватает '+amountText(shortfall)+'. Выберите другой счёт.'):''));
      }
      case 'share-scope': return list('Когда применить?',
        ui.choice('Только выбранный месяц','share-scope-pick','month',s.scope==='month')+
        ui.choice('Выбранный месяц и следующие','share-scope-pick','future',s.scope==='future')+
        (s.error?ui.empty(s.error):''))+bottom(actionIsland('Сохранить','share-scope-next',!s.scope));
      case 'distribution':
      case 'share-detail': {
        const overview=budget.monthlyOverview(d,s.month);
        s.plan=overview.expected;
        s.minimums=overview.paymentMinimums;
        return ui.shareScreen(s,overview.categories.filter(c=>!c.deletedAt&&(!s.single||c.id===s.single)),s.plan);
      }
      case 'categories': {
        const types=visibleCategoryTypes(d);
        if(!types.some(([id])=>id===s.tab))s.tab='expense';
        return heading('Категории')+
          `<div class="fr-category-browser">
            <div class="fr-payment-actions-search fr-category-search"><input type="search" data-section-search placeholder="Поиск" aria-label="Поиск категорий" value="${esc(s.query)}"></div>
            ${ui.body(`${!used('categories')?ui.panel('<div class="fu-intro"><p>Создавайте категории и подкатегории, чтобы находить нужные операции.</p>'+helpLink('operations')+'</div>'):''}<div data-section-results>${categoryResults(s)}</div>`)}
          <div class="fr-category-carousel" role="slider" tabindex="0" aria-label="Тип категорий"
            aria-valuemin="1" aria-valuemax="${types.length}" aria-valuenow="${types.findIndex(([id])=>id===s.tab)+1}"
            aria-valuetext="${types.find(([id])=>id===s.tab)[1]}">
            <div class="fr-category-carousel-highlight" aria-hidden="true"></div>
            <div class="fr-category-carousel-rail" aria-hidden="true">${types.map(([id,label])=>
              `<span data-category-slide="${id}" ${id===s.tab?'data-current':''}>${label}</span>`) .join('')}</div></div>
          ${moreIsland('category-more')}</div>`;
      }
      case 'category-parent': return list('В какую категорию?',parentCategoryTiles(
        d.categories.filter(c=>!c.archived&&!c.mergedInto&&!c.parentId&&!budget.savings(d).some(goal=>goal.categoryId===c.id)),
        id=>`data-section-action="category-parent-pick" data-id="${id}"`,true));
      case 'category-type-picker': return list('Тип категории',
        [['expense','Расходная'],['income','Доходная'],...(hasIncomePlan(d)?[['savings','Накопительная']]:[])].map(([id,label])=>
          ui.choice(label,'category-type-pick',id,s.selection===id)).join(''));
      case 'category': return renderCategory(s,d);
      case 'category-ops': {
        const c=currentCategory(s.id);
        if(!c)return list('Категория',ui.empty('Категория недоступна.'));
        const rows=categoryOperations(d,c,s.month);
        return list(c.name,`<div class="fr-category-records">${operationRows(d,rows,'',c.id)}</div>`);
      }
      case 'savings':
        if(!budget.savings(d).length)return intro('savings','goal-new','Создать цель');
        return heading('Накопления')+
        ui.body(budget.savings(d).filter(g=>!g.closed).map(g=>ui.goalCard(g)).join('')||ui.empty('Целей пока нет.'))+
        bottom(actionIsland('Создать цель','goal-new'),moreIsland('savings-more'));
      case 'goal-history': {
        const history=budget.savings(d).filter(g=>g.closed&&!currentCategory(g.categoryId)?.deletedAt).reverse()
          .sort((a,b)=>b.date.localeCompare(a.date)||(b.at||'').localeCompare(a.at||''));
        return list('Завершённые цели',history.map(ui.closedGoalCard).join('')||ui.empty('Закрытых целей пока нет.'));
      }
      case 'goal': {
        const goal=budget.savings(d).find(g=>g.categoryId===s.id);
        const share=budget.rateAt(d,goal.categoryId,todayMonth());
        return list(goal.name,ui.panel(ui.goalProgress(goal))+ui.panel(
          ui.goalFacts([['Доступно потратить',goal.remaining],['Потрачено',goal.spent],['До цели',Math.max(0,goal.target-goal.accumulated)]])+
          (share?ui.small(share/100+'% от плана месяца'):'')+
          ui.link('Расходы цели','category-ops',goal.categoryId)))+onlyMore('goal-manage');
      }
      case 'closed-goal': {
        const goal=budget.savings(d).find(g=>g.categoryId===s.id);
        return list(goal.name,ui.closedGoalDetail(goal,budget.closedSavingsOperations(d,goal),d,s.expanded))+onlyMore('closed-goal-manage');
      }
      case 'accounts-archive':
      case 'accounts': {
        const active=s.page!=='accounts-archive', visible=d.accounts.filter(a=>!a.deletedAt);
        if(active&&!visible.length)return intro('accounts','account-new','Добавить счёт');
        const balances=ledger.fact().balances;
        const types=[['Безнал',a=>!isCredit(a)&&a.kind!=='cash'],['Наличные',a=>a.kind==='cash'],['Кредитная карта',isCredit]];
        const rows=types.map(([name,match])=>{
          const accounts=visible.filter(a=>a.archived===!active&&match(a));
          return accounts.length?`<section class="fr-account-section"><h2 class="fr-section-title">${name}</h2>${
            accounts.map(a=>ui.accountCard(a,isCredit(a)?creditSummary(d,a.id,date()).available:balances[a.id],a.id===budget.primaryAccount(d)?.id,isCredit(a)?'Можно потратить':'')).join('')}</section>`:'';
        }).join('');
        return heading(active?'Счета и кошельки':'Архив счетов')+
          ui.body(rows||ui.empty(active?'Счетов пока нет.':'Архив пуст.'))+
          (active?bottom(actionIsland('Добавить счёт','account-new'),moreIsland('accounts-more')):'');
      }
      case 'account': {
        const a=currentAccount(s.id);
        return renderAccount(s,a,isCredit(a)?creditSummary(d,a.id,date()):null,d);
      }
      case 'credit-periods': return list('Беспроцентный период',creditPeriods(creditSummary(d,s.id,date()))||ui.empty('Долга нет.'));
      case 'account-primary-picker': {
        const primary=s.primary;
        return list('Основной счёт',(s.error?ui.empty(s.error):'')+(d.accounts.filter(a=>!a.archived).map(a=>
          ui.choice(a.name,'account-primary-pick',a.id,a.id===primary)).join('')||ui.empty('Нет доступных счетов.')));
      }
      case 'account-history': return list('История счёта',ui.small(accountName(s.id))+
        d.accountEdits.filter(r=>r.accountId===s.id).map((r,i,rows)=>{
          const next=rows[i+1]?.before||currentAccount(s.id);
          return ui.panel(ui.small(dateText(r.at.slice(0,10)))+
            (r.before.name!==next.name?`<div class="fr-history-change"><del>${esc(r.before.name)}</del><strong>${esc(next.name)}</strong></div>`:'Условия счёта изменены'));
        }).reverse().join('')+'<div class="fr-account-history-rows">'+operationList(accountOperations(d,s.id))+'</div>');
      case 'transfer-amount': return keypad('',s.buffer,validAmount(s.buffer),s.title,'transfer-accept');
      case 'transfer-accounts': {
        const x=s.draft;
        return heading(s.title)+ui.body('<div class="fr-transfer-accounts-body">'+transferRow('Откуда','transfer-source',x.accountId)+
          (!s.funding?`<div class="fr-transfer-direction"><button type="button" class="fr-transfer-swap" data-section-action="transfer-swap" aria-label="Поменять счета местами"
             ${x.accountId&&x.toAccountId&&!isCredit(currentAccount(x.accountId))?'':'disabled'}>${icon('swap')}</button></div>`:'')+
          transferRow('Куда','transfer-target',x.toAccountId)+'</div>')+
          `<button type="button" class="fr-primary" data-section-action="transfer-next" ${x.accountId&&x.toAccountId?'':'disabled'}>Далее</button>`;
      }
      case 'transfer-picker': {
        const x=s.owner.draft;
        const other=s.field==='accountId'?x.toAccountId:x.accountId;
        const candidates=d.accounts.filter(a=>!a.archived&&a.id!==other&&(!isCredit(a)||s.field==='accountId'&&a.id===s.owner.creditSource));
        return list(s.field==='accountId'?'Откуда':'Куда',candidates.map(a=>ui.choice(a.name,'transfer-pick',a.id,a.id===s.selection,
          `<span class="fr-section-amount">${ui.moneyLabel(isCredit(a)?creditSummary(d,a.id,date()).own:ledger.fact().balances[a.id])}${accountMark(a)}</span>`)).join('')||ui.empty('Нет доступных счетов.'));
      }
      case 'transfer-review': {
        const v=s.draft;
        const p=accountTransferPreview(d,{...v,amount:money(v.amount)},s.operation);
        const insufficient=money(v.amount)>p.maximum;
        return heading(s.title)+ui.body(`<button type="button" class="fr-transfer-total" data-section-action="transfer-edit-amount"
          aria-label="Изменить сумму перевода">${ui.amountOverview(money(v.amount),{label:'Сумма'})}${icon('pencil')}</button>`+
          transferRow('Откуда','transfer-source',v.accountId,p.fromAfter)+transferRow('Куда','transfer-target',v.toAccountId,p.toAfter)+
          `<button type="button" class="fr-review-row fr-editable-row" data-section-action="transfer-edit-date"
            aria-label="Изменить дату перевода, ${esc(dateText(v.date))}"><span class="fr-row-text"><span class="fr-press-label">${esc(dateText(v.date))}</span></span>${icon('calendar')}</button>`+(insufficient?ui.empty('Недостаточно доступных средств для перевода.'):s.error?ui.empty(s.error):''))+
          `<button type="button" class="fr-primary" data-section-action="transfer-save" ${busy||insufficient?'disabled':''}>${s.operation?'Сохранить':'Перевести'}</button>`;
      }
      case 'transfer-record': {
        const o=d.operations.find(o=>o.id===s.id);
        const repayment=isCredit(currentAccount(o.toAccountId)), own=o.accountId===o.toAccountId;
        const title=repayment?'Погашение':'Перевод';
        const source=o.accountId===null?accountName(o.toAccountId):own?'Свои деньги на карте':accountName(o.accountId)+' → '+accountName(o.toAccountId);
        return list(title,ui.datedCard({amount:o.amount,date:o.date,detail:source,status:o.cancelled?'Отменён':'',
          extra:!o.cancelled&&!repayment&&o.balanceSnapshot?
            ui.pair('Остаток отправителя после перевода',o.balanceSnapshot.fromAfter)+
            ui.pair('Остаток получателя после перевода',o.balanceSnapshot.toAfter):
            o.creditRepayMonth?ui.small(monthLabel(o.creditRepayMonth)):''})+
          ui.historyDisclosure(d,o)+
          (o.cancelled||currentAccount(o.accountId)?.archived||currentAccount(o.toAccountId)?.archived?'':ui.actionButton('Изменить','transfer-edit')+ui.actionButton(repayment?'Отменить погашение':'Отменить перевод','transfer-cancel')));
      }
      case 'refund': {
        const o=d.operations.find(o=>o.id===s.id);
        return list('Возврат',ui.datedCard({amount:o.amount,date:o.date,account:currentAccount(o.accountId),accountName:accountName(o.accountId)})+
          (o.note?ui.small(esc(o.note)):'')+ui.link('Исходный расход','refund-original',o.referenceId)+
          (o.cancelled?ui.small('Операция отменена'):currentAccount(o.accountId)?.archived?'':ui.actionButton('Отменить возврат','refund-cancel')));
      }
      case 'adjustment': {
        const o=d.operations.find(o=>o.id===s.id);
        return list('Корректировка',ui.datedCard({amount:o.amount,date:o.date,account:currentAccount(o.accountId),accountName:accountName(o.accountId)}));
      }
      case 'income-choice':
        return list('Записать доход',
          incomeForMonth(todayMonth()).filter(row=>row.remaining>0).map(row=>expectedIncomeRow(row,'income-direct-pick')).join('')+
          ui.actionButton('Другой доход','normal-income'));
      case 'income-due':
      case 'income-link-target': {
        const linking=s.page==='income-link-target';
        const occurrences=incomeForMonth(s.month);
        const rows=occurrences.filter(row=>row.remaining>0);
        const next=rows.length?null:nextOpenIncome(s.month);
        const caption=linking?ui.small('Выберите месяц плана. Дата зачисления не изменится.'):'';
        return list('Запланированные доходы',caption+
          (rows.map(row=>expectedIncomeRow(row,linking?'income-link-target-pick':'income-due-pick')).join('')||
          ui.empty(occurrences.length?'Все ожидания этого месяца уже закрыты.':'На этот месяц нет запланированных поступлений.'))+
          (next?ui.link('Следующее ожидание','income-show-month',next.date.slice(0,7),ui.small(next.name)+ui.small(dateText(next.date))):'')+
          (linking?'':ui.actionButton('Планы доходов','income-plans-manage')),'',ui.monthControl(s.month));
      }
      case 'receipt-account': {
        const accounts=accountChoices(d,ledger.fact().balances,s.accountId,'income',budget.primaryAccount(d)?.id,'receipt-account-select');
        return list('Счёт',accounts+withoutAccount(s.accountId,'data-section-action="receipt-account-select"'));
      }
      case 'income-direct-review': {
        const v=s.values, received=asAmount(v.amount), hasAccounts=d.accounts.some(a=>!a.archived&&!isCredit(a));
        return list('Доход',`<section class="fr-section-panel fr-direct-income-card"><h2 class="fr-section-title">${esc(s.row.name)}</h2>`+
          ui.link('Сумма','income-direct-edit','amount',ui.moneyLabel(received))+
          ui.link('Дата','income-direct-edit','date',ui.small(v.date===date()?'Сегодня':dateText(v.date)))+
          '</section>'+
          (received<s.row.remaining?ui.panel('<p>Остаток ещё ожидается?</p>'+
            ui.pair('Осталось',s.row.remaining-received)+
            ui.choice('Да, ждём остаток','income-direct-final','partial',s.final===false)+
            ui.choice('Нет, закрыть ожидание','income-direct-final','complete',s.final===true)):'')+
          (s.error?ui.empty(s.error):''))+
          bottom(actionIsland('Сохранить','income-direct-save',busy||received<s.row.remaining&&s.final===undefined));
      }
      case 'income-review': {
        const v=s.values;
        return list('Доход',ui.datedCard({amount:asAmount(v.amount),name:s.row.name,date:v.date,
          status:'Получено',tone:'income',account:currentAccount(v.accountId),accountName:accountName(v.accountId)})+
          (s.error?ui.empty(s.error):''))+bottom(actionIsland('Сохранить','income-review-save',busy));
      }
      case 'income-link-source':
        return list('Связать записанный доход',linkableIncome().map(o=>ui.link(categoryName(o.allocations[0]?.categoryId),
          'income-link-source-pick',o.id,ui.moneyLabel(freeIncome(o))+ui.small(dateText(o.date)))).join('')||
          ui.empty('Нет записанных доходов, которые можно связать.'));
      case 'income-completion':
        return list('Доход получен полностью?',ui.panel(ui.pair('Получено',s.received)+ui.pair('Осталось',s.row.remaining-s.received))+
          ui.choice('Получен частично','income-receipt-part','',s.final===false)+ui.choice('Получен полностью','income-receipt-full','',s.final===true)+
          (s.error?ui.empty(s.error):''));
      case 'income-stop-choice':
        return list('Ожидания этого плана',ui.actionButton('Сохранить ожидания','income-stop-keep')+
          ui.actionButton('Закрыть ожидания','income-stop-close')+(s.error?ui.empty(s.error):''));
      case 'income-plans-archive':
      case 'income-plans': {
        const archived=s.page==='income-plans-archive';
        if(!archived&&!d.planning?.incomes.length&&!payments.paymentPlans(d).length)
          return intro('income-plans','income-new','Добавить запланированный доход');
        const totals=new Map();
        if(!archived)for(const row of incomeForMonth(s.month)){
          totals.set(row.incomeId,addSafe(totals.get(row.incomeId)||0,row.amount));
        }
        const plans=(d.planning?.incomes||[]).filter(p=>!p.deletedAt&&(archived?!!p.archived:!p.archived&&totals.has(p.id)));
        const entries=plans.map(p=>`<button type="button" class="fr-income-plan-row" data-section-action="income-source" data-id="${esc(p.id)}">
          <strong class="fr-income-plan-name" title="${esc(p.name)}">${esc(p.name)}</strong>
          ${ui.moneyLabel(archived?p.amount:totals.get(p.id))}
          ${incomeScheduleMarkup(p)}</button>`).join('');
        return heading(archived?'Архив планов':'Планы доходов')+(archived?'':ui.monthControl(s.month))+
          ui.body(`<section class="fu-income-group">${entries||ui.empty(archived?'Архив пуст.':'На этот месяц доходы не запланированы.')}</section>`)+
          (archived?'':bottom(actionIsland('Распределить план доходов','distribution'),moreIsland('income-plans-more')));
      }
      case 'income-month-receipts': {
        const rows=incomeForMonth(s.month);
        const expected=rows.filter(row=>row.remaining>0);
        const byId=new Map(rows.map(row=>[row.id,row]));
        const operations=new Map(d.operations.filter(op=>!op.cancelled&&!op.pending).map(op=>[op.id,op]));
        const receipts=(d.planning?.links||[]).flatMap(link=>{
          const row=byId.get(link.occurrenceId), op=operations.get(link.operationId);
          return row&&op?[{row,op,amount:link.amount}]:[];
        }).sort((a,b)=>b.op.date.localeCompare(a.op.date));
        const received=receipts.map(({row,op,amount})=>
          ui.ledgerRow(row.name,'income-occurrence',row.id,amount,ui.small(dateText(op.date)))).join('');
        return heading('Поступления')+ui.monthControl(s.month)+ui.body(
          '<section class="fu-income-group"><h2>Ожидаются</h2>'+
          (expected.map(row=>expectedIncomeRow(row)).join('')||ui.empty('Ожидаемых поступлений нет.'))+'</section>'+
          '<section class="fu-income-group"><h2>Получены</h2>'+
          (received||ui.empty('Поступлений пока нет.'))+'</section>');
      }
      case 'income-source': {
        const p=d.planning.incomes.find(p=>p.id===s.id);
        return list(p.name,`<section class="fr-income-plan-detail">${ui.amountOverview(p.amount,{label:'Сумма по плану'})}
          ${incomeScheduleMarkup(p)}
          <div class="fr-income-plan-start"><span>План действует с</span><time datetime="${esc(p.start)}">${dateText(p.start)}</time></div>
          </section>`+
          (p.archived?ui.actionButton('Восстановить','income-restore'):ui.actionButton('Изменить','income-edit')+
            ui.actionButton('В архив','income-stop'))+
          ui.deleteButton('Удалить план дохода','income-delete')+(s.error?ui.empty(s.error):''));
      }
      case 'income-occurrence': {
        const r=incomeRow(s.id);
        const links=(d.planning?.links||[]).filter(l=>l.occurrenceId===r.id);
        return list(r.name,ui.panel(ui.pair('Ожидается',r.amount)+ui.pair('Получено в счёт плана',r.received)+ui.pair('Осталось получить',r.remaining)+
          ui.small(dateText(r.date))+(r.status==='skipped'?ui.small('Ожидание закрыто'):''))+
          (r.remaining?ui.actionButton('Записать поступление','income-receipt')+
            (linkableIncome().length?ui.actionButton('Связать записанный доход','income-link-list'):'')+
            ui.actionButton('Больше не ожидаю','income-close'):'')+
          links.map(link=>{
            const op=d.operations.find(o=>o.id===link.operationId);
            if(!op||op.cancelled||op.pending)return '';
            return ui.panel(operationList([op])+ui.pair('Зачтено в план',link.amount)+
              `<button type="button" class="fr-section-secondary" data-section-action="income-unlink" data-id="${esc(link.id)}">Отвязать от плана</button>`);
          }).join(''));
      }
      case 'income-link-list': {
        const rows=linkableIncome();
        return list('Выбрать поступление',rows.map(o=>ui.link(categoryName(o.allocations[0]?.categoryId),'income-link',o.id,ui.moneyLabel(freeIncome(o))+ui.small(dateText(o.date)))).join('')||ui.empty('Поступлений пока нет.'));
      }
      case 'payment-calendar': return renderPaymentCalendar(s);
      case 'payments': return renderPayments(s);
      case 'payment-detail': return paymentDetail(s);
      case 'payment-plan': {
        const plan=d.payments.plans.find(p=>p.id===s.id), latest=plan.versions.at(-1);
        const paused=plan.pauses.some(p=>!p.to);
        const month=s.month||todayMonth();
        const scheduled=payments.paymentOccurrences(d,month+'-01',budget.monthEnd(month))
          .find(row=>row.planId===plan.id&&!row.skipped&&row.categoryId);
        return list(latest.name,ui.panel(ui.pair('Запланировано на платёж',latest.amount)+ui.small(payments.PAYMENT_REPEATS[latest.repeat]))+
          (scheduled?paymentImpact(d,month,scheduled.categoryId):'')+
          ui.actionButton('Изменить','payment-plan-edit')+ui.actionButton(paused?'Возобновить':'Приостановить','payment-pause')+
          ui.deleteButton('Удалить платёж','payment-delete',plan.id)+
          (s.error?ui.empty(s.error):''));
      }
      case 'batch-review': {
        const total=s.items.reduce((sum,item)=>sum+money(item.values.amount),0);
        return heading('Проверка оплат')+ui.body(ui.pair('Общая сумма',total)+s.items.map((item,i)=>
          ui.panel(ui.link(item.row.name,'batch-item',i,ui.small(item.reviewed?'Проверено':'Проверить'))+
            ui.pair('Сумма',money(item.values.amount))+ui.small(dateText(item.values.date))+ui.small(accountName(item.values.accountId)))
        ).join('')+(s.error?ui.empty(s.error):''))+
          `<button type="button" class="fr-primary" data-section-action="batch-save" ${busy||s.items.some(item=>!item.reviewed)?'disabled':''}>Подтвердить оплаты</button>`;
      }
      case 'payment-completion':
        return list('Платёж оплачен полностью?', ui.panel(ui.pair('Запланировано на платёж',s.plan)+ui.pair('Фактически',s.total)+
          (s.total!==s.plan?ui.pair('Разница',s.total-s.plan):''))+
          ui.choice('Полностью','payment-final','',s.choice===true)+ui.choice('Частично','payment-partial','',s.choice===false)+
          (s.error?ui.empty(s.error):''))+bottom(actionIsland(s.choice===true&&s.nextOnFull?'Далее':s.submitLabel,'payment-choice-next',s.choice===undefined));
      case 'payment-future':
        return list('Изменить сумму плана на следующие месяцы?',ui.choice('Да, изменить','payment-future-yes','',s.choice===true)+
          ui.choice('Нет, только этот платёж','payment-future-no','',s.choice===false)+(s.error?ui.empty(s.error):''))+bottom(actionIsland(s.submitLabel,'payment-choice-next',s.choice===undefined));
      case 'payment-record': {
        const o=d.operations.find(o=>o.id===s.id), info=payments.paymentLinkInfo(d,o.id);
        const r=info.occurrence;
        return list('Запись оплаты',ui.datedCard({amount:o.amount,name:r.name,date:o.date,status:o.cancelled?'Отменена':'Оплачено',
          account:currentAccount(o.accountId),accountName:accountName(o.accountId)})+
          ui.historyDisclosure(d,o,s.historyOpen)+
          (o.cancelled?'':(currentAccount(o.accountId)?.deletedAt?'':ui.actionButton('Изменить','payment-fact-edit'))+
            (!currentAccount(o.accountId)?.archived&&refundRemaining(d,o.id).some(part=>part.amount>0)?ui.actionButton('Записать возврат','payment-refund'):'')+
            ui.actionButton('Отменить запись оплаты','payment-fact-cancel')));
      }
      case 'form': {
        if(s.openingDebtCount&&(s.dynamic!=='account'||(s.selectedType||s.values.kind)==='credit')){
          const debt=readOpeningDebtsForPreview(s.values,s.openingDebtCount);
          return ui.formScreen({...s,busy,fields:s.dynamic==='account'?[...visibleFields(s).filter(f=>!['opening','openingDue'].includes(f.key)),...openingDebtFields(s.openingDebtCount)]:s.fields,
            inside:'<div data-opening-total>'+ui.pair('Общий начальный долг',debt)+'</div>'+ui.actionButton('Добавить долг','opening-debt-add')});
        }
        const fields=visibleFields(s);
        const root=s.dynamic==='payment-plan'&&s.values.categoryId?
          currentCategory(budget.categoryRoot(d,s.values.categoryId)):null;
        const formFields=root?fields.map(field=>field.key==='categoryId'?{...field,
          hint:'Сумма войдёт в обязательный минимум категории «'+root.name+'».'}:field):fields;
        return ui.formScreen({...s,busy,fields:formFields,inside:(s.inside||'')+
          (s.dynamic==='payment-plan'?'<div data-payment-preview></div>':'')});
      }
      case 'discard': return unsaved('data-section-action','resume','discard');
      case 'confirm':
        return list(s.title,ui.panel(`<p>${esc(s.message)}</p>`)+ui.actionButton(s.submitLabel,'confirm','',{danger:s.danger,disabled:busy})+
        (s.cancellable?ui.actionButton('Отмена','back'):'')+
        (s.error?ui.empty(s.error):''));
    }
  }

  function expectedIncomeRow(row,action='income-occurrence') {
    const status=row.status==='skipped'?'Ожидание закрыто':
      row.status==='closed'||!row.remaining?'Получение завершено':row.received?'Получено частично':'Ожидается';
    return `<button type="button" class="fr-income-event" data-section-action="${action}" data-id="${esc(row.id)}">
      <span class="fr-income-event-date">${dateText(row.date)}</span><span class="fr-income-event-status">${status}</span>
      <strong class="fr-income-event-name"><span class="fr-press-label">${esc(row.name)}</span></strong>
      <span class="fr-income-event-amount">${ui.small('Осталось получить')}${ui.moneyLabel(row.remaining)}</span></button>`;
  }

  function incomeScheduleMarkup(plan) {
    const schedule=plan.schedules?.at(-1);
    const frequency=RECURRENCES[plan.repeat]||({once:'Разово','salary-split':'Аванс и остаток'})[plan.repeat]||plan.repeat;
    let timing='';
    if(schedule&&plan.repeat==='monthly')timing=scheduleList('monthly',schedule.days||[schedule.day])+' числа';
    if(schedule&&plan.repeat==='weekly')timing=scheduleList('weekly',schedule.days||[schedule.weekday]);
    if(schedule&&plan.repeat==='yearly')timing=scheduleList('yearly',schedule.days||[Math.min(schedule.day,daysInScheduleMonth(schedule.month))],schedule.month);
    return `<span class="fr-income-schedule"><span>${esc(frequency)}</span>${timing?`<strong>${esc(timing)}</strong>`:''}</span>`;
  }

  function openIncomeSchedule(s){
    const repeat=s.values.repeat;
    const schedule=s.values.schedule;
    let month=schedule.month;
    const yearly=repeat==='yearly';
    const weekly=repeat==='weekly';
    let selected=schedule[repeat][0];
    const today=date();
    const currentMonth=Number(today.slice(5,7));
    const currentDay=weekly?new Date(today+'T12:00:00Z').getUTCDay():Number(today.slice(8));
    const dialog=document.createElement('dialog');
    dialog.className='fu-date-dialog fu-schedule-dialog';
    dialog.setAttribute('aria-label',scheduleTitles[repeat]);
    dialog.innerHTML=`<div class="fu-schedule-island" tabindex="-1" autofocus>
      <h2>${scheduleTitles[repeat]}</h2>${yearly?'<div class="fu-schedule-months" role="group" aria-label="Месяц"></div>':''}
      <div class="fu-schedule-grid" role="group" aria-label="${weekly?'Дни недели':'Числа месяца'}"></div>
      <button type="button" class="fr-primary" data-schedule-next>Далее</button>
    </div>`;
    const confirm=dialog.querySelector('[data-schedule-next]');
    const grid=dialog.querySelector('.fu-schedule-grid');
    const months=dialog.querySelector('.fu-schedule-months');
    function paint(){
      if(months)months.innerHTML=Array.from({length:12},(_,i)=>
        `<button type="button" class="fr-period-choice fr-period-label" data-schedule-month="${i+1}" aria-label="${capitalizeMonth(scheduleMonth(i+1))}" aria-pressed="${month===i+1}" ${currentMonth===i+1?'aria-current="true"':''}>${capitalizeMonth(scheduleMonth(i+1,'short'))}</button>`).join('');
      const values=weekly?[1,2,3,4,5,6,0]:Array.from({length:31},(_,i)=>i+1);
      const max=yearly?daysInScheduleMonth(month):31;
      grid.innerHTML=values.map(value=>
        `<button type="button" class="fr-period-choice fr-period-label" data-schedule-day="${value}" aria-pressed="${selected===value}" ${value===currentDay&&(!yearly||month===currentMonth)?'aria-current="date"':''} ${weekly?`aria-label="${fullWeekdays[value]}"`:''} ${value>max?'disabled':''}>${weekly?scheduleWeekdays[value]:value}</button>`).join('');
      confirm.disabled=selected===undefined;
    }
    const trigger=host.querySelector('.fu-schedule-trigger');
    dialog.addEventListener('close',()=>{
      trigger.setAttribute('aria-expanded','false');
      dialog.remove();
      const focus=trigger.isConnected?trigger:host.querySelector('.fu-schedule-trigger');
      focus?.focus({preventScroll:true});
    },{once:true});
    dialog.addEventListener('click',event=>{
      event.stopPropagation();
      if(event.target===dialog)return dialog.close();
      const button=event.target.closest('button');
      if(!button||button.disabled)return;
      if(button===confirm){
        s.values.schedule={...schedule,month,[repeat]:[selected]};
        dialog.close();
        remember();redraw();
        host.querySelector('.fu-schedule-trigger')?.focus({preventScroll:true});
      }else if(button.dataset.scheduleMonth){
        month=Number(button.dataset.scheduleMonth);
        if(selected>daysInScheduleMonth(month))selected=undefined;
        paint();
        months.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      }else{
        selected=Number(button.dataset.scheduleDay);
        grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
        button.setAttribute('aria-pressed','true');
        confirm.disabled=false;
        focusVisibleChoice(button);
      }
    });
    paint();
    host.append(dialog);
    trigger.setAttribute('aria-expanded','true');
    dialog.showModal();
    focusVisibleChoice(grid.querySelector('[aria-pressed=true]'));
  }

  function categoryOperations(d,category,month){
    return d.operations.filter(o=>!o.cancelled&&!o.pending&&
      (o.kind===category.type||category.type==='expense'&&o.kind==='refund')&&
      (!month||o.date.startsWith(month))&&
      o.allocations.some(a=>a.categoryId===category.id||budget.categoryRoot(d,a.categoryId)===category.id));
  }

  function renderCategory(s,d){
    const root=currentCategory(s.id);
    if(!root)return list('Категория',ui.empty('Категория недоступна.'));
    const children=d.categories.filter(c=>c.parentId===root.id&&!c.archived&&!c.mergedInto)
      .sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    const category=children.find(c=>c.id===s.childId)||root;
    const fromSummary=s.page==='summary-category';
    const month=s.month||todayMonth();
    const overview=root.type==='expense'?budget.monthlyOverview(d,month):null;
    const totals=overview?.categories.find(item=>item.id===root.id);
    const hasPlan=totals&&overview.expected>0&&(budget.distributionConfigured(d,month)||overview.paymentMinimums.byCategory.has(root.id));
    const minimum=overview?.paymentMinimums.byCategory.get(root.id);
    const figures=hasPlan?ui.panel(ui.pair('План на категорию',totals.plan)+ui.pair('Потрачено',totals.spent)+
      ui.budgetBar(totals.plan,totals.spent)+
      ui.shareBreakdown('Сколько выделено из поступлений',
        ui.pair('Выделено из поступивших доходов',totals.funded)+
        `<span class="fr-budget-bar fr-category-funding" aria-hidden="true"><span style="width:${totals.plan?Math.min(1,totals.funded/totals.plan)*100:0}%"></span></span>`+
        ui.small('Шкала показывает, сколько из запланированной суммы уже выделено из поступившего дохода.'))):
      fromSummary&&totals?ui.panel(ui.pair('Потрачено',totals.spent)):'';
    const share=(hasPlan||minimum)&&!root.deletedAt?ui.link('Изменить распределение доходов',fromSummary?'summary-category-edit':'share',root.id):'';
    const choices=children.length?`<section class="fr-category-views" aria-label="Подкатегории">
      <h2 class="fr-section-title">Подкатегории</h2>
      ${ui.choice('Все операции категории','category-view','',category===root)}
      ${children.map(child=>ui.choice(child.name,'category-view',child.id,category===child)).join('')}
    </section>`:'';
    const operations=categoryOperations(d,category,s.month);
    const menuAction=fromSummary?'summary-category-more':'category-detail-more';
    const side=root.deletedAt?'':`<button type="button" class="fr-category-new" data-section-action="${menuAction}"
      aria-label="Действия с категорией" aria-haspopup="dialog">${icon('ellipsis')}</button>`;
    return list(root.name,figures+(minimum?ui.paymentMinimum(minimum):'')+share+choices+
      `<section class="fr-category-records"><h2 class="fr-section-title">${category.type==='expense'?'Расходы':'Поступления'}</h2>
      ${operationRows(d,operations,'',category.id)}</section>`,side,fromSummary?ui.monthControl(month):'');
  }

  function categoryResults(s) {
    const d=doc(), month=todayMonth();
    const goals=new Set(budget.savings(d).filter(goal=>!goal.closed).map(goal=>goal.categoryId));
    const parents=d.categories.filter(c=>!c.parentId&&!c.archived&&!c.mergedInto&&
      (s.tab==='savings'?goals.has(c.id):c.type===s.tab&&!goals.has(c.id)))
      .sort((a,b)=>Number(budget.rateAt(d,b.id,month)>0)-Number(budget.rateAt(d,a.id,month)>0)||a.name.localeCompare(b.name,'ru'));
    const parentIds=new Set(parents.map(category=>category.id));
    const children=d.categories.filter(child=>parentIds.has(child.parentId)&&!child.archived&&!child.mergedInto)
      .sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    const overview=s.tab==='expense'&&budget.distributionConfigured(d,month)&&incomeForMonth(month).length
      ?budget.monthlyOverview(d,month):null;
    const rows=categoryTiles([...parents,...children],{query:s.query,expanded:expandedCategories(),row:(category,child)=>{
      const budgetRow=overview?.categories.find(row=>row.id===category.id);
      return categoryTileButton(category,`data-section-action="category" data-id="${esc(category.id)}"`,{
        child,detail:budgetRow?`<span class="fr-category-metrics">${ui.small(sharePercentFormat.format(budgetRow.bps/100)+'%')}${ui.moneyLabel(budgetRow.plan-budgetRow.spent)}</span>`:''
      });
    }});
    return rows||(s.query.trim()?ui.link('Создать «'+s.query.trim()+'»','category-new'):ui.empty('Категорий пока нет.'));
  }

  function renderPayments(s) {
    const d=doc(), from=s.month+'-01', to=budget.monthEnd(s.month);
    const activePlans=payments.paymentPlans(d);
    const templates=(d.payments?.names||[]).map(name=>ui.link(name,'payment-template',name,ui.small('Настроить заново'))).join('');
    const cards=cardRows(d,s.month,s.tab==='due'&&s.month===todayMonth());
    if(!activePlans.length&&!templates&&!d.accounts.some(isCredit)){
      const hasAccount=true;
      return intro('payments',hasAccount?'payment-new':'payment-add-account',hasAccount?'Создать платёж':'Добавить счёт',{detail:hasAccount?'':'Сначала добавьте счёт для оплаты.'});
    }
    let content='';
    if (s.tab==='planned') {
      const plans=activePlans.sort((a,b)=>a.versions.at(-1).name.localeCompare(b.versions.at(-1).name,'ru'));
      const rows=(paused)=>plans.filter(p=>p.pauses.some(v=>!v.to)===paused).map(p=>{
        const v=p.versions.filter(v=>v.from<=to).at(-1)||p.versions[0];
        return ui.ledgerRow(v.name,'payment-plan',p.id,v.amount,ui.small(dateText(v.start)));
      }).join('');
      const paused=rows(true);
      content=rows(false)+(paused?ui.panel('<h2 class="fr-section-title">Приостановленные</h2>'+paused):'');
    } else if (s.tab==='paid') {
      const groups=new Map();
      for (const {operation:o,occurrence:r} of payments.paymentHistory(d)) {
        if (r.planDeleted||o.cancelled||!o.date.startsWith(s.month)) continue;
        const group=groups.get(r.id)||{r,sum:0,date:o.date};
        group.sum+=o.amount;
        groups.set(r.id,group);
      }
      content=[...groups.values()].map(({r,sum,date:paid})=>ui.ledgerRow(r.name,'payment-detail',r.id,sum,ui.small(dateText(paid)))).join('');
    } else {
      const due=payments.paymentDue(d,s.month,date()).filter(r=>s.month>=todayMonth()||r.date>=from);
      if(!s.selecting)due.push(...cards.filter(r=>r.remaining));
      content=due.sort((a,b)=>a.date.localeCompare(b.date)).map(r=>r.card?
        ui.ledgerRow(r.name,'account',r.id,r.amount,ui.small('Кредитка · '+dateText(r.date))+(r.date<date()?'<span class="fr-overdue">Просрочено</span>':'')):
        ui.ledgerRow(r.name,s.selecting?'payment-batch-toggle':'payment-detail',r.id,r.remaining,
        `<span class="fr-payment-meta">${ui.small(dateText(r.date))}
        ${r.overdue?'<span class="fr-overdue">Просрочено</span>':''}</span>`,s.selecting?s.selected.includes(r.id):undefined)).join('');

    }
    if(!s.selecting&&s.tab!=='due')content=cards.filter(r=>s.tab==='paid'?r.paid:r.remaining).map(r=>ui.ledgerRow(r.name,'account',r.id,r.amount,ui.small((r.paid?'Погашено · ':'Кредитка · ')+dateText(r.date)))).join('')+content;
    return `<div class="fr-payment-screen ${s.tab==='planned'?'fr-payment-screen--planned':''}">`+
      heading('Платежи','',ui.plus('payment-new','Новый платёж'))+ui.monthControl(s.month)+
      ui.body((s.tab==='planned'||!activePlans.length?templates:'')+(content||(!templates?ui.empty('Платежей пока нет.'):'')))+
      (s.selecting?`<div class="fr-payment-tab-island fr-batch-island">${ui.actionButton('Действия · '+s.selected.length,'batch-menu')}${ui.actionButton('Снять выбор','batch-exit')}</div></div>`:
      `<div class="fr-payment-tab-island"><div class="fr-payment-tab-top" role="group" aria-label="План платежей">${ui.tabs([['planned','Запланированные']],s.tab)}
      <button type="button" class="fr-calendar-toggle" data-section-action="payment-calendar"
        aria-label="Календарь платежей">${ui.calendarIcon()}</button></div>
        <div class="fr-payment-facts" role="group" aria-label="Состояние оплаты">${ui.tabs([['due','К оплате'],['paid','Оплаченные']],s.tab)}</div></div></div>`);
  }

  function renderPaymentCalendar(s){
    const occurrences=[...payments.paymentOccurrences(doc(),s.month+'-01',budget.monthEnd(s.month)),...cardRows(doc(),s.month)];
    const day=s.days[s.month];
    const grid=calendarDays(Number(s.month.slice(0,4)),Number(s.month.slice(5,7))-1,day,date(),
      {filterAction:'payment-day',marked:new Set(occurrences.map(row=>row.date))});
    const rows=occurrences.filter(row=>!day||row.date===day)
      .map(row=>ui.ledgerRow(row.name,row.card?'account':'payment-detail',row.id,row.amount,ui.small(dateText(row.date)))).join('');
    return heading('Календарь платежей','',ui.plus('payment-new','Новый платёж'))+
      `<div class="fr-section-calendar fu-date-calendar fr-payment-calendar">${ui.monthControl(s.month)}
        <div data-calendar-swipe>${grid}</div></div>`+
      ui.body(`<div class="fr-payment-calendar-list-title"><h2 class="fr-section-title">${day?dateText(day):'Платежи за месяц'}</h2>
      ${day?`<button type="button" data-section-action="payment-day" data-id="${esc(day)}">Весь месяц</button>`:''}</div>
      ${rows||ui.empty(day?'На этот день платежей нет.':'В этом месяце платежей нет.')}`);
  }

  function visibleFields(s) {
    if(s.dynamic==='payment-fact'){
      const statement=statementPayment(currentAccount(s.values.accountId));
      return s.fields.filter(f=>f.key!=='creditDueDate'||statement)
        .map(f=>f.key==='creditDueDate'?{...f,min:s.values.date}:f);
    }
    if (s.dynamic==='credit-settings'||(s.dynamic==='account'&&(s.selectedType||s.values.kind)==='credit')){
      return s.fields.filter(f=>!['days','months'].includes(f.key)||f.key===s.values.mode)
        .map(f=>f.key==='limit'?{...f,required:true}:f);
    }
    if (s.dynamic==='account') return s.fields.filter(f=>!['limit','mode','days','months','openingDue'].includes(f.key));
    if(s.dynamic==='income'){
      const {repeat,schedule}=s.values;
      return s.fields.filter(f=>(f.key!=='schedule'||repeat!=='daily')&&
        (f.key!=='accountId'||doc().accounts.some(a=>!a.archived&&!isCredit(a))))
        .map(f=>f.key==='schedule'?{...f,label:scheduleList(repeat,schedule[repeat],schedule.month)||scheduleTitles[repeat]}:f);
    }
    return s.fields;
  }

  function refreshChoice(action,id){
    remember();redraw();
    focusVisibleChoice(choiceControl(action,id));
  }
  function action(name,id='') {
    if (busy) return;
    const s=state();
    const control=choiceControl(name,id);
    if(s&&control&&(id||control.matches('[aria-pressed],[aria-selected]'))){
      s.choiceFocus={action:name,id};
    }
    switch (name) {
      case 'intro-later': return pop();
      case 'back': return back();
      case 'reset-options': return enter(name);
      case 'reset-financial': return reviewReset(quickClear);
      case 'reset-all': return reviewReset(null);
      case 'reset-custom': return form('Настроить очистку',[
        check('categories','Сохранить категории'),
        check('plans','Сохранить планы доходов'),
        choices('payments','Платежи',[['keep','Сохранить настройки платежей'],['names','Сохранить только названия'],['remove','Удалить платежи']])
      ],quickClear,options=>reviewReset({...options}),{submitLabel:'Далее'});
      case 'reset-final': return enter(name,{owner:s});
      case 'reset-apply': return dataTask(()=>s.owner.options?ledger.clearFinancial(s.owner.expected,s.owner.options):ledger.resetAll(s.owner.expected),redraw);
      case 'transfer-start': return transferForm(s.from);
      case 'transfer-add-account':
        return newAccount({selectedType:'bank',created:()=>{if(canTransfer())return transferForm(s.from);redraw();}});
      case 'payment-add-account': return newAccount({selectedType:'bank',created:()=>paymentForm()});
      case 'repay-add-account':
        return newAccount({selectedType:'bank',created:()=>{stack.pop();return repayCard(s.id);}});
      case 'cards-list': return enter('credit-intro');
      case 'credit-new': return newAccount({selectedType:'credit'});
      case 'account-type-set': return newAccount({selectedType:id});
      case 'distribution-start':
        if(!incomeForMonth(s.month).length&&!budget.monthlyPaymentMinimums(doc(),s.month).total)
          return enter('distribution-intro',{month:s.month});
        return openShare();
      case 'distribution-add-plan': return incomeForm();
      case 'account-primary-pick':
        if(id===s.primary)return pop();
        if(currentAccount(id)&&!currentAccount(id).archived)return commit('account.primary',d=>budget.setPrimaryAccount(d,id));
        return;
      case 'month': {
        const next=new Date(s.month+'-01T12:00:00Z');
        next.setUTCMonth(next.getUTCMonth()+Number(id));
        const month=next.toISOString().slice(0,7);
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||Number(month.slice(0,4))<100) return;
        if(s.page==='distribution'){
          if(dirty(s))return enter('discard',{onDiscard:()=>changeShareMonth(s,month)});
          return changeShareMonth(s,month);
        }
        if(s.page==='payment-calendar')s.days={};
        s.month=month;s.scroll=0;s.selecting=false;s.selected=[];s.selection=undefined;return redraw();
      }
      case 'tab': remember();s.tab=id;s.scroll=0;s.selecting=false;s.selected=[];return redraw();
      case 'resume': return pop();
      case 'discard':
        stack.pop();
        return s.onDiscard ? s.onDiscard() : pop();
      case 'confirm': return commit(s.action,s.fn,s.done||pop);
      case 'backup-export': return form('Сохранить резервную копию',[backupPassword],{},v=>{
        const password=v.password;v.password='';
        let file;
        return dataTask(async()=>{file=await ledger.exportBackup(password);},
          ()=>{stack.pop();enter('backup-ready',{download:URL.createObjectURL(file),owner:s});});
      },{submitLabel:'Подготовить копию',insideBefore:ui.panel('<p>Задайте пароль копии, минимум 12 символов.</p>')});
      case 'backup-restore': return form('Восстановить из копии',[backupFile,backupPassword],{},v=>{
        const {backup,password}=v;v.password='';
        return dataTask(async()=>{await ledger.restoreBackup(backup,password);localStorage.setItem(ledger.dataUsedKey,'1');},()=>location.reload());
      },{submitLabel:'Заменить данные',danger:true,insideBefore:ui.panel('<p>Данные из копии заменят текущие данные приложения.</p>')});
      case 'summary-expense-result':
      case 'summary-more': return enter(name,{month:s.month});
      case 'trend': return enter(name,{month:s.month});
      case 'trend-month': {
        remember();
        s.month=s.month===id?null:id;
        redraw();
        host.querySelector(`[data-section-action="trend-month"][data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
        return;
      }
      case 'trend-summary': if(s.month)return enter('summary',{month:s.month});return;
      case 'summary-history': case 'summary-expenses': return enter(name,{month:s.month});
      case 'summary-income-category':
      case 'summary-category': return enter(name,{id,month:s.month});
      case 'summary-category-more': return actionSheet(ui.actionButton('Изменить долю плана','summary-category-edit'),{trigger:control});
      case 'summary-category-edit': return openShare(s.id);
      case 'summary-plans': return enter('income-plans',{month:s.month,tab:'active'});
      case 'summary-payments': return enter('payments',{month:s.month,tab:'due',selected:[]});
      case 'summary-accounts': return enter('accounts',{tab:'active'});
      case 'received': return enter('received',{month:s.month});
      case 'money': return enter('money');
      case 'savings': return enter('savings');
      case 'form-category-open': {
        const {kind}=s.fields.find(field=>field.type==='category-picker');
        return enter('form-categories',{owner:s,kind,query:'',selection:s.values.categoryId,showCreate:false});
      }
      case 'form-category-menu':
        s.showCreate=!s.showCreate;
        return showCategoryActions(host,s.showCreate);
      case 'form-category-select': {
        const category=currentCategory(id);
        if(!category||category.archived||category.mergedInto||category.type!==s.kind)return;
        s.owner.values.categoryId=id;
        s.owner.fields.find(f=>f.key==='categoryId').options=categoryOptions(s.kind);
        return pop();
      }
      case 'form-subcategory-parent': s.showCreate=false;return enter(name,{kind:s.kind,query:s.query});
      case 'form-subcategory-pick': return action('form-category-new',id);
      case 'form-category-new': {
        const categoryId=uid();
        s.showCreate=false;
        return form(id?'Новая подкатегория':'Новая категория',[text('name','Название')],{name:s.query||''},v=>commit('category.add',
          d=>addCategory(d,{id:categoryId,name:v.name.trim(),type:s.kind,parentId:id||null}),()=>{
            stack.pop();
            if(state().page==='form-subcategory-parent')stack.pop();
            state().query='';
            return action('form-category-select',categoryId);
          }));
      }
      case 'form-account': return enter('form-accounts',{owner:s,options:s.fields.find(field=>field.key==='accountId').options,accountId:s.values.accountId});
      case 'form-account-select': {
        const account=currentAccount(id);
        if(!s.options.some(([accountId])=>accountId===id)||!account||account.archived)return;
        const value=String(s.owner.values.amount||'');
        const amount=validAmount(value.replace('.',','))?money(value):0;
        if(paymentShortfall(account,amount,s.owner.paymentRecord)){
          s.accountId=id;return refreshChoice(name,id);
        }
        if(s.owner.values.accountId!==id)s.owner.values.creditDueDate='';
        s.owner.values.accountId=id;return pop();
      }
      case 'share-scope-pick': s.scope=id;return refreshChoice(name,id);
      case 'share-scope-next': if(s.scope)return applyShareScope(s,s.scope);return;
      case 'distribution': {
        const month=s.month||todayMonth();
        const d=doc();
        if(!budget.monthlyPaymentMinimums(d,month).total&&
          (!incomeForMonth(month).length||(!budget.distributionConfigured(d,month)&&!used('distribution'))))
          return enter('distribution-intro',{month});
        return openShare();
      }
      case 'payment-distribution': return openShare(null,id);
      case 'share': case 'share-detail': return openShare(id);
      case 'section-save-share': return saveShare(s);
      case 'toggle-savings': return toggleSummarySavings();
      case 'category': {
        const category=currentCategory(id);
        if(!category)return;
        return enter(name,{id:category.parentId||id,childId:category.parentId?id:'',month:s.month});
      }
      case 'category-view': {
        s.childId=id;
        return refreshChoice(name,id);
      }
      case 'category-ops': return enter(name,{id,month:s.page==='summary'||s.page==='summary-expenses'?s.month:null});
      case 'category-more': return categoryActions(false);
      case 'income-plans-archive': return enter(name,{month:s.month});
      case 'income-month-receipts': return enter(name,{month:s.month});
      case 'income-plans-more': return actionSheet(ui.actionButton('Добавить запланированный доход','income-new')+
        ui.actionButton('Поступления','income-month-receipts')+ui.actionButton('Архив','income-plans-archive')+
        (linkableIncome().length?ui.actionButton('Связать записанный доход','income-link-source'):''));
      case 'category-detail-more': return categoryActions(true,control);
      case 'category-parent': return enter(name,{selection:''});
      case 'category-parent-pick': {
        const parent=currentCategory(id);
        if(parent&&!parent.archived&&!parent.parentId)return categoryForm(parent.id,parent.type);
        return;
      }
      case 'category-type-new': return enter('category-type-picker');
      case 'category-type-pick': return id==='savings'?goalForm():categoryForm(null,id);
      case 'category-new': return s.tab==='savings'?goalForm():categoryForm();
      case 'category-add-child': return enter('category-parent',{selection:''});
      case 'subcategory-new': {
        const parent=currentCategory(id);
        if(parent&&!parent.parentId)return categoryForm(parent.id,parent.type);
        return enter('category-parent',{selection:''});
      }
      case 'category-rename': {const c=currentCategory(id||s.id);return categoryForm(c.parentId,c.type,c);}
      case 'category-delete': {
        const c=currentCategory(id);
        const children=doc().categories.some(child=>child.parentId===id&&!child.deletedAt);
        const subject=c.parentId?'подкатегорию':'категорию';
        const message=children?'Категория и её подкатегории будут удалены. Записанные операции сохранятся.':
          'Записанные операции сохранятся со своими названиями категорий.';
        return removeEntity('Удалить '+subject+' «'+c.name+'»?',message,'Удалить '+subject,
          'category.delete',d=>deleteCategory(d,id,date()),c.parentId?()=>{s.childId='';pop();}:undefined);
      }
      case 'context-operation': {
        const c=currentCategory(s.id);
        return startOperation(c.type,{categoryId:c.id,categoryRoot:c.parentId||c.id});
      }
      case 'goal': return enter(name,{id});
      case 'goal-manage': return actionSheet(ui.actionButton('Добавить расход','goal-expense')+
        ui.actionButton('Изменить цель','goal-edit')+ui.actionButton('Цель достигнута','goal-close')+
        ui.deleteButton('Удалить накопление','goal-delete',s.id));
      case 'goal-delete': return removeEntity('Удалить накопление?',
        'Карточка цели исчезнет. Оставшиеся деньги снова будут доступны, а записанные операции сохранятся.',
        'Удалить накопление','savings.delete',d=>{
          budget.closeSavings(d,id,date());
          deleteCategory(d,id,date());
        });
      case 'closed-goal': return enter(name,{id});
      case 'closed-goal-manage': return actionSheet(ui.deleteButton('Удалить накопление','goal-delete',s.id));
      case 'savings-more': return actionSheet(ui.actionButton('Завершённые цели','goal-history'));
      case 'goal-new': return goalForm();
      case 'goal-history': return enter(name);
      case 'goal-edit': return goalForm(budget.savings(doc()).find(g=>g.categoryId===s.id));
      case 'goal-expense': return startOperation('expense',{categoryId:s.id,categoryRoot:s.id});
      case 'goal-close': return confirm('Цель достигнута?', 'Цель появится в завершённых целях. Оставшиеся деньги снова доступны.', 'Цель достигнута',
        'savings.close',d=>budget.closeSavings(d,s.id,date()),()=>{stack.splice(-2,2,{page:'goal-history',scroll:0,error:''});redraw();});
      case 'account': case 'account-history': return enter(name,{id});
      case 'account-panel-more': case 'account-panel-actions': case 'account-panel-info': {
        const panel=name.split('-').at(-1);
        s.accountPanel=s.accountPanel===panel?'':panel;remember();return redraw();
      }
      case 'account-panel-close': {
        const node=host.querySelector('.fr-account-popover');
        if(node?.dataset.closing)return;
        if(node){
          node.dataset.closing='true';
          node.parentElement.dataset.closing='true';
        }
        return animatePopover(node,true,{stationary:true}).then(()=>{
          if(state()!==s)return;
          const panel=s.accountPanel;s.accountPanel='';remember();redraw();
          host.querySelector('[data-section-action="account-panel-'+panel+'"]')?.focus({preventScroll:true});
        });
      }
      case 'accounts-more': return actionSheet((doc().accounts.some(a=>!a.archived)?ui.actionButton('Выбрать основной счёт','account-primary-picker'):'')+
        ui.actionButton('Архив','accounts-archive'));
      case 'accounts-archive': return enter(name);
      case 'account-primary-picker': return enter(name,{primary:budget.primaryAccount(doc())?.id});
      case 'payment-refund': return refundForm(doc().operations.find(o=>o.id===s.id));
      case 'refund-original': return openExistingRecord(id);
      case 'refund-cancel': return confirm('Отменить возврат?','Расход увеличится на сумму возврата.','Отменить возврат','operation.cancel',d=>cancelOperation(d,s.id));
      case 'refund-full': {
        s.values.amount=numeric(s.refundMax);remember();return redraw();
      }
      case 'repay-scope': {
        const {credit,months}=s.repayOptions(s.values);
        s.repayMonth=id;s.values.amount=numeric(id==='all'?credit.debt:months.get(id));remember();return redraw();
      }
      case 'opening-debt-add': {
        if(s.openingDebtCount>=100)return;
        s.openingDebtCount++;
        if(s.dynamic!=='account')s.fields=openingDebtFields(s.openingDebtCount);
        remember();return redraw();
      }
      case 'credit-periods': return enter(name,{id:s.id});
      case 'credit-opening': return openingDebtForm(currentAccount(s.id));
      case 'account-primary': return commit('account.primary',d=>budget.setPrimaryAccount(d,id||s.id),redraw);
      case 'account-new': return enter('account-type');
      case 'account-transfer': return transferForm(s.id);
      case 'account-rename': return form('Название счёта',[text('name','Название')],{name:accountName(s.id)},
        v=>commit('account.rename',d=>{
          const a=d.accounts.find(a=>a.id===s.id);
          if(a.name===v.name.trim())return false;
          d.accountEdits.push({id:uid(),at:new Date().toISOString(),accountId:a.id,before:{...a}});
          rename(d,'accounts',s.id,v.name);
        }));
      case 'account-reconcile': {
        const id=uid();
        return form('Сверка остатка',[number('amount','Фактический остаток'),day('date','Дата')],
          {amount:numeric(ledger.fact().balances[s.id]),date:date()},
          v=>commit('account.reconcile',d=>reconcileAccount(d,s.id,money(v.amount),v.date,id)));
      }
      case 'account-archive': return confirm('Архивировать счёт?', 'История операций сохранится.', 'Архивировать',
        'account.archive',d=>{
          const wasPrimary=budget.primaryAccount(d)?.id===s.id;
          archive(d,'accounts',s.id);
          const replacement=wasPrimary&&budget.primaryAccount(d);
          if(replacement)budget.setPrimaryAccount(d,replacement.id);
        });
      case 'account-restore': return confirm('Восстановить счёт?', 'Счёт снова будет доступен для операций.', 'Восстановить счёт',
        'account.restore',d=>restoreAccount(d,s.id));
      case 'account-delete': {
        const account=currentAccount(s.id);
        const credit=isCredit(account);
        const reserved=doc().goals?.reserves.some(r=>r.accountId===account.id&&!r.archived);
        const message='Счёт исчезнет из списка и архива. Все его операции останутся в истории. '+
          (credit?'Остаток и долг по карте перестанут учитываться в FinRate. Долг перед банком сохранится.':
            'Остаток перестанет учитываться в FinRate.')+
          (reserved?' Резервы на этом счёте будут закрыты.':'');
        return removeEntity('Удалить счёт «'+account.name+'»?',message,'Удалить счёт',
          'account.delete',d=>deleteAccount(d,s.id,date()));
      }
      case 'credit-repay':
        return repayCard(s.id);
      case 'credit-purchase': return startOperation('expense',{accountId:s.id});
      case 'credit-settings': return creditSettings(currentAccount(s.id));
      case 'credit-statement': return form('Сумма по выписке',[number('amount','К оплате'),day('dueDate','Срок')],{dueDate:date()},
        v=>commit('credit.statement',d=>setStatement(d,s.id,{amount:money(v.amount),dueDate:v.dueDate})));
      case 'transfer-next': return transferAmount(s,()=>{
        stack.pop();
        enter('transfer-review',{draft:s.draft,operation:s.operation,creditSource:s.creditSource,title:s.title,funding:s.funding});
      });
      case 'transfer-source': case 'transfer-target':
        if(s.funding&&name==='transfer-target')return;
        const field=name==='transfer-source'?'accountId':'toAccountId';
        return enter('transfer-picker',{owner:s,field,selection:s.draft[field]});
      case 'transfer-pick': {
        const account=currentAccount(id),draft=s.owner.draft;
        const other=s.field==='accountId'?draft.toAccountId:draft.accountId;
        if(!account||account.archived||id===other||(isCredit(account)&&(s.field!=='accountId'||id!==s.owner.creditSource)))return;
        draft[s.field]=id;
        return pop();
      }
      case 'transfer-swap': {
        const {accountId,toAccountId}=s.draft;
        if(!accountId||!toAccountId||isCredit(currentAccount(accountId))||s.funding)return;
        Object.assign(s.draft,{accountId:toAccountId,toAccountId:accountId});
        return redraw();
      }
      case 'transfer-edit-amount': return transferAmount(s,pop);
      case 'transfer-accept':
        if(validAmount(s.buffer)){
          s.owner.draft.amount=normalizedAmount(s.buffer);
          return s.done();
        }
        return;
      case 'transfer-edit-date': return form('Дата перевода',[day('date','Дата')],s.draft,v=>{s.draft.date=v.date;pop();});
      case 'transfer-save': return saveTransfer(s);
      case 'transfer-edit': {
        const o=doc().operations.find(o=>o.id===s.id);return isCredit(currentAccount(o.toAccountId))?repayCard(o.toAccountId,o):transferForm(o.accountId,o.toAccountId,o);
      }
      case 'transfer-cancel': return confirm('Отменить перевод?', 'Остатки счетов будут пересчитаны.', 'Отменить перевод',
        'transfer.cancel',d=>cancelOperation(d,s.id),()=>{stack.pop();pop();});
      case 'normal-income': return startOperation('income',{onSaved:()=>{stack=[];exit();}});
      case 'planned-income': return enter('income-due',{month:todayMonth()});
      case 'income-plans-manage': return enter('income-plans',{month:todayMonth()});
      case 'income-show-month': s.month=id;s.scroll=0;return redraw();
      case 'income-due-pick': return receipt(incomeRow(id),true);
      case 'receipt-account-select':
        if(!id||draftReceiptAccount(id)===id)return s.accept(id||null);
        return;
      case 'income-direct-pick': return directPlannedReceipt(incomeRow(id));
      case 'income-direct-edit': {
        const field=id==='amount'?number('amount','Сумма'):{...day('date','Дата'),max:date()};
        return form(field.label,[field],s.values,values=>{
          if(id==='amount'){
            asAmount(values.amount);
            if(values.amount!==s.values.amount)s.final=undefined;
          }
          s.values={...s.values,...values};
          return pop();
        },{submitLabel:'Готово'});
      }
      case 'income-direct-account': return enter('receipt-account',{accountId:s.values.accountId,accept:accountId=>{
        s.values.accountId=accountId;
        return pop();
      }});
      case 'income-direct-final': s.final=id==='complete';return refreshChoice(name,id);
      case 'income-direct-save': {
        if(asAmount(s.values.amount)<s.row.remaining&&s.final===undefined)return;
        return commit('income.receipt',d=>income.confirmPlannedIncome(d,s.row.id,
          {...amountEntry(s.operationId,'income',s.values,s.row.categoryId),today:date()},{final:s.final===true}),()=>{
          stack=[];exit();
        });
      }
      case 'income-review-save': return s.save();
      case 'income-link-source': return enter(name);
      case 'income-link-source-pick': {
        const operation=linkableIncome().find(o=>o.id===id);
        if(operation)return enter('income-link-target',{operationId:id,month:operation.date.slice(0,7)});
        return;
      }
      case 'income-link-target-pick': return linkIncome(incomeRow(id),s.operationId);
      case 'income-receipt-part': case 'income-receipt-full': return s.onChoice(name==='income-receipt-full');
      case 'income-schedule': return openIncomeSchedule(s);
      case 'income-new': return incomeForm();
      case 'income-source': case 'income-occurrence': return enter(name,{id,month:s.month});
      case 'income-edit': return incomeForm(doc().planning.incomes.find(p=>p.id===s.id));
      case 'income-stop': return enter('income-stop-choice',{id:s.id});
      case 'income-stop-keep': case 'income-stop-close':
        return commit('income.archive',d=>income.stopIncomePlan(d,s.id,date(),{closePending:name==='income-stop-close'}));
      case 'income-restore': return commit('income.restore',d=>income.restoreIncomePlan(d,s.id,date()));
      case 'income-delete': return removeEntity('Удалить план дохода?',
        'Оставшиеся ожидания закроются. Записанные поступления и остатки счетов сохранятся.',
        'Удалить план дохода','income.delete',d=>income.stopIncomePlan(d,s.id,date(),{remove:true}));
      case 'income-receipt': return receipt(incomeRow(s.id));
      case 'income-link-list': return enter(name,{id:s.id,month:s.month,remaining:incomeRow(s.id).remaining});
      case 'income-link': return linkIncome(incomeRow(s.id),id);
      case 'income-unlink': return confirm('Отвязать от плана?', 'Поступление и его дата сохранятся. План будет пересчитан.',
        'Отвязать','income.unlink',d=>income.unlinkIncome(d,s.id,id),pop);
      case 'income-close': return confirm('Больше не ожидаю', 'Оставшаяся сумма ожидания будет закрыта.', 'Закрыть ожидание',
        'income.close',d=>income.closeIncomeOccurrence(d,s.id),pop);
      case 'payment-template': return paymentForm(null,null,id);
      case 'payment-template-delete': return removeEntity('Удалить шаблон «'+id+'»?',
        'Название исчезнет из сохранённых шаблонов платежей.',
        'Удалить шаблон','payment.name-delete',d=>payments.deletePaymentName(d,id));
      case 'payment-new': return paymentForm();
      case 'payment-calendar': return enter(name,{month:s.month,days:{}});
      case 'payment-batch-toggle':
        s.selected=s.selected.includes(id)?s.selected.filter(value=>value!==id):[...s.selected,id];
        return refreshChoice(name,id);
      case 'payment-day':
        s.days??={};s.days[s.month]=s.days[s.month]===id?null:id;s.scroll=0;return redraw();
      case 'payment-plan': case 'payment-detail': case 'payment-record': return enter(name,{id,month:s.month});
      case 'payment-plan-edit': return paymentForm(doc().payments.plans.find(p=>p.id===s.id));
      case 'payment-pause': {
        const paused=doc().payments.plans.find(p=>p.id===s.id).pauses.some(p=>!p.to);
        return commit('payment.pause',d=>payments.setPaymentPaused(d,s.id,!paused,date()),redraw);
      }
      case 'payment-delete': {
        const plan=payments.paymentPlans(doc()).find(p=>p.id===id);
        if(!plan)return;
        const latest=plan.versions.at(-1);
        const message=(latest.repeat==='once'?'Платёж исчезнет из списка и календаря.':
          'Вся серия исчезнет из списка и календаря, будущие платежи по ней прекратятся.')+
          ' Уже записанные оплаты останутся в «Операциях».';
        return removeEntity('Удалить платёж «'+latest.name+'»?',message,'Удалить платёж',
          'payment.delete',d=>payments.deletePaymentPlan(d,id,date()),()=>{
            const parent=stack.at(-3);
            if(parent?.page==='payments'){parent.selecting=false;parent.selected=[];}
            stack.pop();pop();
          });
      }
      case 'payment-edit': return paymentForm(null,payments.paymentOccurrence(doc(),s.id));
      case 'payment-bank': return form('Результат в банке',[choices('status','Результат',[['failed','Не прошёл'],['unknown','Не знаю']])],{status:'unknown'},
        v=>commit('payment.bank',d=>payments.setBankPaymentResult(d,s.id,v.status,date())));
      case 'payment-final': case 'payment-partial': {
        const choice=name==='payment-final';
        s.choice=s.choice===choice?undefined:choice;
        return refreshChoice(name,'');
      }
      case 'payment-future-yes': case 'payment-future-no':
        s.choice=name==='payment-future-yes';return refreshChoice(name,'');
      case 'payment-choice-next': if(s.choice!==undefined)return s.onChoice(s.choice);return;
      case 'pay': return paymentFact(payments.paymentOccurrence(doc(),s.id));
      case 'payment-fact-edit': {
        s.historyOpen=!!host.querySelector('details[open]');
        const o=doc().operations.find(o=>o.id===s.id);
        return paymentFact(payments.paymentLinkInfo(doc(),o.id).occurrence,o);
      }
      case 'payment-fact-cancel': return confirm('Отменить запись оплаты?', 'Расходы и состояние платежа будут пересчитаны.',
        'Отменить запись оплаты','payment.cancel',d=>cancelOperation(d,s.id),()=>{
          stack.pop();stack.pop();
          if(state()?.page==='payment-detail')pop();else if(stack.length)redraw();else exit();
        });
      case 'batch-start': s.selecting=true;s.selected=[id];return refreshChoice('payment-batch-toggle',id);
      case 'batch-menu': return batchMenu(s,{trigger:control});
      case 'batch-open': return enter('payment-detail',{id,month:s.month});
      case 'batch-exit': s.selecting=false;s.selected=[];return redraw();
      case 'batch': return batchPayment(s);
      case 'batch-edit': return paymentForm(null,payments.paymentOccurrence(doc(),s.selected[0]));
      case 'batch-item': return batchItem(s.items[Number(id)]);
      case 'batch-save': return saveBatch(s);
    }
  }

  function batchMenu(s,{id,trigger}) {
    const actions=id?
      ui.actionButton('Открыть платёж','batch-open',id)+ui.actionButton('Выбрать несколько','batch-start',id):
      ui.actionButton('Оплатить выбранные','batch','',{disabled:!s.selected.length})+
      (s.selected.length===1?ui.actionButton('Изменить выбранный платёж','batch-edit'):'');
    actionSheet(actions,{label:id?'Действия с платежом':'Действия с выбранными платежами',trigger,edge:'bottom'});
  }
  function batchPayment(s) {
    if (!s.selected.length) return;
    const items=s.selected.map(occurrenceId=>{
      const row=payments.paymentOccurrence(doc(),occurrenceId);
      return {id:uid(),row,values:{amount:numeric(row.remaining),date:date(),accountId:paymentAccountId(row.accountId)},reviewed:false};
    });
    enter('batch-review',{items,owner:s});
  }
  function batchItem(item) {
    const {row}=item;
    const finish=(v,final,changeFuture,depth)=>{
      item.values=v;item.final=final;item.changeFuture=changeFuture;item.reviewed=true;
      stack.splice(-depth);redraw();
    };
    form(row.name,paymentFields(),item.values,v=>{
      const input=paymentEntry(item.id,v,row.categoryId);
      if(v.date>date())fail('PAYMENT_DATE');
      const total=row.paid+input.amount;
      return finishPayment(row,total,(final,change,steps)=>finish(v,final,change,steps),'Далее');
    },{submitLabel:'Далее',dynamic:'payment-fact'});
  }
  function saveBatch(s) {
    return commit('payment.batch',d=>{
      const entries=s.items.map(({id,row,values,final})=>({
        occurrenceId:row.id,input:paymentEntry(id,values,row.categoryId),final
      }));
      const recorded=payments.confirmPayments(d,entries,date());
      if(recorded)for(const item of s.items.filter(item=>item.changeFuture)){
        const end=new Date(budget.monthEnd(item.row.originalDate.slice(0,7))+'T00:00:00Z');
        end.setUTCDate(end.getUTCDate()+1);
        payments.changePaymentFuture(d,item.row.id,{amount:item.row.paid+money(item.values.amount)},end.toISOString().slice(0,10),date());
      }
      return recorded;
    },()=>{s.owner.selecting=false;s.owner.selected=[];pop();});
  }



  function categoryActions(detail,trigger) {
    const s=state();
    const category=detail?currentCategory(s.childId||s.id):null;
    const isGoal=category&&doc().monthBudget?.goals.some(goal=>goal.categoryId===category.id);
    return actionSheet(category
      ? ui.actionButton('Переименовать','category-rename',category.id)+
        (category.parentId?'':ui.actionButton('Добавить подкатегорию','subcategory-new',category.id))+
        (isGoal?'':ui.deleteButton(category.parentId?'Удалить подкатегорию':'Удалить категорию','category-delete',category.id))
      : ui.actionButton('Добавить категорию','category-type-new')+ui.actionButton('Добавить подкатегорию','category-parent'),
    {trigger});
  }
  function actionSheet(actions,{label='Действия',trigger=document.activeElement,
    edge=(typeof trigger==='string'?host.querySelector(trigger):trigger)?.closest('.fr-header')?'top':'bottom',onDismiss}={}) {
    const dialog=document.createElement('dialog');
    dialog.className='fu-action-sheet';
    dialog.dataset.edge=edge;
    dialog.tabIndex=-1;
    dialog.setAttribute('aria-label',label);
    dialog.innerHTML='<div class="fu-sheet-inner">'+actions+'</div>'+
      '<button type="button" class="fr-section-secondary" data-dialog-primary data-sheet-close>Закрыть</button>';
    host.querySelector('.fr-screen').append(dialog);
    dialog.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(event.target===dialog||button?.matches('[data-sheet-close]'))closeAnimatedDialog(dialog);
      else if(button) {
        dialog.dataset.drillDown='true';
        dialog.close();
      }
    });
    dialog.addEventListener('close',()=>{
      dialog.remove();
      if(!dialog.dataset.drillDown)onDismiss?.();
      const focus=typeof trigger==='string'?host.querySelector(trigger):trigger;
      if(focus?.isConnected)focus.focus({preventScroll:true});
    },{once:true});
    dialog.oncancel=event=>{event.preventDefault();closeAnimatedDialog(dialog);};
    dialog.showModal();
    dialog.focus({preventScroll:true});
    animatePopover(dialog,false,{edge});
  }
  function layoutCategoryIsland(island) {
    if(!island)return;
    const tabs=[...island.querySelectorAll('[data-category-slide]')];
    const types=visibleCategoryTypes(doc());
    const active=types.findIndex(([id])=>id===state().tab);
    island.setAttribute('aria-valuenow',String(active+1));
    island.setAttribute('aria-valuetext',types[active][1]);
    const width=island.clientWidth;
    tabs.forEach((tab,index)=>{
      const step=index-active;
      const position=step?Math.sign(step)*(width/2+tab.offsetWidth/2-26+(Math.abs(step)-1)*width):0;
      tab.toggleAttribute('data-current',!step);
      tab.style.setProperty('--slide',position+'px');
    });
    island.style.setProperty('--highlight',tabs[active].offsetWidth+34+'px');
  }
  function stepCategory(island,step){
    const s=state();
    const types=visibleCategoryTypes(doc());
    const next=types[types.findIndex(([id])=>id===s.tab)+step]?.[0];
    if(!next)return;
    s.tabScroll??={};
    s.tabScroll[s.tab]=scroll().scrollTop;
    s.tab=next;
    s.expanded=[];
    host.querySelector('[data-section-results]').innerHTML=categoryResults(s);
    scroll().scrollTop=s.tabScroll[next]||0;
    island.classList.add('fu-carousel-move');
    layoutCategoryIsland(island);
  }
  let categorySlide;
  host.addEventListener('pointerdown',event=>{
    const island=event.target.closest('.fr-category-carousel');
    if(!island||!event.isPrimary||event.button!==0)return;
    categorySlide={id:event.pointerId,x:event.clientX,y:event.clientY,drift:0,island};
    island.setPointerCapture(event.pointerId);
    island.classList.add('is-dragging');
  });
  host.addEventListener('pointermove',event=>{
    if(categorySlide?.id!==event.pointerId)return;
    const {island,x,y}=categorySlide;
    const dx=event.clientX-x;
    categorySlide.drift=Math.max(categorySlide.drift,Math.hypot(dx,event.clientY-y));
    const types=visibleCategoryTypes(doc());
    const i=types.findIndex(([id])=>id===state().tab);
    const edge=dx>0?i===0:i===types.length-1;
    island.style.setProperty('--drag',(edge?0:Math.max(-56,Math.min(56,dx*0.58)))+'px');
  });
  function endCategorySlide(event){
    if(categorySlide?.id!==event.pointerId)return;
    const {island,x,y,drift}=categorySlide;
    categorySlide=null;
    island.classList.remove('is-dragging');
    island.style.removeProperty('--drag');
    if(event.type!=='pointerup')return;
    const dx=event.clientX-x,dy=event.clientY-y;
    if(Math.abs(dx)>=27&&Math.abs(dx)>=Math.abs(dy))return stepCategory(island,dx<0?1:-1);
    if(drift>9||Math.hypot(dx,dy)>9)return;
    const highlight=island.querySelector('.fr-category-carousel-highlight').getBoundingClientRect();
    if(x<highlight.left)stepCategory(island,-1);
    else if(x>highlight.right)stepCategory(island,1);
  }
  host.addEventListener('pointerup',endCategorySlide);
  host.addEventListener('pointercancel',endCategorySlide);
  host.addEventListener('keydown',event=>{
    const island=event.target.closest('.fr-category-carousel');
    if(!island||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    stepCategory(island,event.key==='ArrowRight'?1:-1);
  });
  function positionAccountPopover(){
    const popover=host.querySelector('.fr-account-popover');
    const anchor=host.querySelector('[data-section-action="account-panel-info"]');
    const screen=popover?.closest('.fr-screen');
    if(!anchor||!screen)return;
    const screenBox=screen.getBoundingClientRect(), anchorBox=anchor.getBoundingClientRect();
    popover.style.top=(anchorBox.bottom-screenBox.top+6)+'px';
    popover.style.right=Math.max(12,screenBox.right-anchorBox.right)+'px';
    popover.style.maxHeight=(screenBox.bottom-anchorBox.bottom-18)+'px';
  }
  function fitAccountContent(){
    const body=host.querySelector('.fr-account-static .np-body');
    if(!body)return;
    const list=body.querySelector('.fr-account-recent, .fr-account-periods');
    if(!list)return;
    const rows=[...list.children], more=body.querySelector('[data-section-action=credit-periods]');
    rows.forEach(row=>row.hidden=false);
    if(more)more.hidden=true;
    let bottom=body.getBoundingClientRect().bottom-6;
    if(more&&list.getBoundingClientRect().bottom>bottom){
      more.hidden=false;
      bottom-=more.getBoundingClientRect().height+8;
    }
    for(let i=0;i<rows.length;i++){
      const row=rows[i];
      const group=row.classList.contains('fr-operation-date');
      const last=group&&rows[i+1]?rows[i+1]:row;
      if(last.getBoundingClientRect().bottom<=bottom)continue;
      rows.slice(i).forEach(item=>item.hidden=true);
      break;
    }
  }
  function fitSummaryMoney() {
    const amount=host.querySelector('[data-fit-money]');
    if(!amount)return;
    amount.style.removeProperty('font-size');
    const size=parseFloat(getComputedStyle(amount).fontSize);
    const space=amount.clientWidth;
    if(space&&amount.scrollWidth>space)amount.style.fontSize=Math.floor(size*(space-1)/amount.scrollWidth*10)/10+'px';
  }
  function layoutViewport() {
    fitSummaryMoney();
    host.querySelectorAll('.fu-money-field,.fr-amount-display output').forEach(fitEntryMoney);
    layoutCategoryIsland(host.querySelector('.fr-category-carousel'));
    fitAccountContent();
  }
  new ResizeObserver(()=>{
    if(!document.documentElement.hasAttribute('data-fr-rotating'))layoutViewport();
  }).observe(host);

  let hold;
  const clearHold=()=>{clearTimeout(hold?.timer);hold=null;};
  host.addEventListener('pointerdown',event=>{
    const s=state();
    const row=event.target.closest('[data-section-action=payment-detail],[data-section-action=payment-batch-toggle]');
    if (!event.isPrimary||event.button!==0||s?.page!=='payments'||s.tab!=='due'||!row) return;
    clearHold();
    hold={x:event.clientX,y:event.clientY,timer:setTimeout(()=>{
      if(state()===s&&row.isConnected)batchMenu(s,{id:s.selecting?null:row.dataset.id,trigger:row});
    },480)};
  });
  host.addEventListener('pointermove',event=>{
    if (hold&&Math.hypot(hold.x-event.clientX,hold.y-event.clientY)>10) clearHold();
  });
  host.addEventListener('pointerup',event=>{
    clearHold();
  });
  host.addEventListener('pointerleave',clearHold);
  host.addEventListener('pointercancel',clearHold);
  host.addEventListener('contextmenu',event=>{
    if(state()?.page==='payments'&&event.target.closest('.fr-due-row'))event.preventDefault();
  });
  host.addEventListener('input',event=>{
    if (!event.target.closest('[data-section-page]')||!state()) return;
    const input=event.target,s=state();
    if(input.matches('[data-form-category-search]')){
      s.query=input.value;
      host.querySelector('[data-category-results]').innerHTML=categoryRows(doc(),s.kind,s.selection,s.query,'','form','',expandedCategories());
      return;
    }
    if (input.matches('[data-section-search]')) {
      s.query=input.value;
      host.querySelector('[data-section-results]').innerHTML=categoryResults(s);
    }
    if (input.matches('[data-share-input],[data-share-slider]')) {
      const id=input.dataset.id;
      const parsed=shares(s);
      const distribution=budget.distributionAmounts(s.plan,s.minimums,parsed);
      const bounds=shareBounds(s,parsed,distribution,id,Object.values(parsed).reduce(addSafe,0));
      let requested;
      try {requested=percent(input.value);} catch {return;}
      const rate=Math.min(bounds.max,requested);
      s.values[id]=String((rate<=bounds.min&&bounds.min?(bounds.current<=bounds.min?bounds.current:0):rate)/100);
      return updateShare(s);
    }
    if (s.page!=='form'||!input.name) return;
    let value=input.value;
    if(input.matches('[data-decimal]')){
      const signed=input.name==='opening'&&s.values.kind==='credit';
      const original=input.value;
      const afterCaret=original.slice(input.selectionStart).replace(/\s/g,'').length;
      value=readEntryMoney(original,signed);
      const formatted=formatEntryMoney(value);
      if(original!==formatted){
        input.value=formatted;
        let caret=formatted.length;
        let remaining=afterCaret;
        while(remaining>0&&caret>0){
          if(!/\s/.test(formatted[--caret]))remaining--;
        }
        if(event.inputType==='deleteContentBackward'&&formatted[caret-1]==='\u202f')caret--;
        input.setSelectionRange(caret,caret);
      }
      input.setCustomValidity(!value||/^-?\d{1,9}(,\d{0,2})?$/.test(value)?'':'Введите сумму до 999 999 999,99 ₽ (не более двух знаков после запятой).');
      fitEntryMoney(input.parentElement);
      value=normalizedAmount(value);
    }
    s.values[input.name]=input.type==='checkbox'?input.checked:input.type==='file'?input.files[0]:value;
    if(s.attemptedSave)requiredFields(input.form,s);
    if(s.paymentPreview&&['amount','start','repeat'].includes(input.name))renderPaymentPreview(s);
    if(input.name==='amount'&&typeof s.submitLabel==='function'){
      input.form.querySelector('button[type=submit]').textContent=s.submitLabel(s.values);
    }
    if(s.dynamic==='payment-fact'&&input.name==='date'&&statementPayment(currentAccount(s.values.accountId))){
      if(s.values.creditDueDate<value)s.values.creditDueDate='';
      remember();redraw();return;
    }
    if(input.name.startsWith('debtAmount'))host.querySelector('[data-opening-total] .np-money').textContent=amountText(readOpeningDebtsForPreview(s.values,s.openingDebtCount));
    if(s.dynamic==='credit-repay'&&input.name==='date'){
      const {months}=s.repayOptions(s.values);
      if(s.repayMonth!=='all'&&!months.has(s.repayMonth))s.repayMonth='all';
      remember();redraw();return;
    }
    if ((s.dynamic==='account'&&['kind','mode'].includes(input.name))||(s.dynamic==='credit-settings'&&input.name==='mode')||(s.dynamic==='income'&&input.name==='repeat')){
      remember();redraw();host.querySelector(`[data-select-trigger="${input.name}"]`)?.focus({preventScroll:true});
    }
  });
  host.addEventListener('focusout',event=>{
    const input=event.target;
    if(!input.matches('[data-share-input]'))return;
    queueMicrotask(()=>{if(input.isConnected)updateShare(state());});
  });
  host.addEventListener('click',event=>{
    if(!event.target.closest('[data-backup-download]'))return;
    if(state().owner?.page==='reset-review')state().owner.backupStarted=true;
    localStorage.setItem(ledger.dataUsedKey,'1');
  });
  let calendarSwipe;
  host.addEventListener('pointerdown',event=>{
    const grid=event.target.closest('[data-calendar-swipe]');
    if(!grid||!event.isPrimary||event.button!==0)return;
    calendarSwipe={id:event.pointerId,x:event.clientX,y:event.clientY,grid};
  });
  host.addEventListener('pointercancel',()=>{calendarSwipe=null;});
  host.addEventListener('pointerup',event=>{
    if(calendarSwipe?.id!==event.pointerId)return;
    const {x,y,grid}=calendarSwipe;
    calendarSwipe=null;
    const distance=event.clientX-x;
    if(!grid.isConnected||Math.abs(distance)<35||Math.abs(distance)<Math.abs(event.clientY-y)*1.4)return;
    action('month',distance<0?'1':'-1');
  });
  host.addEventListener('submit',event=>{
    if (!event.target.matches('[data-section-form]')) return;
    event.preventDefault();
    if (busy) return;
    const s=state();
    s.attemptedSave=true;
    const form=event.target;
    const {missing,invalid}=requiredFields(form,s);
    const trigger=event.submitter||form.querySelector('[type=submit]');
    if(missing.length)return openValidationSheet(trigger);
    if(invalid)return openValidationSheet(trigger,invalid.validationMessage);
    try {
      for(const field of visibleFields(s)){
        if(field.type!=='date')continue;
        const value=s.values[field.key];
        if(value?(!field.min||value>=field.min)&&(!field.max||value<=field.max):!field.required)continue;
        const control=event.target.elements.namedItem(field.key)?.parentElement.querySelector('[data-date-open]');
        if(control){
          control.setAttribute('aria-invalid','true');
        }
        return openValidationSheet(trigger,'Проверьте поле «'+field.label+'».');
      }
      if(s.fields.some(f=>f.type==='category-picker'&&!s.values[f.key])){s.error='Выберите категорию.';remember();return redraw();}
      s.save(s.values);
    } catch(error) {s.error=errors[error.code]||'Проверьте введённые данные.';remember();redraw();}
  });
  function openExistingRecord(id) {
    if (state()?.page==='closed-goal') state().expanded=host.querySelector('[data-closed-expenses]')?.open;
    const op=doc().operations.find(o=>o.id===id);
    if (!op) return;
    if (['transfer','adjustment','refund'].includes(op.kind)) {
      return enter(op.kind==='transfer'?'transfer-record':op.kind,{id});
    }
    if (payments.paymentLinkInfo(doc(),id)) return enter('payment-record',{id});
    remember();
    openOperation(id);
  }
  return {
    open(page,props={}) {
      if (page==='transfer'&&canTransfer()&&used('transfer')) return transferForm();
      if (page==='transfer') page='transfer-intro';
      const month=props.month??todayMonth();
      if(page==='distribution')return openShare(null,month);
      enter(page,{month,query:'',tab:page==='categories'?'expense':'due',selected:[],...props});
    },
    page:()=>state()?.page,
    resetNavigation(){stack=[];},
    suspendNavigation(){
      remember();
      const suspended=stack;
      stack=[];
      return ()=>{stack=suspended;};
    },
    openRecord:openExistingRecord,
    refundForm,
    fundExpense:(id,amount,done)=>transferForm('',id,null,{amount,done}),
    newAccount,
    busy:()=>busy,
    dirty:()=>stack.some(dirty),
    layoutViewport,
    layoutAccountPanel() {
      const popover=host.querySelector('.fr-account-popover');
      if(!popover)return;
      positionAccountPopover();
      if(popover.dataset.positioned)return;
      popover.dataset.positioned='true';
      animatePopover(popover,false,{stationary:true});
      popover.focus({preventScroll:true});
    },
    key(key) {
      const s=state();
      if(s?.page!=='transfer-amount')return;
      s.buffer=editAmount(s.buffer,key);
      const output=host.querySelector('output');
      output.textContent=enteredMoney(s.buffer);
      output.classList.toggle('fr-empty',!s.buffer);
      fitEntryMoney(output);
      host.querySelector('[data-action=transfer-accept]').disabled=!validAmount(s.buffer);
    },
    render, back, action, remember, expandedCategories,
    guidanceForStep(){
      const s=state();
      if(s.page==='form'&&['payment-fact','payment-plan'].includes(s.dynamic))return 'payments';
      if(s.page==='transfer-accounts'&&s.funding)return null;
      if(s.page==='transfer-picker'&&s.owner.funding)return 'transfer';
      return {'form-categories':'choose-category','income-choice':'income-choice','income-direct-review':'review-operation',
        'transfer-accounts':'transfer','transfer-review':'transfer','distribution':'distribution'}[s.page];
    },
    restoreScroll(){
      if(scroll())scroll().scrollTop=state().scroll;
      const s=state();
      const saved=s.choiceFocus&&choiceControl(s.choiceFocus.action,s.choiceFocus.id);
      if(!host.querySelector('dialog[open]')&&(document.activeElement===document.body||document.activeElement===saved)){
        focusVisibleChoice(saved||(host.querySelector('[data-section-action=form-category-select][aria-pressed=true],'+
          '[data-section-action=form-account-select][aria-pressed=true],[data-section-action=receipt-account-select][aria-pressed=true]')));
      }
      const chart=host.querySelector('.fr-trend-chart');
      if(chart)chart.scrollLeft=chart.scrollWidth-chart.clientWidth-(state().trendOffset||0)*chart.clientWidth;
    },
    restore() {
      const s=state();
      if (scroll()) scroll().scrollTop=state().scroll;
      if (['distribution','share-detail'].includes(state().page)) updateShare(state());
      if(s.page==='form'){
        if(s.attemptedSave)requiredFields(host.querySelector('[data-section-form]'),s);
        if(s.paymentPreview)renderPaymentPreview(s);
      }
      if (s.page==='trend') {
        const chart=host.querySelector('.fr-trend-chart');
        let start,dragged=false;
        chart.addEventListener('pointerdown',event=>{
          if(!event.isPrimary||event.button!==0)return;
          dragged=false;
          if(event.pointerType==='mouse'&&chart.scrollWidth>chart.clientWidth){
            start={id:event.pointerId,x:event.clientX,left:chart.scrollLeft};
          }
        });
        chart.addEventListener('pointermove',event=>{
          if(start?.id!==event.pointerId)return;
          const dx=event.clientX-start.x;
          if(!dragged){
            if(Math.abs(dx)<6)return;
            dragged=true;
            chart.setPointerCapture(event.pointerId);
          }
          chart.scrollLeft=start.left-dx;
        });
        for(const name of ['pointerup','pointercancel','pointerleave']){
          chart.addEventListener(name,event=>{
            if(name==='pointerleave'&&chart.hasPointerCapture(event.pointerId))return;
            start=null;
          });
        }
        chart.addEventListener('click',event=>{
          if(!dragged||event.detail===0)return;
          dragged=false;
          event.stopPropagation();
          event.preventDefault();
        },true);
      }
      if (s.page==='summary') {
        fitSummaryMoney();
        const tabs=host.querySelectorAll('[data-month-side]');
        for(const tab of tabs)tab.onclick=()=>{
          const side=tab.dataset.monthSide;
          if(tab.getAttribute('aria-pressed')==='true')return;
          s.incomeOpen=side==='income';
          for(const button of tabs)button.setAttribute('aria-pressed',String(button===tab));
          for(const list of host.querySelectorAll('[data-month-list]'))list.hidden=list.dataset.monthList!==side;
          host.querySelector('[data-section-scroll]').scrollTop=0;
        };
      }
      layoutCategoryIsland(host.querySelector('.fr-category-carousel'));
      fitAccountContent();
      const sheet=host.querySelector('template[data-section-sheet]');
      if(sheet) {
        const panel=s.accountPanel;
        actionSheet(sheet.innerHTML,{edge:panel==='actions'?'top':'bottom',
          label:panel==='actions'?'Действия':'Сведения о счёте',trigger:'[data-section-action=account-panel-'+panel+']',
          onDismiss:()=>{if(state()===s){
            s.accountPanel='';
            host.querySelector('[data-section-action=account-panel-'+panel+']')?.setAttribute('aria-expanded','false');
          }}});
      }
      const popover=host.querySelector('.fr-account-popover');
      if(popover){
        const layer=popover.parentElement;
        for(const element of layer.parentElement.children)if(element!==layer)element.inert=true;
      }
    }
  };
}
