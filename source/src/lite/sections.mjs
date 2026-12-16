import {addSafe} from '../engine/model.mjs';
import {formatEntryMoney} from '../amount-pad.mjs';
import {accountCardContents, amountText, dateText, drawer, esc, heading, icon, monthHeader, monthText, primary, categoryLabel, categoryTileButton, operationRows, budgetBar, accountMark, accountFieldContents} from './screens.mjs';

export const link = (label, action, id='', detail='') =>
  `<button type="button" class="np-link" data-section-action="${action}" data-id="${esc(id)}"><span><span class="fr-section-name"><span class="fr-press-label">${esc(label)}</span></span>${detail}</span></button>`;
export const choice = (label,action,id,selected,detail='') =>
  `<button type="button" class="fr-selection-choice" data-section-action="${action}" data-id="${esc(id)}" aria-pressed="${selected}"><span>${esc(label)}${detail}</span></button>`;
export {budgetBar};
export const small = value => `<small class="fr-muted">${esc(value)}</small>`;
export const moneyLabel = value => `<strong class="np-money">${amountText(value)}</strong>`;
export const pair = (label,value) => `<div class="np-row"><span>${esc(label)}</span>${moneyLabel(value)}</div>`;
export const panel = body => `<div class="fr-section-panel">${body}</div>`;
export const body = content => `<div class="np-body" data-section-scroll>${content}</div>`;
export const empty = text => `<p class="fr-no-operations">${esc(text)}</p>`;
export const plus = (action,label) => `<button class="fr-category-new" type="button" data-section-action="${action}" aria-label="${esc(label)}">${icon('plus')}</button>`;
export const calendarIcon = () => icon('calendar');
export const actionButton = (label,action,id='',{danger=false,disabled=false}={}) => `<button type="button" class="fr-section-secondary${danger?' fr-section-danger':''}" data-section-action="${action}" data-id="${esc(id)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
export const deleteButton = (label,action,id='',disabled=false) => actionButton(label,action,id,{danger:true,disabled});
export const tabs = (items,current) => `<div class="fr-section-tabs">${items.map(([id,label])=>`<button type="button" data-section-action="tab" data-id="${id}" aria-pressed="${id===current}">${esc(label).replaceAll('\n','<br>')}</button>`).join('')}</div>`;
const option = (value,label,selected,accountType) => `<option value="${esc(value)}" ${accountType?`data-account-type="${esc(accountType)}"`:''} ${String(selected)===String(value)?'selected':''}>${esc(label)}</option>`;
export function dateFieldText(value,label) {
  return value?dateText(value):label;
}

export function field({key,label,type='text',options,placeholder=label,required=true,maxlength=100,min,max,hint},value) {
  if(type==='date'){
    return `<div class="fr-section-field fu-date-field">
      <button type="button" class="fu-date-trigger" data-date-open aria-haspopup="dialog" aria-expanded="false"
        aria-label="${esc(value ? label+' '+dateText(value) : label)}"><span data-date-display>${esc(dateFieldText(value,label))}</span>${icon('calendar')}</button>
      <input type="hidden" name="${esc(key)}" value="${esc(value)}" data-date-value data-label="${esc(label)}"
        ${min?`data-min="${esc(min)}"`:''} ${max?`data-max="${esc(max)}"`:''} ${required?'data-required':''}>
    </div>`;
  }
  if(type==='money'){
    return `<label class="fr-section-field fu-money-field">
      <input type="text" inputmode="decimal" data-decimal name="${esc(key)}"
        value="${esc(formatEntryMoney(value))}" aria-label="${esc(label)}" aria-description="В рублях"
        placeholder="${esc(label==='Сумма'?'Сумма':placeholder)}" maxlength="32" ${required?'required':''} autocomplete="off">
      <span aria-hidden="true" ${/\d/.test(String(value??''))?'':'hidden'}>₽</span>
    </label>`;
  }
  if(type==='integer'){
    return `<label class="fr-section-field fu-field">
      <input type="text" inputmode="numeric" pattern="[0-9]+" name="${esc(key)}" value="${esc(value)}"
        aria-label="${esc(label)}" placeholder="${esc(placeholder)}" ${required?'required':''} autocomplete="off">
    </label>`;
  }
  if(type==='income-schedule'){
    return `<div class="fr-section-field"><button type="button" class="fr-field-trigger fu-schedule-trigger"
      data-section-action="income-schedule" aria-haspopup="dialog" aria-expanded="false"><span>${esc(label)}</span>${icon('down')}</button></div>`;
  }
  if(type==='account-picker'){
    const [,name,accountType]=options.find(([id])=>id===value&&id)||[];
    return `<div class="fr-section-field"><button type="button" class="fr-field-trigger" data-section-action="form-account" aria-label="${esc(name?label+': '+name:label)}">
      ${accountFieldContents(name||label,accountType)}${icon('down')}</button></div>`;
  }
  if(type==='category-picker'){
    const selected=options.find(([id])=>id&&id===value)?.[1];
    return `<div class="fr-section-field">
      <button type="button" class="fr-field-trigger" data-section-action="form-category-open"
        aria-label="${esc(selected?label+': '+selected:label)}"${hint?' aria-describedby="fr-category-field-hint"':''}><span>${esc(selected||label)}</span>${icon('forward')}</button>
      ${hint?`<p class="fr-payment-category-hint" id="fr-category-field-hint">${esc(hint)}</p>`:''}</div>`;
  }
  if(options){
    const [,caption,accountType]=options.find(([id])=>String(id)===String(value))||[];
    const display=caption&&caption!=='Выбрать'?caption:label;
    const isAccount=key==='accountId';
    return `<div class="fr-section-field fr-select-field" ${isAccount?'data-account-field':''}>
    <button type="button" class="fr-field-trigger" data-select-trigger="${esc(key)}" aria-label="${esc(label)}" aria-haspopup="dialog" aria-expanded="false">${isAccount?accountFieldContents(display,accountType):`<span data-select-caption>${esc(display)}</span>`}${icon('down')}</button>
    <select tabindex="-1" aria-hidden="true" aria-label="${esc(label)}" name="${esc(key)}" data-empty-label="${esc(label)}" ${required?'required':''}>${options.map(([id,label,type])=>option(id,label,value,isAccount?type:undefined)).join('')}</select></div>`;
  }
  if(type==='checkbox')return `<label class="fr-section-field fr-check-field">
    <input type="checkbox" name="${esc(key)}" ${value?'checked':''}>
    <span>${esc(label)}</span></label>`;
  const control=`<input type="${type}" name="${key}" ${type==='file'?'accept=".json,application/json"':`value="${esc(value)}"`} ${min?`min="${esc(min)}"`:''} ${max?`max="${esc(max)}"`:''} aria-label="${esc(label)}" placeholder="${esc(placeholder)}" maxlength="${maxlength}" ${required?'required':''} autocomplete="off">`;
  return `<label class="fr-section-field fu-field">${type==='file'?`<span class="fu-field-caption">${esc(label)}</span>`:''}${control}</label>`;
}

export function formScreen({title,fields,values,error,busy,submitLabel='Сохранить',inside='',insideBefore='',danger=false}) {
  return heading(title)+`<form class="fr-section-form" data-section-form novalidate><div class="np-body" data-section-scroll>${insideBefore}${
    fields.map(f=>`<div class="fr-form-field-wrap" data-form-field="${esc(f.key)}" ${f.required!==false&&!['checkbox','income-schedule'].includes(f.type)?'data-form-required':''}>${field(f,values[f.key])}</div>`).join('')
  }${inside}<p class="fr-create-error" role="alert">${esc(error)}</p></div><button type="submit" class="fr-primary ${danger?'fr-cancel-confirm':''}" ${busy?'disabled':''}>${esc(typeof submitLabel==='function'?submitLabel(values):submitLabel)}</button></form>`;
}

export function fixedMonth(label) {
  return `<p class="fr-fixed-month">${esc(label)}</p>`;
}

export function monthControl(month) {
  return monthHeader(Number(month.slice(0,4)),Number(month.slice(5,7))-1)
    .replaceAll('data-month=', 'data-section-action="month" data-id=');
}

export function amountOverview(value,{label='',caption=''}={}) {
  return `<div class="fr-amount-overview">${label?small(label):''}${moneyLabel(value)}${caption?small(caption):''}</div>`;
}

export function datedCard({amount,label,name,date,account,accountName,status,tone='',detail='',extra=''}) {
  const accountRow=account||accountName?`<div class="fr-dated-card-account">
    ${account?`${accountMark(account)}<strong class="fr-account-field-name" title="${esc(account.name)}">${esc(account.name)}</strong>`:
      `<span>${esc(accountName)}</span>${icon('wallet')}`}
  </div>`:'';
  return `<div class="fr-dated-card">
    ${name||status?`<div class="fr-dated-card-heading">${name?`<h2 title="${esc(name)}">${esc(name)}</h2>`:''}
      ${status?`<span class="fr-dated-card-status ${tone}">${esc(status)}</span>`:''}</div>`:''}
    <div class="fr-dated-card-amount">
      ${label?`<span class="fr-muted">${esc(label)}</span>`:''}${moneyLabel(amount)}
    </div>
    ${date?`<div class="fr-dated-card-date"><time datetime="${esc(date)}">${esc(dateText(date))}</time>${icon('calendar')}</div>`:''}
    ${detail?`<p class="fr-dated-card-detail">${esc(detail)}</p>`:''}
    ${accountRow}
    ${extra?`<div class="fr-dated-card-extra">${extra}</div>`:''}
  </div>`;
}

export function summary(month, budget, {familiar,distributed,hasSavings,includeSavings,categoriesOpen,incomeOpen,incomeCategories}) {
  const categories=budget.categories.filter(c=>!c.savings&&(c.spent>0||distributed&&c.bps>0)).sort((a,b)=>b.spent-a.spent);
  const categoryRows=categories.map(c=>`<div class="fr-summary-category">${categoryTileButton(
      c,`data-section-action="summary-category" data-id="${esc(c.id)}"`,{detail:moneyLabel(c.spent)+
      (distributed&&(c.bps>0||c.spent>0)?'<span aria-hidden="true">'+budgetBar(c.plan,c.spent,c.funded)+'</span>'+small('План '+amountText(c.plan)):'')})}</div>`).join('');
  const incomeRows=incomeCategories.map(c=>`<div class="fr-summary-category">${categoryTileButton(
    c,`data-section-action="summary-income-category" data-id="${esc(c.id)}"`,{detail:moneyLabel(c.total)})}</div>`).join('');
  const info=`<button type="button" class="fu-help-trigger fr-month-info" data-action="month-result-info" aria-label="Как считается итог" aria-haspopup="dialog">${icon('info')}</button>`;
  return heading('Подробности месяца','',info)+fixedMonth(monthText(new Date(month+'-15T12:00:00')))+
    `<div class="month-switch" role="group" aria-label="Категории за месяц">
    ${[['expense','Расходы',budget.expense],['income','Доходы',budget.income]].map(([id,label,total])=>
      `<button type="button" data-month-side="${id}" aria-pressed="${id===(incomeOpen?'income':'expense')}"><span>${label}</span><strong data-drawer-money>${amountText(total)}</strong></button>`).join('')}
    </div>`+body(`
    <div data-month-list="expense" ${incomeOpen?'hidden':''}>${categoryRows||empty('В этом месяце расходов пока нет.')}</div>
    <div data-month-list="income" ${incomeOpen?'':'hidden'}>${incomeRows||empty('В этом месяце доходов пока нет.')}</div>
    <dialog class="fr-info-dialog" aria-label="Результат месяца"><div class="fr-info-panel" tabindex="-1" autofocus><strong>Результат месяца</strong>
      <p>Все доходы за месяц минус все расходы за месяц. Ожидаемые поступления в расчёт не входят.</p>
      ${hasSavings?`<button type="button" class="fr-display-toggle" role="switch" aria-checked="${includeSavings}" data-section-action="toggle-savings">Включать накопления в доступную сумму<span aria-hidden="true"></span></button><p class="fr-create-error" role="status"></p>`:''}</div></dialog>`+
    (!familiar?`<button type="button" class="fu-help-link fr-summary-help" data-help="summary"><span class="fr-press-label">Как это работает</span></button>`:'')
  )+drawer('summary','Отчёты за месяц',`<div class="fr-drawer-list fr-choice-list">
    ${budget.hasFacts?link('Доходы','received')+link('Расходы','summary-expenses'):''}
    ${link('Операции за месяц','summary-history','',icon('forward'))}
    ${link('План и факт по расходам','summary-expense-result','',icon('forward'))}
    ${link('Подробнее о месяце','summary-more','',icon('forward'))}
  </div>`);
}

export function summaryDetails(budget,period,{accounts,planned,goals,hasPayments}){
  const groups=[
    budget.hasFacts?link('Фактические доходы','received','',moneyLabel(budget.income))+
      link('Фактические расходы','summary-expenses','',moneyLabel(budget.expense)):'',
    accounts?link('Учтённые остатки','summary-accounts','',moneyLabel(budget.actual))+small('На счетах сейчас')+
      (budget.available!==budget.actual?pair('Доступно к тратам',budget.available):''):'',
    planned?link('Планы доходов','summary-plans','',moneyLabel(budget.expected))+
      pair('Получено по плану',budget.receivedAgainstPlan)+pair('Осталось получить',budget.remaining)+
      pair('Дополнительный доход',budget.additional):'',
    goals?link('Накопления','savings','',moneyLabel(budget.reservedForMonth)):'',
    hasPayments?link('Платежи','summary-payments'):''
  ].filter(Boolean);
  return heading('Подробнее о месяце')+fixedMonth(period)+body(`<div class="fr-summary-details">${
    groups.map(group=>`<section class="fr-summary-group">${group}</section>`).join('')||
    empty('В этом месяце операций пока нет.')}</div>`);
}

export function expenseResult(period,categories,closed) {
  const planned=categories.filter(c=>!c.savings&&c.plan>0);
  const delta=c=>c.plan-c.spent;
  const over=planned.filter(c=>delta(c)<0);
  const under=planned.filter(c=>delta(c)>0);
  const unplanned=categories.filter(c=>!c.savings&&!c.plan&&c.spent>0);
  const sum=(rows,value)=>rows.reduce((total,row)=>addSafe(total,value(row)),0);
  const overTotal=sum(over,c=>-delta(c));
  const underTotal=sum(under,delta);
  const net=underTotal-overTotal;
  const underLabel=closed?'Не потратили из запланированного':'Ещё не потратили из запланированного';
  const breakdown=(title,total,rows,value,differenceLabel)=>`<details class="fr-summary-disclosure fr-expense-result-group">
    <summary><span>${esc(title)}</span>${moneyLabel(total)}${icon('down')}</summary>
    ${rows.length?rows.slice().sort((a,b)=>value(b)-value(a)).map(c=>`
      <section class="fr-section-panel fr-expense-result-category">
        <h3>${esc(c.name)}</h3>
        ${differenceLabel?pair('Запланировано',c.plan):''}
        ${pair('Потрачено',c.spent)}
        ${differenceLabel?pair(differenceLabel,value(c)):''}
      </section>`).join(''):empty('Нет категорий.')}
  </details>`;
  const comparison=net<0?'Потратили больше, чем запланировали':net>0?
    'Потратили меньше, чем запланировали':'Потратили ровно столько, сколько запланировали';
  const result=planned.length?panel(`<div class="fr-expense-result-total">
    <h2>Расходы по категориям с планом</h2>
    ${pair('Запланировано',sum(planned,c=>c.plan))}
    ${pair('Потрачено',sum(planned,c=>c.spent))}
    <div class="fr-expense-result-difference">${net?pair(comparison,Math.abs(net)):small(comparison)}</div>
  </div>`)+
    breakdown('Общий перерасход',overTotal,over,c=>-delta(c),'Перерасход')+
    breakdown(underLabel,underTotal,under,delta,'Не потрачено из плана'):
    empty('На этот месяц нет плана по категориям расходов.');
  return heading('План и факт по расходам')+fixedMonth(period)+body(
    result+(unplanned.length?breakdown('Расходы без плана',sum(unplanned,c=>c.spent),unplanned,c=>c.spent):'')+
    (planned.length?small('Расходы без плана и накопления в сравнении не учитываются.'):'')
  );
}

export function goalProgress(goal) {
  return `<div class="fr-goal-progress">${small('Накоплено')}${moneyLabel(goal.accumulated)}
    <progress class="fr-goal-meter" max="${goal.target}" value="${Math.min(goal.target,goal.accumulated)}" aria-label="Прогресс накопления"></progress>
    ${small('Цель '+amountText(goal.target))}${goal.due?small('До '+dateText(goal.due)):''}</div>`;
}

export function paymentMinimum(minimum) {
  return `<details class="fr-share-minimum"><summary><span>Обязательные платежи</span>${moneyLabel(minimum.amount)}${icon('down')}</summary>
    <ul>${minimum.rows.map(row=>`<li><span>${esc(row.name)}<small>${dateText(row.date)}</small></span>${moneyLabel(row.amount)}</li>`).join('')}</ul></details>`;
}

export function shareBreakdown(title,content) {
  return `<details class="fr-share-breakdown"><summary><span>${esc(title)}</span>${icon('down')}</summary>${content}</details>`;
}

export function shareScreen(state,categories,plan) {
  const totals=`<div class="fr-section-panel fr-share-totals">
    ${pair('План доходов за месяц',plan)}
    <div class="np-row fr-share-basis"><span>Ещё можно распределить</span><strong class="np-money" data-share-free-amount></strong></div>
    ${plan?`<p class="fr-muted fr-share-progress-label">Доля доходов, распределённая по категориям</p>
      <span class="fr-budget-bar fr-share-progress" data-share-progress role="img"><span></span></span>`:''}
    <p class="fr-create-error" data-share-error role="status"></p>
    ${shareBreakdown('Как распределён доход за месяц','<div class="np-row fr-share-caption"><span data-share-total-label>Распределено по категориям</span><strong class="np-money" data-share-total></strong></div>')}
  </div>`;
  const sharePanels=rows=>rows.map(c=>{
    const minimum=state.minimums.byCategory.get(c.id);
    return `<div class="fr-share-panel">
      ${state.single?'':`<button class="fr-share-category" type="button" data-section-action="share-detail" data-id="${esc(c.id)}"><span>${esc(c.name)}</span>${icon('forward')}</button>`}
    <div class="fr-share-values"><div><small>${minimum&&state.minimums.total>plan?'Требуется по плану':'План категории'}</small><strong class="np-money" data-share-amount></strong></div>
      <label class="fr-share-field"><input type="text" inputmode="decimal" data-share-input data-id="${esc(c.id)}" aria-label="Процент ${esc(c.name)}" placeholder="0" value="${esc(state.values[c.id])}"><span>%</span></label>
    </div>
    <input type="range" min="0" max="100" step="1" value="${Number(state.values[c.id])||0}" data-share-slider data-id="${esc(c.id)}" aria-label="Ползунок ${esc(c.name)}">
    ${minimum?paymentMinimum(minimum)+`
      <p class="fr-share-extra" data-share-extra></p>`:''}
  </div>`;}).join('');
  const panels=state.single?'<h2 class="fr-section-title fr-share-heading">Сумма и доля доходов</h2>'+sharePanels(categories):
    [[true,'Накопления'],[false,'Расходы']].map(([savings,title])=>{
      const rows=categories.filter(c=>c.savings===savings);
      return rows.length?`<section aria-label="${title}"><h2 class="fr-section-title fr-share-heading">${title}</h2>${sharePanels(rows)}</section>`:'';
    }).join('')||empty('Категорий пока нет.');
  const error=`<p class="fr-create-error fr-section-error" role="alert">${esc(state.error)}</p>`;
  const save=primary(state.single && state.parentDraft?'Готово':'Сохранить','section-save-share');
  const top=heading(state.title,state.page==='distribution'?'fr-distribution-title':'');
  const noIncome=state.page==='distribution'&&!plan?empty('На этот месяц пока нет плана доходов.')+
    actionButton('Добавить план дохода','distribution-add-plan'):'';
  const uncategorized=state.page==='distribution'&&state.minimums.uncategorized?
    panel(pair('Обязательные платежи без действующей категории',state.minimums.uncategorized)):'';
  return top+(state.single?fixedMonth(state.period):monthControl(state.month))+
    `<div class="np-body fr-distribution-body" data-section-scroll>${totals}${noIncome}${uncategorized}
    ${panels}</div>`+
    `<div class="fr-action-islands fr-share-actions">${error}${save}</div>`;
}

export function goalCard(goal) {
  return `<button type="button" class="fr-goal-preview" data-section-action="goal" data-id="${esc(goal.categoryId)}">
    <span class="fr-goal-heading"><strong>${esc(goal.name)}</strong></span>
    ${goalProgress(goal)}
    <span class="fr-goal-available">${small('Доступно потратить')}${moneyLabel(goal.remaining)}</span>
  </button>`;
}

const compactDateFormat = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric'});
const compactDate = date => compactDateFormat.format(new Date(date+'T12:00:00')).replace(/ г\.$/,'');
const closureOutcome = goal => goal.spent?'Накоплено и потрачено':'Накоплено';

export function closedGoalCard(goal) {
  return `<button type="button" class="fr-goal-preview fr-closed-goal-preview" data-section-action="closed-goal" data-id="${esc(goal.categoryId)}">
    <span class="fr-goal-heading"><strong>${esc(goal.name)}</strong></span>
    ${small('Закрыта '+compactDate(goal.date))}${moneyLabel(goal.accumulated)}${small(closureOutcome(goal))}
  </button>`;
}

export function goalFacts(rows) {
  return `<dl class="fr-goal-facts">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${moneyLabel(value)}</dd></div>`).join('')}</dl>`;
}

