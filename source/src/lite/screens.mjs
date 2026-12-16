import {validReceipt} from '../engine/receipt-policy.mjs';
import {formatEntryMoney} from '../amount-pad.mjs';

const paths={
  home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z"/>',
  history:'<path d="M5 6h14M5 12h14M5 18h14"/>',
  report:'<path d="M3 3v18h18M8 16v-5m5 5V6m5 10v-8"/>',
  plan:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M15 12h3M3 9h18"/>',
  forward:'<path d="m9 6 6 6-6 6"/>',
  expense:'<path d="M5 12h14"/>',
  income:'<path d="M5 12h14m-7-7v14"/>',
  spark:'<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',

  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  swap:'<path d="m21 16-4 4-4-4m4 4V4M3 8l4-4 4 4M7 4v16"/>',
  gear:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M19.84 9.60 20.18 10.11 22.40 10.54 22.40 13.46 20.18 13.89 19.84 14.40 19.24 15.85 19.12 16.45 20.39 18.32 18.32 20.39 16.45 19.12 15.85 19.24 14.40 19.84 13.89 20.18 13.46 22.40 10.54 22.40 10.11 20.18 9.60 19.84 8.15 19.24 7.55 19.12 5.68 20.39 3.61 18.32 4.88 16.45 4.76 15.85 4.16 14.40 3.82 13.89 1.60 13.46 1.60 10.54 3.82 10.11 4.16 9.60 4.76 8.15 4.88 7.55 3.61 5.68 5.68 3.61 7.55 4.88 8.15 4.76 9.60 4.16 10.11 3.82 10.54 1.60 13.46 1.60 13.89 3.82 14.40 4.16 15.85 4.76 16.45 4.88 18.32 3.61 20.39 5.68 19.12 7.55 19.24 8.15Z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/>',
  ellipsis:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></g>',
  back:'<path d="m15 6-6 6 6 6"/>',
  next:'<path d="m9 6 6 6-6 6"/>',
  pencil:'<path d="m14 6 4 4M5 19l1-5L16 4a3 3 0 0 1 4 4L10 18Z"/>',
  calendar:'<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v5m8-5v5M4 11h16"/>',
  account:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
  erase:'<path d="M20 5H9L2 12l7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Z"/><path d="m12 9 6 6m0-6-6 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  receipt:'<path d="M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-2-1-2 1-3-1-3 1-2-1-2 1zM8 8h8M8 12h8M8 16h5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>'
};
export const icon=name=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const labels={expense:'Расход',income:'Доход'};
const monthFormat=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'});
const dateFormat=new Intl.DateTimeFormat('ru-RU',{dateStyle:'long'});
const ruNumber=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
export const dateText=date=>dateFormat.format(new Date(date+'T12:00:00')).replace(/ г\.$/,'');
export const capitalizeMonth=label=>label.charAt(0).toLocaleUpperCase('ru-RU')+label.slice(1);
export const monthText=date=>capitalizeMonth(monthFormat.format(date).replace(/ г\.$/,''));
export const amountText=minor=>ruNumber.format(minor/100)+' ₽';
const isoMonth=(y,m)=>String(y).padStart(4,'0')+'-'+String(m+1).padStart(2,'0');
export const primary=(message,action,attr='')=>`<button type="button" class="fr-primary" data-action="${action}" ${attr}>${message}</button>`;
export const heading=(title,kind='',side='',expandable=false)=>`<header class="fr-header"><button type="button" class="fr-back" data-action="back" aria-label="Назад">${icon('back')}</button><h1 class="fr-title ${kind}" ${expandable?'data-full-name':''}>${esc(title)}</h1>${side}</header>`;

export function drawerDisclosure(title,content,extraClass=''){
  return `<details class="fr-drawer-disclosure ${extraClass}"><summary>${esc(title)}${icon('down')}</summary>${content}</details>`;
}

export function drawer(surface,title,content) {
  const panelId='fr-'+surface+'-details';
  return `<section class="fr-plan-drawer" data-plan-drawer="closed" data-drawer-level="closed" data-drawer-surface="${surface}" aria-label="${esc(title)}">
    <div class="fr-drawer-header">
      <button type="button" class="fr-drawer-handle" aria-label="${esc(title)}" aria-expanded="false" aria-controls="${panelId}">
        <span class="fr-drawer-grip" aria-hidden="true"></span>
      </button>
      <h2 class="fr-drawer-title${surface!=='summary'?' fr-visually-hidden':''}" aria-hidden="true">${esc(title)}</h2>
    </div>
    <div class="fr-drawer-body" id="${panelId}" aria-hidden="true" inert><div class="fr-drawer-events">${content}</div></div>
  </section>`;
}

