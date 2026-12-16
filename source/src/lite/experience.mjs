import {cardRows,cashBills,debtView} from './card-plan.mjs';
import {addSafe,cashFlowKind,totals} from '../engine/model.mjs';
import {monthEnd} from '../engine/month-budget.mjs';
import {incomeOccurrences} from '../engine/planning.mjs';
import {paymentDue,paymentOccurrences} from '../engine/scheduled-payments.mjs';
import {dateText,amountText,capitalizeMonth,drawer,drawerDisclosure,esc,heading,icon,monthHeader,monthText,recentOperationRows} from './screens.mjs';

const shortMonth = new Intl.DateTimeFormat('ru-RU',{month:'short',timeZone:'UTC'});
const compactDate = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'});
const monthDate = month => new Date(month+'-01T12:00:00Z');
const monthName = month => monthText(new Date(month+'-15T12:00:00'));
const range = month => ({from:month+'-01',to:monthEnd(month)});
function shiftMonth(month,delta) {
  const d=monthDate(month);
  d.setUTCMonth(d.getUTCMonth()+delta);
  const year=d.getUTCFullYear();
  if(year<100||year>9999)return null;
  return d.toISOString().slice(0,7);
}
const cash = value => '<strong class="fr-exact-money" data-drawer-money>'+amountText(value)+'</strong>';
const signed = value => (value>0?'+':'')+amountText(value);
export const drawerRow=(action,label,value='')=>`<button type="button" class="fr-drawer-row" data-action="${action}"
  ><span class="fr-press-label">${label}</span>${value||icon('forward')}</button>`;

export function bottomNav(current) {
  const tabs=[['home','Главная','home'],['operations','Операции','history'],['summary','Сводка','report'],['plan','План','plan']];
  return `<nav class="fr-bottom-nav" aria-label="Основные разделы"><div class="fr-tab-highlight" aria-hidden="true"></div>${tabs.map(([page,label,mark])=>
    `<button type="button" data-action="tab-${page}" ${page===current?'aria-current="page"':''} ${page==='plan'?'aria-description="Удержание открывает настройки плана" aria-keyshortcuts="Shift+F10"':''}>${icon(mark)}<span>${label}</span></button>`).join('')}</nav>`;
}

export function homeScreen(document,today,demo) {
  const month=today.slice(0,7);
  const facts=totals(document,range(month));
  const recorded=document.operations.filter(o=>!o.cancelled&&!o.pending);
  const hasFacts=recorded.some(o=>o.date.startsWith(month)&&
    (['income','expense','refund'].includes(o.kind)||o.transferTarget==='external'));
  const recent=recorded.reverse().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
  const hasAccount=document.accounts.some(a=>!a.archived);
  const next=[...paymentDue(document,month,today),...cardRows(document,month,true)].filter(r=>r.remaining>0).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const balance=next?`<button class="fr-drawer-row" data-action="${next.card?'open-card':'plan-payment'}" data-id="${esc(next.id)}"><span>${next.date<today?'Просрочено · ':''}${esc(next.name)} · ${dateText(next.date)}</span>${cash(next.remaining)}</button>`:'';
  const recentRows=recent.length?recentOperationRows(document,recent,null,{compact:true}):'';
  return `<header class="fr-header fr-home-header"><h1 class="fr-brand">FinRate</h1></header>
  <main class="fr-home-experience">
    <div class="fr-home-entry" role="group" aria-label="Записать операцию">
      <button type="button" data-entry="expense"><span aria-hidden="true">−</span><span>Расход</span></button>
      <div class="fr-entry-track" aria-hidden="true">
        <div class="fr-entry-slot"><div class="fr-entry-glow"></div></div>
        <div class="fr-entry-tick"></div><div class="fr-entry-tick"></div>
        <div class="fr-entry-grip"><div class="fr-entry-grip-face"></div></div>
      </div>
      <button type="button" data-entry="income"><span aria-hidden="true">+</span><span>Доход</span></button>
    </div>
  </main>`+drawer('home','Результат месяца',
    `<div class="fr-drawer-caption"><span>${esc(monthName(month))}</span>
      <strong class="fr-home-number" data-drawer-money>${hasFacts?signed(facts.result):'Пока нет операций'}</strong></div>
    <div class="fr-drawer-totals"><div><span>Доходы</span>${cash(facts.income)}</div><div><span>Расходы</span>${cash(facts.expense)}</div></div>
    <div class="fr-drawer-list fr-choice-list">${balance}
    ${recentRows?drawerDisclosure('Последние операции',`<div>${recentRows}</div>`):''}
    ${!demo&&!hasAccount&&!recent.length?drawerRow('demo-enter','Посмотреть на примере'):''}</div>`);
}

const sumPlan = (rows, key) => rows.reduce((sum,row)=>addSafe(sum,row[key]),0);

export const planEventOrders=Object.freeze({
  date:'По дате',income:'Сначала доходы',payment:'Сначала расходы',name:'По алфавиту'
});
const compareEventNames=new Intl.Collator('ru',{sensitivity:'base'}).compare;