export function closedGoalDetail(goal,history,d,expanded) {
  const facts = [['Целевая сумма',goal.target],['Из накопленного потрачено',goal.spent]];
  if (goal.remaining) facts.push(['Возвращено в нераспределённые',goal.remaining]);
  const records = history.rows.slice().reverse().map(op=>{
    const category = categoryLabel(d,op.allocations[0]?.categoryId);
    const title = op.kind==='refund'?'Возврат':category.name||'Расход';
    const account = d.accounts.find(a=>a.id===op.accountId)?.name;
    const meta = [compactDate(op.date),account,op.cancelled?'Отменена':''].filter(Boolean).map(small).join('');
    return `<button type="button" class="fr-payment-actions-row" data-operation="${esc(op.id)}" data-cancelled="${!!op.cancelled}">
      <span>${esc(title)}${meta}</span>${moneyLabel(op.amount)}</button>`;
  }).join('');
  return `<section class="fr-goal-total">${small('Цель закрыта')}${moneyLabel(goal.accumulated)}
    ${small(closureOutcome(goal))+small(compactDate(goal.date))}</section>`+
    '<p class="fr-goal-as-of">На момент закрытия</p>'+goalFacts(facts)+
    (history.changed?'<p class="fr-muted" role="status">Связанные записи изменены после закрытия. Выше — суммы на дату закрытия.</p>':'')+
    (records?`<details data-closed-expenses ${expanded?'open':''}><summary>Расходы${icon('down')}</summary>${records}</details>`:'');
}