const groups=[
  ['Учёт',[['Категории','categories'],['Кредитные карты','credit-intro']]],
  ['Настройки и помощь',[['Управление данными','data-management'],['Обновление приложения','app-update'],['Знакомство с FinRate','help'],['Посмотреть на примере','demo-enter']]]
];
import {modeControl} from '../mode.mjs';
export function menu(open,demo,replay=false) {
  const sections=groups.map(([title,items])=>{
    const entries=replay&&title==='Настройки и помощь'?[...items,['Показать подсказки заново','replay-guidance'],]:items;
    const links=entries.filter(([,action])=>!demo||action!=='demo-enter').map(([label,action])=>
      `<button type="button" class="fr-menu-item" data-action="${action}"><span class="fr-press-label">${esc(label)}</span></button>`
    ).join('');
    if(title==='Учёт')return `<section class="fr-direct" aria-label="Учёт">${entries.map(([label,id])=>
      `<button type="button" class="fr-section-nav" data-action="${id}"><span class="fr-press-label">${esc(label)}</span>${icon('forward')}</button>`).join('')}</section>`;
    return `<details class="fr-menu-accordion" data-menu-group="${esc(title)}" ${open===title?'open':''}>
      <summary><span>${esc(title)}</span>${icon('down')}</summary>
      <div class="fr-menu-children">${links}</div>
    </details>`;
  }).join('');
  return heading('Меню')+`<nav id="fr-menu-panel" class="fr-menu-list" aria-label="Разделы FinRate">${modeControl(true)} ${sections}</nav>`;
}

export function keypad(kind,buffer,valid,title=labels[kind],next='next',footer=primary('Далее',next,valid?'':'disabled'),side='') {
  return heading(title,kind,side)+`<div class="fr-amount-display"><output class="fr-money ${buffer?'':'fr-empty'}" aria-label="Сумма" aria-live="polite">${esc(enteredMoney(buffer))}</output></div><div class="fr-keypad" role="group" aria-label="Ввод суммы">${['1','2','3','4','5','6','7','8','9',',','0','backspace'].map(key=>`<button type="button" class="fr-key" data-key="${key}" aria-label="${key==='backspace'?'Удалить цифру':key===','?'Запятая':key}">${key==='backspace'?icon('erase'):key}</button>`).join('')}</div>`+footer;
}
export const quickCategoryLimit=4;

export function quickExpenseFooter(categories,enabled,selected) {
  const disabled=enabled?'':'disabled';
  return `<div class="fr-quick-expense">
    <div class="fr-quick-categories" role="group" aria-label="Частые категории" ${categories.length?'':'hidden'}>
      ${categories.map((category,rank)=>`<button type="button" data-quick-rank="${rank}" data-action="quick-category" data-id="${esc(category.id)}" aria-pressed="${category.id===selected}" title="${esc(category.name)}" ${disabled}><span>${esc(category.name)}</span></button>`).join('')}
    </div>
    <button class="fr-quick-more" type="button" data-action="quick-more" ${disabled}><span>Другие категории</span>${icon('forward')}</button>
  </div>`;
}

function quickCategoryRows(items,available,gap) {
  const rows=[];
  let row,remaining=0;
  for(const item of items){
    if(item.wide){
      rows.push([item]);
      continue;
    }
    if(item.width>remaining){
      row=[];
      rows.push(row);
      remaining=available;
    }
    row.push(item);
    remaining-=item.width+gap;
  }
  return rows;
}