export function planScreen(document,today,month=today.slice(0,7),order='date') {
  const isCurrent=month===today.slice(0,7);
  const {from,to}=range(month);
  const plannedIncome=incomeOccurrences(document,from,to).filter(row=>row.status!=='skipped'||row.received>0);
  const plannedBills=[...cashBills(document,month),...cardRows(document,month,isCurrent)];
  const bills=isCurrent?[...paymentDue(document,month,today),...cardRows(document,month,true).filter(r=>r.remaining)]:plannedBills;

  const period=monthHeader(Number(month.slice(0,4)),Number(month.slice(5,7))-1);
  const next=bills.filter(r=>r.remaining>0).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const net=sumPlan(plannedIncome,'amount')-sumPlan(plannedBills,'amount');
  const tile=(id,title,rows,field,done,remaining)=>`<button type="button" class="plan-tile" data-action="${id}">
    <span>${title}${icon('forward')}</span>${cash(sumPlan(rows,'amount'))}
    <progress class="fr-goal-meter" max="${sumPlan(rows,'amount')||1}" value="${sumPlan(rows,field)}"></progress>
    <small>${done}</small>${cash(sumPlan(rows,field))}
    <small>${remaining}</small>${cash(sumPlan(rows,'remaining'))}</button>`;
  return heading('План')+period+`<main class="np-body fr-plan-experience compact-plan">
    <div class="plan-pair">
    ${tile('payments','Платежи',plannedBills,'paid','Оплачено','К оплате')}
    ${tile('income-plans','Доходы',plannedIncome,'received','Получено','К получению')}
    </div>
    ${!plannedIncome.length&&!plannedBills.length?'<p class="fr-plan-empty">Выберите «Платежи» или «Доходы», чтобы составить план.</p>':`<div class="plan-net"><span>${net<0?'Не хватает по плану':'После платежей по плану'}</span>${cash(Math.abs(net))}</div>`}
    ${next?`<button type="button" class="plan-next" data-action="${next.card?'open-card':'plan-payment'}" data-id="${esc(next.id)}">
      <small class="${next.date<today?'fr-overdue':''}">${next.date<today?'Просрочено':next.date===today?'Сегодня':'Ближайший платёж'} · ${esc(compactDate.format(new Date(next.date+'T12:00:00Z')))}</small>
      <span>${esc(next.name)}</span>${cash(next.remaining)}${icon('forward')}</button>`:''}
    <button type="button" class="fr-section-nav" data-action="show-events"><span class="fr-press-label">${isCurrent?'Ближайшие события':'События месяца'}</span>${icon('down')}</button>
    <div class="plan-pair plan-extra"><button data-action="plan-distribution">Распределение</button><button data-action="savings">Накопления</button></div>
  </main>`+planDrawer(document,today,month,to,plannedIncome,bills,isCurrent,order);
}

function planDrawer(document,today,month,to,incomes,bills,isCurrent,order) {
  if(isCurrent){
    incomes=incomes.filter(row=>row.remaining>0);
    const horizon=new Date(today+'T12:00:00Z');
    horizon.setUTCDate(horizon.getUTCDate()+30);
    const end=horizon.toISOString().slice(0,10);
    const next=shiftMonth(month,1);
    if(next&&end>to){
      bills=[...bills,...paymentOccurrences(document,next+'-01',end).filter(row=>row.remaining>0),...cardRows(document,next).filter(r=>r.remaining&&r.date<=end)];
      incomes=[...incomes,...incomeOccurrences(document,next+'-01',end).filter(row=>row.remaining>0)];
    }
  }
  const priority=order==='income'||order==='payment';
  const compare=(a,b)=>{
    const first=order==='name'?compareEventNames(a.name,b.name):
      priority?Number(b.kind===order)-Number(a.kind===order):0;
    return first||a.date.localeCompare(b.date);
  };
  const deadlines=[...incomes.map(row=>({...row,kind:'income'})),
    ...bills.map(row=>({...row,kind:'payment'}))].sort(compare);
  const rows=deadlines.map(row=>`<button type="button" class="fr-deadline" data-action="${row.card?'open-card':'plan-'+row.kind}" data-id="${esc(row.id)}">
    <span class="fr-experience-icon" aria-hidden="true">${icon(row.kind==='income'?'income':'plan')}</span>
    <span class="fr-deadline-main">
      <strong><span class="fr-press-label">${esc(row.name)}</span></strong>
      <time datetime="${esc(row.date)}">${esc(compactDate.format(new Date(row.date+'T12:00:00Z')))}</time>
    </span>
    <span class="fr-deadline-total">
      ${cash(isCurrent?row.remaining:row.amount)}
      <small${isCurrent&&row.kind==='payment'&&row.date<today?' class="fr-overdue"':''}>${planEventStatus(row,today,isCurrent)}</small>
    </span></button>`).join('');
  return drawer('plan','Шторка раздела «План»',
    `${isCurrent&&bills.some(r=>r.date<month+'-01'&&r.remaining)?`<div class="fr-plan-overdue"><span>Долг за прошлые месяцы</span>${cash(sumPlan(bills.filter(r=>r.date<month+'-01'),'remaining'))}</div>`:''}<button type="button" class="fr-section-nav event-sort" data-action="plan-settings"><span>Порядок событий</span><small>${planEventOrders[order]}</small>${icon('down')}</button>
    ${rows?'<div class="fr-drawer-list">'+rows+'</div>':'<p class="fr-plan-empty">Запланированные поступления и платежи появятся здесь.</p>'}`);
}