export function accountCard(account,balance,primaryAccount=false,caption='') {
  return `<button type="button" class="fr-typed-account fr-account-list-item ${primaryAccount?'fr-main-account-row':''}" data-section-action="account" data-id="${esc(account.id)}">
    ${accountCardContents(account,balance,!primaryAccount)}${caption?small(caption):''}</button>`;
}

export function ledgerRow(name,action,id,amount,meta='',selected) {
  return `<button type="button" class="fr-ledger-row" data-section-action="${action}" data-id="${esc(id)}" ${selected===undefined?'':`aria-pressed="${selected}"`}>
    <span class="fr-ledger-name"><span class="fr-press-label">${esc(name)}</span></span>${moneyLabel(amount)}${meta}${selected?'<span class="fr-ledger-check" aria-hidden="true">'+icon('check')+'</span>':''}</button>`;
}

export function recordHistory(doc,operation) {
  const timeline = doc.operationEdits.filter(r=>r.operationId===operation.id);
  const describe = (key,op) => ({
    amount:()=>amountText(op.amount),
    date:()=>dateText(op.date),
    accountId:()=>doc.accounts.find(a=>a.id===op.accountId)?.name||(op.accountId===null?'Без счёта':''),
    toAccountId:()=>doc.accounts.find(a=>a.id===op.toAccountId)?.name,
    categoryId:()=>op.allocations.map(a=>categoryLabel(doc,a.categoryId).name).join(', '),
    note:()=>op.note,
    creditDueDate:()=>op.creditDueDate && dateText(op.creditDueDate)
  })[key]() || '—';
  const fields = {amount:'Сумма',date:'Дата',accountId:'Счёт',toAccountId:'Счёт зачисления',categoryId:'Категория',note:'Заметка',creditDueDate:'Срок'};
  return timeline.map((row,index)=>{
    const after = timeline[index+1]?.before || operation;
    const changes = Object.entries(fields).map(([key,label])=>{
      const before = describe(key,row.before), value = describe(key,after);
      return before===value?'':`<div class="fr-history-change"><span>${label}</span><del>${esc(before)}</del><strong>${esc(value)}</strong></div>`;
    }).join('');
    return panel(small(new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'}).format(new Date(row.at)))+
      `<strong>${after.cancelled && !row.before.cancelled?'Отмена':'Изменение'}</strong>`+changes);
  }).reverse().join('')+panel('<strong>Операция записана</strong>'+small(dateText((timeline[0]?.before || operation).date)));
}

export function historyDisclosure(doc,operation,open=false) {
  return `<details class="fr-section-panel fr-record-history" ${open?'open':''}>
    <summary><span>История изменений</span>${icon('down')}</summary>
    <div>${recordHistory(doc,operation)}</div>
  </details>`;
}

export function recordRows(doc,rows,query='',filters={}) {
  return operationRows(doc,rows.filter(o=>
    (!filters.from || o.date>=filters.from) && (!filters.to || o.date<=filters.to) &&
    (!filters.kind || o.kind===filters.kind) && (!filters.account || [o.accountId,o.toAccountId].includes(filters.account)) &&
    (!filters.categories?.length || o.allocations.some(a=>filters.categories.includes(a.categoryId) ||
      !filters.exactCategories&&filters.categories.includes(doc.categories.find(c=>c.id===a.categoryId)?.parentId)))
  ),query);
}