export function fitQuickCategories(area) {
  if(!area)return;
  const buttons=[...area.querySelectorAll('[data-quick-rank]')].sort((a,b)=>a.dataset.quickRank-b.dataset.quickRank);
  if(!buttons.length)return;

  const focused=document.activeElement;
  const more=area.nextElementSibling;
  area.hidden=false;
  for(const row of area.children)row.hidden=false;
  const style=getComputedStyle(area);
  const horizontalPadding=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight);
  const verticalPadding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
  const available=area.clientWidth-horizontalPadding;
  const gap=parseFloat(style.gap);
  const half=(available-gap)/2;
  const items=buttons.map(button=>{
    const label=button.firstElementChild;
    label.style.removeProperty('font-size');
    const text=document.createRange();
    text.selectNodeContents(label);
    const width=text.getBoundingClientRect().width;
    const padding=parseFloat(getComputedStyle(button).paddingLeft)*2;
    if(width+padding>available){
      const size=parseFloat(getComputedStyle(label).fontSize);
      label.style.fontSize=Math.max(13,Math.floor(size*(available-padding)/width*10)/10)+'px';
    }
    return {button,width:width+padding,wide:width+padding>Math.min(half,156)};
  });

  const footer=area.parentElement;
  const [header,amount,keypad]=footer.parentElement.children;
  const frame=footer.parentElement;
  const footerStyle=getComputedStyle(footer);
  const space=frame.clientHeight-header.offsetHeight-more.offsetHeight-
    parseFloat(footerStyle.marginTop)-parseFloat(footerStyle.marginBottom)-parseFloat(footerStyle.rowGap)-
    (getComputedStyle(frame).display==='grid'?amount.offsetHeight:keypad.offsetHeight+parseFloat(getComputedStyle(amount).minHeight));
  const rowHeight=parseFloat(getComputedStyle(buttons[0]).minHeight);
  const maxRows=Math.max(0,Math.floor((space-verticalPadding+gap)/(rowHeight+gap)));
  let rows=quickCategoryRows(items,available,gap);
  while(rows.length>maxRows){
    items.pop();
    rows=quickCategoryRows(items,available,gap);
  }

  const fragment=document.createDocumentFragment();
  for(const items of rows){
    const row=document.createElement('div');
    row.className='fr-quick-category-row';
    row.append(...items.map(item=>item.button));
    fragment.append(row);
  }
  // Retain the other choices for a later resize. They stay reachable in the full list.
  const hidden=document.createElement('div');
  hidden.hidden=true;
  for(const button of buttons)if(area.contains(button))hidden.append(button);
  fragment.append(hidden);
  area.replaceChildren(fragment);
  area.hidden=!rows.length;
  if(buttons.includes(focused))(focused.closest('[hidden]')?more:focused).focus({preventScroll:true});
}

export function rankedCategories(doc,kind) {
  const uses=new Map();
  for(const entry of doc.operations){
    if(entry.kind!==kind||entry.cancelled||entry.pending)continue;
    for(const id of new Set(entry.allocations.map(item=>item.categoryId))){
      uses.set(id,(uses.get(id)||0)+1);
    }
  }
  return doc.categories.filter(category=>category.type===kind&&!category.archived&&!category.mergedInto)
    .sort((first,second)=>(uses.get(second.id)||0)-(uses.get(first.id)||0));
}

export function categoryTileButton(category,attributes,{child=false,selected,detail='',label=category.name}={}) {
  return `<button type="button" class="${child?'fr-menu-item':'fr-operation-picker-choice'} fr-tile-choice" ${attributes}
    ${selected===undefined?'':`aria-pressed="${selected}"`}><span class="fr-press-label${child?' fr-category-line':''}" ${child?`title="${esc(label)}"`:''}>${esc(label)}</span>${detail}</button>`;
}

export function categoryTiles(items,{query='',expanded=new Set(),selected=()=>false,hidden=new Set(),row,chooseParentInside=false,directRow}) {
  const search=query.trim().toLocaleLowerCase('ru');
  const ids=new Set(items.map(category=>category.id));
  const matches=category=>category.name.toLocaleLowerCase('ru').includes(search);
  return items.filter(category=>!ids.has(category.parentId)).map(parent=>{
    const children=items.filter(child=>child.parentId===parent.id&&!hidden.has(child.id)&&(matches(parent)||matches(child)));
    if(!children.length&&(hidden.has(parent.id)||!matches(parent)))return '';
    const parentInside=chooseParentInside&&children.length>0;
    const open=children.some(selected)||parentInside&&selected(parent)||expanded.has(parent.id)||Boolean(search);
    const fold=children.length?`<button type="button" class="fr-category-tile-fold${parentInside?' fr-category-group-trigger':''}" data-quick-fold="${esc(parent.id)}"
        aria-expanded="${open}" aria-label="Подкатегории: ${esc(parent.name)}">${parentInside?`<span>${esc(parent.name)}</span>`:''}${icon('down')}</button>`:'';
    return `<section class="fr-category-tile">
      <div class="fr-category-tile-head">${parentInside?'':row(parent,false)}${fold}</div>
      ${children.length?`<div class="fr-category-tile-children fr-menu-children" ${open?'':'hidden'}>${parentInside?row(parent,true,'Без подкатегории'):directRow?.(parent)||''}${children.map(child=>row(child,true)).join('')}</div>`:''}
    </section>`;
  }).join('');
}