function planEventStatus(row,today,isCurrent) {
  const isIncome=row.kind==='income';
  if(!isCurrent){
    const done=isIncome?row.received:row.paid;
    if(done>0){
      const verb=isIncome?'Получено':'Оплачено';
      return verb+' '+amountText(done)+(row.remaining>0?'<br>Осталось '+amountText(row.remaining):'');
    }
    if(isIncome&&row.status!=='open')return 'Закрыто';
    if(isIncome&&row.date<today)return 'Не получено';
  }
  return isIncome?'Поступление':row.date<today?'Просрочено':'Платёж';
}

export function trendScreen(document,month,currentMonth) {
  const byMonth=new Map();
  let earliest=shiftMonth(currentMonth,-5)||currentMonth;
  for(const operation of document.operations){
    if(operation.cancelled||operation.pending)continue;
    const kind=cashFlowKind(operation);
    const key=operation.date.slice(0,7);
    if(!kind||key>currentMonth)continue;
    if(key<earliest)earliest=key;
    const row=byMonth.get(key)||{key,income:0,expense:0};
    if(kind==='income')row.income=addSafe(row.income,operation.amount);
    else row.expense=addSafe(row.expense,kind==='refund'?-operation.amount:operation.amount);
    byMonth.set(key,row);
  }
  const metrics=[];
  let max=1;
  for(let key=earliest;key&&key<=currentMonth;key=shiftMonth(key,1)){
    const row=byMonth.get(key)||{key,income:0,expense:0};
    max=Math.max(max,row.income,Math.abs(row.expense));
    metrics.push(row);
  }
  const credit=debtView(document,currentMonth);
  const line=(label,value)=>`<div><span>${label}</span>${cash(value)}</div>`;
  const picked=metrics.find(row=>row.key===month);
  const offset=value=>Math.round(Math.abs(value)/max*100)+'%';
  return heading('Сводка')+`<div class="np-body fr-trend-body" data-section-scroll>
    <div class="fr-trend-card">
      <h2 class="fr-trend-title">Доходы и расходы по месяцам</h2>
      <p class="fr-trend-legend"><span>Доходы</span><span>Расходы</span></p>
      <div class="fr-trend-chart" role="group" aria-label="Выбрать месяц">
      ${metrics.map((row,index)=>`<button type="button" class="fr-period-choice" data-section-action="trend-month" data-id="${row.key}"
        aria-pressed="${row.key===month}" ${row.key===currentMonth?'aria-current="true"':''} aria-label="${esc(monthName(row.key))}, доходы ${amountText(row.income)}, расходы ${amountText(row.expense)}">
        <span class="fr-trend-bars" aria-hidden="true"><i style="--bar-height:${offset(row.income)}"></i><i style="--bar-height:${offset(row.expense)}" ${row.expense<0?'data-refund':''}></i></span>
        <span class="fr-period-label">${esc(capitalizeMonth(shortMonth.format(monthDate(row.key))).replace('.',''))}
          ${index===0||row.key.endsWith('-01')?`<small>${row.key.slice(0,4)}</small>`:''}</span></button>`).join('')}
      </div>
      ${metrics.some(row=>row.expense<0)?'<p class="fr-trend-note">Пунктирная отметка означает, что возвраты за месяц превысили расходы.</p>':''}
    </div>
    <div class="fr-trend-card fr-trend-detail">
      <div class="fr-trend-selected">${picked?`<span>${esc(monthName(picked.key))}</span>
        <strong class="fr-exact-money" data-drawer-money aria-label="Результат за выбранный месяц ${esc(signed(addSafe(picked.income,-picked.expense)))}">${signed(addSafe(picked.income,-picked.expense))}</strong>`:
        '<span class="fr-muted">Выберите месяц</span>'}</div>
      <button type="button" data-section-action="trend-summary" ${picked?'':'disabled'}>Подробности месяца</button>
    </div>
    ${credit?`<section class="fr-trend-card card-summary">
     <h2>Кредитные карты · ${esc(monthName(currentMonth))}</h2>
     ${line('Общий долг',credit.debt)}${line('К погашению до конца месяца',credit.due)}
     ${credit.paid?line('Уже погашено',credit.paid):''}
     <h3>По плану месяца</h3>
     ${line('Доходы',credit.income)}${line('Другие платежи',credit.bills)}
     ${line('После платежей месяца',credit.afterDue)}${line('Если погасить весь долг',credit.afterAll)}
     <button class="fr-section-nav" data-section-action="cards-list">Кредитные карты${icon('forward')}</button>
    </section>`:''}
  </div>`;
}