export function parentCategoryTiles(parents,attributes,showType=false) {
  return parents.map(category=>`<button type="button" class="fr-category-tile-parent" ${attributes(esc(category.id))}>
    <span>${esc(category.name)}${showType?`<small>${category.type==='income'?'Доходы':'Расходы'}</small>`:''}</span>${icon('forward')}
  </button>`).join('')||'<p class="fr-no-operations">Сначала создайте категорию.</p>';
}

export function enteredMoney(buffer){
  if(!buffer)return 'Сумма';
  return formatEntryMoney(buffer)+' ₽';
}

export function budgetBar(plan,spent,funded=0) {
  const scale=Math.max(plan,spent,1);
  return `<span class="fr-budget-bar fr-budget-bar--wide fr-category-meter ${spent>plan?'fr-meter-over':''}" role="img"
    aria-label="План ${amountText(plan)}, расход ${amountText(spent)}"><span class="fr-meter-funding" style="width:${Math.min(plan,funded)/scale*100}%"></span>
    <span class="fr-meter-spent" style="width:${Math.min(plan,spent)/scale*100}%"></span></span>`;
}
const categoryControls = {
  operation:{action:'data-action',choice:'data-category',search:'data-search-category',menu:'category-create-menu',
    newMain:'new-category',newChild:'new-subcategory'},
  form:{action:'data-section-action',choice:'data-section-action="form-category-select" data-id',search:'data-form-category-search',
    menu:'form-category-menu',newMain:'form-category-new',newChild:'form-subcategory-parent'}
};

export function categoryRows(doc,kind,chosen,query,locked='',scope='operation',ranked='',expanded) {
  const {action,choice,menu}=categoryControls[scope];
  const candidates=ranked?rankedCategories(doc,kind):doc.categories.filter(c=>c.type===kind&&!c.archived&&!c.mergedInto);
  const items=candidates.filter(c=>!locked||c.id===locked||c.parentId===locked);
  const selected=category=>category.id===chosen;
  const rows=categoryTiles(items,{query,expanded,selected,chooseParentInside:ranked==='quick',row:(category,child,label)=>
    categoryTileButton(category,`${choice}="${esc(category.id)}" ${scope==='operation'?'aria-haspopup="dialog" aria-keyshortcuts="Shift+F10"':''}`,{child,selected:selected(category),label})});
  return rows||(query.trim()? `<button type="button" class="fr-operation-picker-choice" ${action}="${menu}">${icon('plus')}<span>Создать «${esc(query.trim())}»</span></button>`
    :'<p class="fr-no-operations">Категорий пока нет.</p>');
}

export function categoryPicker(doc,draft,query,showCreate,locked='',scope='operation',ranked='',expanded) {
  const {action,search,menu,newMain,newChild}=categoryControls[scope];
  const plus=`<button type="button" class="fr-category-new" ${action}="${menu}" aria-label="Создать категорию или подкатегорию" aria-expanded="${showCreate}">${icon('plus')}</button>`;
  return heading('Категория','',plus)+`<div class="fr-payment-actions-search"><input type="search" ${search} placeholder="Поиск" aria-label="Поиск категории или подкатегории" autocomplete="off" value="${esc(query)}"></div>
    <div class="fr-payment-actions-list" data-category-results ${scope==='form'?'data-section-scroll':''}>${categoryRows(doc,draft.kind,draft.categoryId,query,locked,scope,ranked,expanded)}</div>
    <div class="fr-category-create-overlay" ${showCreate?'':'hidden'}>
      <button type="button" class="fr-operation-create-dismiss" ${action}="${menu}" tabindex="-1" aria-label="Закрыть"></button>
      <div class="fr-operation-create-menu" role="group" aria-label="Действия с категориями">${locked?'':`<button type="button" ${action}="${newMain}"><span class="fr-press-label">Создать категорию</span></button>`}
      <button type="button" ${action}="${newChild}"><span class="fr-press-label">Создать подкатегорию</span></button></div>
    </div>`;
}

export function createCategoryScreen(form,parents) {
  if(form.sub&&!form.parentId){
    return heading('В какую категорию?')+`<div class="fr-payment-actions-list">${parentCategoryTiles(parents,id=>`data-parent="${id}"`)}</div>`;
  }
  const title=form.editId?'Переименовать':form.sub?'Новая подкатегория':'Новая категория';
  return heading(title)+`<div class="fr-create-body fr-body"><input class="fr-input" data-name value="${esc(form.name)}" placeholder="Название" aria-label="Название" autocomplete="off" maxlength="100"><p class="fr-create-error" role="alert">${esc(form.error)}</p></div>`+primary(form.editId?'Сохранить':'Добавить','save-category');
}

export function monthHeader(y,m){
  return `<div class="fr-month"><button type="button" aria-label="Предыдущий месяц" data-month="-1">${icon('back')}</button><div class="fr-month-title">${monthText(new Date(y,m,15,12))}</div><button type="button" aria-label="Следующий месяц" data-month="1">${icon('next')}</button></div>`;
}

export function calendarDays(y,m,selected,today,{min='',max='',filterAction='',marked}={}) {
  const offset=(new Date(y,m,1,12).getDay()+6)%7, length=new Date(y,m+1,0,12).getDate();
  const days=Array.from({length},(_,i)=>{
    const date=isoMonth(y,m)+'-'+String(i+1).padStart(2,'0');
    const action=filterAction?`data-section-action="${filterAction}" data-id="${date}"`:`data-date="${date}"`;
    const disabled=(min&&date<min)||(max&&date>max);
    return `<button type="button" class="fr-day fr-period-choice" ${action} aria-label="${dateText(date)}" aria-pressed="${selected===date}"
      ${date===today?'aria-current="date"':''} ${marked?.has(date)?'data-marked':''} ${disabled?'disabled':''}><span class="fr-period-label">${i+1}</span></button>`;
  });
  const week=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(label=>`<span>${label}</span>`).join('');
  return `<div class="fr-week" aria-hidden="true">${week}</div><div class="fr-days" role="group"
    aria-label="${filterAction?'Дни запланированных платежей':'Выбрать дату'}">${'<span aria-hidden="true"></span>'.repeat(offset)}${days.join('')}</div>`;
}

export function calendarGrid(y,m,selected,today,{min='',max=''}={}) {
  const todayAllowed=(!min||today>=min)&&(!max||today<=max);
  return monthHeader(y,m)+calendarDays(y,m,selected,today,{min,max})+
    (todayAllowed?`<button type="button" class="fr-calendar-today" data-date="${today}" aria-pressed="${selected===today}"><span class="fr-press-label">Сегодня</span></button>`:'');
}

export function calendar(kind,y,m,selected,today,title) {
  return heading(title||labels[kind],kind)+`<div class="fr-body fr-calendar"><div class="fu-date-calendar">${calendarGrid(y,m,selected,today)}</div></div>`+primary('Готово','date-next',selected?'':'disabled');
}

const accountTypes={debit:'Безнал',cash:'Наличные',credit:'Кредитная карта'};
export const accountType=account=>account.financeType==='credit'?'credit':account.kind==='cash'?'cash':'debit';
function accountTypeMark(type,withLabel=true){
  return `<span class="fr-type-mark fr-type-${type}"><span class="fr-type-dot" aria-hidden="true"></span>${withLabel?'<span>'+accountTypes[type]+'</span>':''}</span>`;
}
export const accountMark=(account,withLabel=true)=>accountTypeMark(accountType(account),withLabel);
export function accountFieldContents(name,type='',pressable=false){
  return `<span class="fr-account-field-copy"><span class="fr-account-field-name${pressable?' fr-press-label':''}" title="${esc(name)}">${esc(name)}</span>${Object.hasOwn(accountTypes,type)?accountTypeMark(type):''}</span>`;
}
export const accountCardContents=(account,balance,pressable=false)=>`<span class="fr-typed-account-name">${accountMark(account,false)}<strong class="fr-account-field-name${pressable?' fr-press-label':''}" title="${esc(account.name)}">${esc(account.name)}</strong></span>
    <strong class="np-money">${amountText(balance)}</strong>`;
export function accountChoices(doc,balances,selected,operationKind,primaryId,selectAction=''){
  return Object.entries(accountTypes).map(([type,title])=>{
    if(type!=='credit'||operationKind==='income')return '';
    const matches=doc.accounts.filter(a=>!a.archived&&accountType(a)===type);
    if(!matches.length)return '';
    return `<section class="fr-type-group fr-account-section" aria-label="${title}"><h3 class="fr-section-title">${title}</h3>${matches.map(a=>{
      const action=selectAction?`data-section-action="${selectAction}" data-id="${esc(a.id)}"`:`data-account="${esc(a.id)}"`;
      return `<button type="button" ${action} aria-pressed="${a.id===selected}" class="fr-typed-account fr-account-list-item fr-account-choice ${a.id===primaryId?'fr-main-account-row':''}">
       ${accountCardContents(a,balances[a.id],a.id!==primaryId)}</button>`;
    }).join('')}</section>`;
  }).join('');
}
export function withoutAccount(selected,attributes) {
  return `<button type="button" class="fr-operation-picker-choice fu-no-account" ${attributes} aria-pressed="${selected===null}">
    <span><span class="fr-press-label">Обычный расход</span><span class="fr-payment-actions-parent">Без кредитной карты</span></span></button>`;
}
export function accounts(doc,balances,selected,operationKind,{shortfall=0,transfer=false,primaryId='',canCreate=false}={}){
  const rows=accountChoices(doc,balances,selected,operationKind,primaryId)+withoutAccount(selected,'data-account=""');
  const warning=shortfall?`<aside class="fr-funds-warning">
    <div role="status"><strong>Не хватает ${amountText(shortfall)}</strong><p>Выберите другой счёт${transfer?' или сделайте перевод':''}.</p></div>
    ${transfer?'<button type="button" class="fr-section-secondary" data-action="fund-expense">Сделать перевод</button>':''}</aside>`:'';
  const create=canCreate?'<button type="button" class="fr-section-secondary" data-action="operation-account-new">Создать счёт</button>':'';
  return heading('Способ оплаты')+`<div class="fr-payment-actions-list">${warning}${create}${rows}</div>`;
}

export function categoryLabel(doc,id) {
  const category=doc.categories.find(c=>c.id===id);
  return {name:category?.name||'Выбрать категорию',parent:category?.parentId?doc.categories.find(c=>c.id===category.parentId)?.name:''};
}
function reviewRow(field,label,value,mark,extra='',disabled=false){
  return `<button type="button" class="fr-review-row fr-editable-row ${extra}" data-edit="${field}" aria-label="${label}" ${disabled?'disabled':''}><span class="fr-row-text"><span class="fr-press-label">${value}</span></span>${icon(mark)}</button>`;
}

export function review(doc,draft,previous,dirty,error,busy,archived=false,refundable=false,quickReview=null,history='',{hint,duplicate,repeatable,repeating}={}) {
  const {name,parent}=categoryLabel(doc,draft.categoryId),account=doc.accounts.find(a=>a.id===draft.accountId);
  const readonly=archived||previous?.cancelled;
  const statement=account?.credit?.grace.mode==='statement';
  const statementDue=statement&&draft.creditDueDate;
  const hasAccounts=doc.accounts.some(a=>!a.archived);
  const parts=previous?.kind==='expense'&&!dirty?doc.operations.filter(o=>o.kind==='refund'&&!o.cancelled&&o.referenceId===previous.id):[];
  const returned=parts.reduce((sum,o)=>sum+o.amount,0);
  const breakdown=parts.length?`<section class="fr-section-panel simple-parts">
    <strong>Вернули ${amountText(returned)}</strong>
    ${parts.map(o=>`<div><span>${esc(o.note||'Возврат')}<small>${dateText(o.date)}</small></span><b>${amountText(o.amount)}</b></div>`).join('')}
    <div><span>Мой расход</span><b>${amountText(previous.amount-returned)}</b></div></section>`:'';
  return heading(repeating?'Новый расход':labels[draft.kind],draft.kind)+`<div class="fr-review-body">
<div class="fr-review-card">
${reviewRow('amount','Изменить сумму',enteredMoney(draft.amount),'pencil','fr-review-money',readonly)}
${duplicate?'<div class="fr-payment-actions-parent fr-match" role="status">Похожая операция уже есть. Совпадают дата, сумма и категория.</div>':''}
${reviewRow('category','Выбрать категорию',parent?`<span class="fr-review-category-path">${quickReview?esc(parent)+' → ':''}${esc(name)}</span>`+(quickReview?'':`<span class="fr-payment-actions-parent">${esc(parent)}</span>`):esc(name),'pencil','',readonly)}
${reviewRow('date','Изменить дату',esc(draft.date===quickReview?.today?'Сегодня':dateText(draft.date)),'calendar','',readonly)}
${draft.kind==='expense'&&(account||doc.accounts.some(a=>!a.archived&&a.financeType==='credit'))?reviewRow('account','Способ оплаты',(account?esc(account.name):'Обычный расход')+(account&&hint?`<span class="fr-payment-actions-parent">${esc(hint)}</span>`:''),'wallet','fr-account',readonly):''}
${statementDue||statement&&!previous?reviewRow('credit-date','Изменить срок погашения по выписке',statementDue?`До ${esc(dateText(statementDue))} по выписке`:'Указать срок по выписке','calendar','',readonly):''}
<button type="button" class="fr-review-row fr-editable-row fr-note-link" data-edit="note"><span class="fr-press-label">${draft.note?'Заметка':'Добавить заметку'}</span>${draft.note?'<span class="fr-note-present" aria-hidden="true"></span>':''}</button>
${draft.kind==='expense'&&(!readonly||draft.receipt)?`<button type="button" class="fr-section-nav" data-edit="receipt">
  <span class="fr-receipt-link-label">${icon('receipt')}${draft.receipt?'Открыть фото чека':'Добавить фото чека'}</span>${icon('forward')}
</button>`:''}
</div>${breakdown}${history}${previous?.cancelled?'<p class="fr-no-operations">Операция отменена</p>':archived?'<p class="fr-no-operations">Счёт в архиве</p>':''}

${previous&&!readonly&&!dirty?`<button type="button" class="fr-section-secondary fr-section-danger fr-record-cancel" data-action="cancel">Отменить операцию</button>`:''}
<p class="fr-create-error" role="alert">${esc(error)}</p></div>`+
  (readonly?'':!previous||dirty?primary('Сохранить','save',busy?'disabled':''):
   repeatable&&refundable?`<div class="fr-action-islands fr-action-pair">
    ${primary('Повторить','repeat-expense')}
    <button type="button" class="fr-more-island" data-action="refund">Возврат</button>
   </div>`:repeatable?primary('Повторить расход','repeat-expense'):refundable?primary('Записать возврат','refund'):'');

}

export const noteScreen=(text,readonly)=>heading('Заметка')+`<button class="fr-note-done" type="button" data-action="accept-note" ${text.length>500?'disabled':''}><span class="fr-press-label">Готово</span></button><textarea class="fr-note-textarea" aria-label="Текст заметки" ${readonly?'readonly':''}>${esc(text)}</textarea><div class="fr-note-count ${text.length>500?'fr-over-limit':''}">${text.length} / 500</div>`;

const operationTypes={...labels,transfer:'Погашение',adjustment:'Корректировка',refund:'Возврат'};
export function recentOperationRows(doc,rows,accountId,{compact=false}={}){
  return rows.map(o=>{
    const label=o.kind==='refund'?'Возврат'+(o.note?' · '+o.note:''):o.allocations[0]?.categoryId?categoryLabel(doc,o.allocations[0].categoryId).name:operationTypes[o.kind]||'Операция';
    const outgoing=o.kind==='expense'||o.kind==='transfer'&&(compact?o.transferTarget==='external':o.accountId===accountId);
    const sign=outgoing?'−':compact&&['income','refund'].includes(o.kind)?'+':'';
    return `<button type="button" class="fr-recent-operation ${o.cancelled?'fr-cancelled':''}" data-operation="${esc(o.id)}">
      <span><span class="fr-press-label">${esc(label)}</span>${compact?'':`<small>${dateText(o.date)}</small>`}${o.cancelled?'<small>Отменена</small>':''}</span>
      <strong class="fr-operation-amount">${sign}${amountText(o.amount)}</strong></button>`;
  }).join('')||'<p class="fr-no-operations">Операций пока нет.</p>';
}

export function operationRows(doc,rows,query='',categoryContext=''){
  const normalize=s=>s.normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё','е');
  const q=normalize(query).trim();
  const terms=q.split(/\s+/).filter(Boolean);
  let day;
  return rows.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).map(o=>{
    const part=categoryContext?o.allocations.find(a=>a.categoryId===categoryContext||doc.categories.find(c=>c.id===a.categoryId)?.parentId===categoryContext):o.allocations[0];
    const category=categoryLabel(doc,part?.categoryId);
    const type=o.kind==='transfer'?'Погашение':operationTypes[o.kind]||'Операция';
    const account=doc.accounts.find(a=>a.id===o.accountId)?.name||'';
    const destination=doc.accounts.find(a=>a.id===o.toAccountId)?.name;
    const categoryName=o.allocations[0]?.categoryId ? [category.parent,category.name].filter(Boolean).join(' ') : '';
    const haystack=normalize([type,categoryName,account,destination,o.note,o.receipt?'чек фото':'',o.note?'заметка':'',String(o.amount/100).replace('.',',')].filter(Boolean).join(' '));
    if(!terms.every(term=>haystack.includes(term)))return '';
    const group=o.date!==day?`<h2 class="fr-operation-date">${dateText(o.date)}</h2>`:'';
    day=o.date;
    const accountPath=destination?[account,destination].filter(Boolean).join(' → '):account;
    const compact=categoryContext&&!category.parent;
    return group+`<button type="button" class="fr-operation-row ${categoryContext?'fu-category-operation':''} ${compact?'fr-operation-compact':''} ${o.cancelled?'fr-cancelled':o.kind}" data-operation="${esc(o.id)}">
      ${!categoryContext?`<span class="fr-operation-name"><span class="fr-press-label">${o.kind==='refund'&&o.note?'Возврат · '+esc(o.note):type}</span></span>`:category.parent?`<span class="fr-operation-name"><span class="fr-press-label fr-category-line" title="${esc(category.name)}">${esc(category.name)}</span></span>`: ''}<span class="fr-operation-amount${compact?' fr-press-label':''}">${['income','refund'].includes(o.kind)?'+':o.kind==='expense'?'−':''}${amountText(categoryContext&&part?part.amount:o.amount)}</span>
      ${categoryName&&!categoryContext?`<span class="fr-operation-category"><span class="fr-press-label${category.parent?' fr-category-line':''}" ${category.parent?`title="${esc(category.name)}"`:''}>${esc(category.name)}</span>${category.parent?`<small>${esc(category.parent)}</small>`:''}</span>`:''}
      ${accountPath?`<span class="fr-operation-account">${esc(accountPath)}</span>`:''}
      ${o.cancelled?'<span class="fr-operation-status">Операция отменена</span>':''}</button>`;
  }).join('')||`<p class="fr-no-operations">${q?'Операции не найдены.':'Операций пока нет.'}</p>`;
}

export const unsaved=(attribute='data-action',stay='stay',discard='discard')=>heading('Выйти без сохранения?')+
  `<div class="fr-unsaved-content"><p class="fr-unsaved-message">Изменения не будут сохранены.</p><div class="fr-unsaved-actions">
    <button type="button" class="fr-primary" ${attribute}="${stay}">Вернуться к редактированию</button>
    <button type="button" class="fr-unsaved-discard" ${attribute}="${discard}">Выйти без сохранения</button></div></div>`;

export function receiptScreen(photo,readonly,error='',visit,busy=false,existing=false){
  const {preview,qr,applyQr,loading}=visit||{};
  const shown=preview||photo;
  const disabled=loading||busy?'disabled':'';
  const picker=label=>`<label class="fr-section-secondary fr-receipt-picker">
    <input type="file" accept="image/*" aria-label="${label}" data-receipt-file ${disabled}>${label}
  </label>`;
  return heading('Фото чека')+`<div class="np-body fr-receipt-body">
    ${validReceipt(shown)?`<div class="fr-receipt-photo-viewport" data-receipt-photo-viewport>
      <img class="fr-receipt-photo" src="${shown}" alt="Фото чека">
    </div>`:''}
    ${readonly||preview?'':picker(photo?'Заменить':'Добавить фото')+
      (photo?`<button class="fr-section-secondary" type="button" data-action="receipt-remove" ${disabled}>Удалить</button>`:'')}
    ${!readonly&&!existing?'<p class="fr-muted">Фото сохранится вместе с расходом.</p>':''}
    <p class="fr-create-error" role="status">${loading?'Готовим фото…':busy?'Сохраняем…':esc(error)}</p>
  </div>`+(preview?`<div class="fr-action-islands fr-action-pair fr-receipt-actions">
    ${primary('Сохранить','receipt-attach',disabled)}${picker('Заменить')}
  </div>`:'');
}
