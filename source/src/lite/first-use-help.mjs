import {esc,icon} from './screens.mjs';
import {animatePopover,cancelPopoverAnimation,closeAnimatedDialog} from '../popovers.mjs';

export const topics={
  operations:{
    title:'Доходы, расходы и категории', summary:'Записывайте покупки и поступления. Категории покажут, на что ушли деньги.',
    queries:'как начать куда ушли деньги первый запуск без счета аванс зарплата история заметка ошибка покупка',
    steps:['На главном экране потяните ползунок вверх для расхода или вниз для дохода. Можно нажать на подпись или использовать клавиши ↑ и ↓ на ползунке.',
      'Введите сумму и нажмите на категорию под клавиатурой. Если нужной кнопки нет, откройте «Другие категории», выберите категорию или подкатегорию и нажмите «Далее».',
      'Перед сохранением проверьте сумму, категорию, дату. При необходимости измените их или добавьте заметку. В разделе «Операции» можно открыть запись, исправить её или отменить.'],
    example:'Аванс можно добавить как подкатегорию «Зарплаты». Первый расход можно записать сразу, даже если доходов ещё нет.',
    faq:['Можно ли указать подкатегорию позднее?','Да. Откройте запись, нажмите «Выбрать категорию», отметьте подкатегорию и сохраните изменения.'],
    related:['summary','accounts','income-plans']
  },
  accounts:{
    title:'Счета и кошельки', summary:'Добавьте карты и наличные, если хотите видеть, сколько денег у вас на каждом счёте.',
    empty:'Добавьте карту или кошелёк, чтобы начать учёт остатков.',
    queries:'остаток карта кошелек наличные деньги банк основной без счета куда делись старые записи',
    steps:['Нажмите «Добавить счёт», отметьте тип и нажмите «Далее».',
      'Введите название и сумму, которая фактически есть на счёте сейчас. Сохраните.',
      'В меню «Ещё» раздела можно выбрать основной счёт. Он будет предложен в новой операции. При необходимости выберите другой счёт или «Без счёта».'],
    example:'На карте уже есть 10 000 ₽. Укажите их при создании. Сводка покажет учтённый остаток, а сумма доходов за месяц сохранится прежней.',
    faq:['Что будет с записями, сделанными до создания счёта?','Они останутся в истории и сводке. Их суммы не прибавляются к остатку счёта.'],
    related:['operations','transfer','credit']
  },
  plan:{
    title:'План',summary:'Здесь видно, сколько за месяц ожидается получить и оплатить. Стрелками меняйте месяц. Нажмите «Ближайшие события» или потяните нижнюю ручку вверх.',
    queries:'шторка остров план расходы доходы месяц управление события порядок',
    steps:['Выберите месяц стрелками. В карточках видно, сколько запланировано, сколько уже получено или оплачено и сколько ещё осталось.',
      'Потяните ручку над нижним островом вверх или нажмите на неё. В шторке откройте нужное событие. Нажмите на «Доходы» или «Платежи», чтобы открыть их список.',
      'Чтобы изменить доли категорий, откройте «Распределение» и сохраните изменения на нужный период.',
      'Чтобы поменять порядок событий, удерживайте «План» на нижнем острове и выберите порядок.'],
    example:'Чтобы добавить оплату интернета, откройте «План» → «Платежи» и создайте платёж.',
    faq:['Где поменять сумму или дату?','Откройте платёж или план дохода в разделе «План». После сохранения карточки месяца покажут пересчитанные суммы.'],
    related:['income-plans','payments','distribution','savings']
  },
  'income-plans':{
    title:'Планы доходов',summary:'Укажите, сколько денег ожидаете и когда. Когда они поступят, запишите получение по этому плану.',
    empty:'Добавьте первое ожидаемое поступление.',
    queries:'будущий доход зарплата когда придут деньги ожидание поступление частично получил связать',
    steps:['Нажмите «Добавить запланированный доход». Укажите сумму, категорию, дату начала и повторение.',
      'Когда получите деньги, выберите конкретное ожидание при записи дохода или откройте его из «Планов доходов». Проверьте сумму и дату.',
      'Если пришла часть суммы, отметьте «Получен частично» и нажмите «Далее». Оставшаяся сумма будет видна в плане.'],
    example:'Ожидается 50 000 ₽, пришло 20 000 ₽. После записи фактический доход увеличится на 20 000 ₽, ещё 30 000 ₽ останутся в ожидании.',
    faq:['Доход уже есть в истории. Как добавить его в план?','В «Планах доходов» нажмите «Связать записанный доход», выберите запись и ожидание. Повторного зачисления не будет.'],
    related:['distribution','operations','summary']
  },
  distribution:{
    title:'Распределение плана',summary:'Распределите ожидаемый доход по категориям. Так будет видно, сколько запланировано на каждую и сколько уже потрачено.',
    empty:'Укажите доли категорий для выбранного месяца.',
    queries:'проценты деньги ползунки свободно к распределению бюджет конверты 100 сумма месяц',
    steps:['Выберите месяц с ожидаемым доходом.',
      'Передвиньте ползунок нужной категории или введите процент. Оставшаяся доля видна сверху.',
      'Нажмите «Сохранить» и выберите, для какого периода применить изменения. В сводке появятся шкалы настроенных категорий.'],
    example:'При плане 50 000 ₽ доля 20% даёт 10 000 ₽ на категорию. Ожидаемые деньги станут фактическими только после записи поступления.',
    faq:['Почему ползунок остановился?','Свободный процент исчерпан. Уменьшите долю другой категории или оставьте текущие значения.'],
    related:['income-plans','summary','savings']
  },
  summary:{
    title:'Сводка',summary:'Посмотрите, сколько получили и потратили за выбранный месяц и на что ушли деньги.',
    queries:'итог баланс почему минус чем отличается доход расход остаток статистика отчет',
    steps:['Откройте «Сводку» с главного экрана. Стрелками выберите месяц.',
      'Нажмите на сумму результата, чтобы увидеть, как она считается. Откройте «Ещё», чтобы увидеть доходы и расходы.',
      'Возвраты уменьшают расходы в месяце возврата.'],
    example:'Получили 50 000 ₽, потратили 32 500 ₽. Результат месяца — 17 500 ₽, даже если на карте сейчас другая сумма.',
    faq:['Почему результат отрицательный?','В выбранном месяце записано больше расходов, чем доходов. Проверьте даты операций и наличие пропущенных записей.'],
    related:['operations','accounts','income-plans','distribution']
  },
  payments:{
    title:'Платежи',summary:'Запланируйте регулярные и разовые платежи. Проверяйте, что осталось оплатить, и отмечайте оплату.',
    empty:'Добавьте первый платёж, чтобы увидеть его в расписании.',
    queries:'жкх коммуналка аренда подписка когда оплатить оплачено просрочен',
    steps:[
      'В «Платежах» создайте платёж, укажите сумму, дату, повторение и категорию.',
      'Откройте платёж и запишите фактическую оплату. Оплата попадёт в расходы.',
      'Чтобы оплатить несколько платежей, в списке «К оплате» нажмите и удерживайте один платёж, затем отметьте остальные.'],
    example:'Создайте ежемесячную оплату интернета. Каждый месяц открывайте новый платёж и отмечайте фактическую оплату.',
    faq:['Приложение само отправит деньги?','Оплату выполняете вы. FinRate помогает её запланировать и записать.'],
    related:['accounts','operations']
  },
  savings:{
    title:'Накопления',summary:'Поставьте денежную цель и следите, сколько уже отложено и сколько ещё нужно.',
    empty:'Создайте первую цель.',
    queries:'копить накопить отложить отпуск цель резерв',
    steps:['Добавьте цель и введите её сумму.',
      'В разделе «Планы доходов» откройте «Распределить план доходов» и задайте долю для цели. Она применяется к поступлениям, связанным с планом.',
      'Откройте цель, чтобы посмотреть накопленное, записать расход цели или отметить её достижение.'],
    example:'Создайте цель «Отпуск» на 60 000 ₽. Долю дохода для неё можно изменить позже.',
    faq:['Почему цель есть, а накоплений пока нет?','Целевая сумма задаёт ориентир. Накопление по доле появляется после получения соответствующего дохода.'],
    related:['distribution','income-plans','summary']
  },
  credit:{
    title:'Кредитные карты',summary:'Добавьте кредитку, чтобы видеть долг, доступный лимит и сроки погашения.',
    empty:'Добавьте первую кредитную карту.',
    queries:'кредитка долг погашение льготный беспроцентный срок лимит выписка',
    steps:['При создании кредитки введите лимит и срок погашения по правилам вашей карты.',
      'Если долг уже есть, укажите сумму и дату погашения. Покупки можно записывать с этой карты.',
      'Откройте карту и нажмите «Погасить долг». Сумма уменьшит долг без повторного расхода.'],
    example:'Из лимита 100 000 ₽ вы потратили 15 000 ₽. По кредитному лимиту доступно 85 000 ₽.',
    faq:['Лимит карты прибавится к остаткам?','В учтённых остатках учитываются собственные деньги. Лимит и долг видны отдельно в карточке кредитки.'],
    related:['operations','plan']
  },
  transfer:{
    title:'Перевод',summary:'Запишите перемещение денег между своими счетами. FinRate обновит оба остатка.',
    empty:'Выберите счета, между которыми перевели деньги.',
    queries:'перекинуть деньги с карты на карту снять наличные пополнить не хватает средств',
    steps:['Добавьте два действующих обычных счёта, если их пока нет.',
      'Выберите счёт в каждом поле. Когда оба счета указаны, нажмите «Далее».',
      'Введите сумму, проверьте счета и дату, затем сохраните. Для погашения кредитки начните из карточки карты.'],
    example:'Перевод 1 000 ₽ с карты в кошелёк уменьшит остаток карты на 1 000 ₽ и увеличит остаток кошелька на ту же сумму.',
    faq:['Где перевод в доходах и расходах?','Перевод между своими счетами меняет их остатки. Результат месяца сохраняется прежним.'],
    related:['accounts','credit','summary']
  },
  'data-management':{
    title:'Управление данными',summary:'Сохраните зашифрованную копию, чтобы восстановить записи или перенести их в этот образец на другом устройстве.',
    queries:'резервная копия экспорт импорт бэкап восстановить сбросить удалить скачать где хранятся данные новый телефон',
    steps:['В «Управлении данными» выберите «Сохранить резервную копию». Задайте пароль длиной от 12 символов и скачайте файл.',
      'Для восстановления выберите этот файл и введите пароль. Копия заменит текущие данные FinRate.',
      'Чтобы заново пройти первый запуск, нажмите «Начать проверку заново» и подтвердите сброс.'],
    example:'Сохраните копию перед проверкой сброса, чтобы потом вернуть свои тестовые записи.',
    faq:['Что делать, если копия не открывается?','Проверьте, что выбран нужный файл и введён пароль именно от него.'],
    related:['operations','accounts']
  }
};
topics['distribution-offer']={...topics.distribution,title:'Распределение плана'};

topics['income-choice']={...topics['income-plans'],title:'Записать доход',
  summary:'Выберите ожидаемое поступление или запишите другой доход.'};

const amountSteps=[
  'Введите сумму на клавиатуре. Для копеек используйте запятую.',
  'Нажмите на категорию или подкатегорию под клавиатурой. Если нужной нет, откройте «Другие категории».',
  'Проверьте запись в карточке и нажмите «Сохранить».'
];
const amountFaq=['Почему кнопки под клавиатурой меняются?','Сначала FinRate предлагает несколько вариантов. После сохранения записей здесь появляются категории и подкатегории, которыми вы чаще пользуетесь.'];

Object.assign(topics,{
  welcome:{
    title:'Добро пожаловать в FinRate!',
    summary:'FinRate помогает вести личный бюджет: записывайте доходы и расходы и смотрите, на что уходят деньги. Для начала запишите одну покупку.',
    steps:['На главном экране выберите «Расход» или «Доход», чтобы сделать первую запись.',
      'Откройте «Операции», чтобы посмотреть записи, или «Сводку», чтобы увидеть картину за месяц.',
      'Когда понадобится, запланируйте платежи или начните копить на цель.'],
    example:'Запишите сегодняшнюю покупку, выберите категорию, а затем посмотрите, где эта запись появилась в «Операциях».',
    faq:['Где найти подсказку снова?','Нажмите ⓘ рядом с названием экрана. Кнопка «Подробнее» откроет инструкцию по этому разделу.'],
    related:['expense-amount','summary','accounts']
  },
  'expense-amount':{
    title:'Записать расход',summary:'Введите сумму и выберите категорию или подкатегорию, чтобы знать, на что уходят деньги.',
    intro:'Введите сумму и выберите категорию или подкатегорию, чтобы знать, на что уходят деньги. Сначала FinRate предлагает несколько вариантов. Со временем под клавиатурой появятся те, которыми вы чаще пользуетесь.',
    steps:amountSteps,example:'Введите 350 ₽ и выберите «Кафе и рестораны». Расход появится в этой категории после сохранения.',faq:amountFaq,related:['choose-category','review-operation']
  },
  'income-amount':{
    title:'Записать доход',summary:'Введите сумму и выберите категорию, чтобы видеть, откуда пришли деньги.',
    intro:'Введите сумму и выберите категорию или подкатегорию, чтобы видеть, откуда пришли деньги. Сначала FinRate предлагает несколько вариантов. Со временем под клавиатурой появятся те, которыми вы чаще пользуетесь.',
    steps:amountSteps,example:'Введите сумму аванса и выберите «Зарплата» или её подкатегорию «Аванс».',faq:amountFaq,related:['choose-category','income-plans','review-operation']
  },
  'choose-category':{
    title:'Выбор категории',summary:'Выберите категорию или раскройте её, чтобы выбрать подкатегорию. Нажмите «+», чтобы добавить свою.',
    intro:'Здесь полный список. Выберите категорию или раскройте её, чтобы увидеть подкатегории. Нажмите «+», чтобы создать категорию или добавить подкатегорию к существующей.',
    steps:['Введите название в поиск или прокрутите список.','Нажмите на группу, чтобы раскрыть её. Пункт «Без подкатегории» выбирает всю категорию.','Через «+» выберите «Создать категорию» или «Создать подкатегорию». Во втором случае укажите родительскую категорию, введите название и нажмите «Добавить».','Нажмите на подходящую строку. Выбранное значение подставится сразу.'],
    example:'В «Кафе и рестораны» можно добавить подкатегорию «Кофе с собой».',faq:['Можно ли выбрать только категорию?','Да. Если категория раскрывается, выберите «Без подкатегории».'],related:['expense-amount','income-amount','review-operation']
  },
  'review-operation':{
    title:'Карточка операции',summary:'Проверьте сумму, категорию, дату. Нажмите на строку, если нужно её изменить.',
    intro:'Проверьте сумму, категорию, дату. FinRate предлагает сегодняшнюю дату. Нажмите на строку, чтобы что-то изменить, затем сохраните запись.',
    steps:['Сверьте сумму и категорию. Для подкатегории в карточке виден весь путь.','Проверьте дату. При желании добавьте заметку.','Нажмите «Сохранить». Запись появится в «Операциях».'],
    example:'Вчерашний расход можно внести сегодня. Просто нажмите на дату и выберите вчерашнюю.',faq:['Можно ли потом исправить запись?','Да. Откройте её в «Операциях», внесите изменения и сохраните.'],related:['operation-history','accounts']
  },
  'operation-history':{
    ...topics.operations,title:'Операции',queries:topics.operations.queries+' повторить расход возврат фото чек заметка',steps:['Найдите запись по категории, сумме или заметке. В фильтрах «С чеком» и «С заметкой» можно включить вместе.','Откройте обычный расход и нажмите «Повторить». Проверьте новую запись за сегодня и сохраните её. Старые фото и заметка останутся в исходной записи.','Если вам вернули деньги за покупку или её часть, откройте покупку и нажмите «Возврат».'],summary:'Здесь история записей. Найдите нужную операцию через поиск или откройте её, чтобы посмотреть и исправить детали.'
  },
  categories:{
    title:'Категории и подкатегории',
    summary:'Здесь можно создавать и настраивать категории доходов и расходов. Подкатегории помогают уточнить, откуда пришли или на что ушли деньги.',
    example:'В категории «Кафе и рестораны» можно завести подкатегорию «Кофе с собой».',
    faq:['Где посмотреть операции подкатегории?','Откройте категорию и выберите нужную подкатегорию в её карточке.'],
    steps:['Выберите «Расходы» или «Доходы».','Через «Ещё» добавьте категорию или подкатегорию. Для подкатегории укажите, к какой категории она относится.','Откройте существующую категорию, чтобы посмотреть её записи или изменить настройки.'],related:['choose-category','operations']
  }
});

export function attachHelp(title,key) {
  const group=document.createElement('div');
  group.className='fu-title-group';
  title.before(group);
  group.append(title);
  group.insertAdjacentHTML('beforeend',`<button type="button" class="fu-help-trigger"
    aria-label="Помощь по разделу" data-help="${key}" data-help-brief>${icon('info')}</button>`);
  return group.lastElementChild;
}

for(const key of ['accounts','transfer'])delete topics[key];
for(const topic of Object.values(topics))if(topic.related)topic.related=topic.related.filter(key=>topics[key]);
const keys=Object.keys(topics).filter(key=>key!=='distribution-offer');

export function placeHelp(dialog,anchor){
  const target=anchor?.querySelector('svg');
  if(!target||!anchor.isConnected)return;
  const end=target.getBoundingClientRect();
  const width=dialog.offsetWidth;
  const center=end.left+end.width/2;
  const left=Math.max(12,Math.min(innerWidth-width-12,center-width/2));
  const top=end.bottom+10;
  dialog.style.setProperty('--help-tip-x',(center-left)+'px');
  dialog.style.left=left+'px';
  dialog.style.top=top+'px';
  dialog.style.maxHeight=Math.max(90,innerHeight-top-16)+'px';
  dialog.dataset.helpTip='';
}

export function flyHelp(dialog,anchor,opening) {
  const icon=anchor?.querySelector('svg');
  if(!icon||matchMedia('(prefers-reduced-motion: reduce)').matches||!dialog.animate)return null;
  cancelPopoverAnimation(dialog);
  const card=dialog.getBoundingClientRect();
  const end=icon.getBoundingClientRect();
  if(!card.width||!card.height||!end.width||!end.height)return null;
  const x=end.x+end.width/2-card.x-card.width/2;
  const y=end.y+end.height/2-card.y-card.height/2;
  const dx=end.width/card.width,dy=end.height/card.height;
  const duration=Number.parseFloat(getComputedStyle(dialog).getPropertyValue('--help-flight-ms'));
  const direction=opening?'reverse':'normal';
  dialog.dataset.helpFlight=opening?'in':'out';
  const easing='cubic-bezier(.4,0,.24,1)';
  const contents=[...dialog.children].map(child=>child.animate([
    {opacity:1},{opacity:0,offset:.45},{opacity:0}
  ],{duration,direction,fill:'both',easing:'ease-in-out'}));
  const flight=dialog.animate([
    {transform:'translate(0,0) scale(1,1)',opacity:1,offset:0},
    {transform:`translate(${x*.77}px,${y*.77}px) scale(.37,.26)`,opacity:1,offset:.77},
    {transform:`translate(${x}px,${y}px) scale(${dx},${dy})`,opacity:0,offset:1}
  ],{duration,direction,fill:'both',easing});
  return flight.finished.catch(()=>{}).then(()=>{
    if(opening)dialog.dataset.helpSettled="";
    else dialog.close();
    flight.cancel();
    contents.forEach(animation=>animation.cancel());
    delete dialog.dataset.helpFlight;
  });
}

export function openHelp(initial='',brief=false, page=null, onExit=null, onLayout=null, firstVisit=null, trigger=null) {
  const previous=trigger||document.activeElement;
  const dialog=page||document.createElement('dialog');
  dialog.classList.add(page?'fu-help-page':'fu-help-dialog');
  if(!page)dialog.setAttribute('aria-labelledby','fu-help-title');
  let view=initial,query='';
  const history=[];
  function searchMarkup(){
    const tokens=query.toLocaleLowerCase('ru').replaceAll('ё','е').match(/[а-яa-z0-9]+/g)?.filter(word=>word.length>2&&!['как','для','что','где','мне','можно','это','если','почему','финрейт'].includes(word))||[];
    const results=keys.map(key=>{
      const t=topics[key];
      const text=[t.title,t.summary,t.queries,...t.steps,t.example,...t.faq].join(' ').toLocaleLowerCase('ru').replaceAll('ё','е');
      return {key,score:tokens.reduce((score,word)=>score+(text.includes(word.slice(0,word.length>4?-1:undefined))?1:0),0)};
    }).filter(row=>!tokens.length||row.score).sort((a,b)=>b.score-a.score);
    return results.map(({key})=>topicButton(key,true)).join('')||'<p>Попробуйте поискать по словам «остаток», «зарплата» или «резервная копия».</p>';
  }
  function topicButton(key,detail=false){
    const t=topics[key];
    return `<button type="button" class="fu-topic-card" data-fu-topic="${key}"><span><strong>${esc(t.title)}</strong>${detail?`<small class="fr-muted">${esc(t.summary)}</small>`:''}</span></button>`;
  }
  function render(){
    const topic=topics[view];
    if(!brief){
      delete dialog.dataset.helpTip;
      for(const name of ['left','top','max-height'])dialog.style.removeProperty(name);
    }
    dialog.classList.toggle('fu-help-compact',brief);
    dialog.classList.toggle('fr-guidance',brief);
    const header=page?`<header class="fr-header"><button type="button" class="fr-back" data-fu-back aria-label="Назад">${icon('back')}</button>
      <h1 class="fr-title" id="fu-help-title" tabindex="-1">Знакомство с FinRate</h1></header>`:`<header class="fu-help-head">
      ${topic&&!brief?`<button type="button" data-fu-back aria-label="Назад">${icon('back')}</button>`:''}
      <h2 id="fu-help-title" tabindex="-1" autofocus>${brief?esc(topic.title):'Как это работает'}</h2>
      ${brief?'':'<button type="button" data-fu-close aria-label="Закрыть справку">×</button>'}</header>`;
    const bodyClass=page?'fu-help-body np-body':'fu-help-body';
    dialog.innerHTML=header+
      (brief?`<div class="${bodyClass}"><p>${esc(firstVisit?topic.intro||topic.summary:topic.summary)}</p><div class="fr-guidance-actions"><button type="button" data-fu-ok>Понятно</button><button type="button" data-fu-more>Подробнее</button></div></div>`:topic?`<article class="${bodyClass}"><h3>${esc(topic.title)}</h3><p>${esc(topic.summary)}</p>
        <ol>${topic.steps.map(step=>'<li>'+esc(step)+'</li>').join('')}</ol>
        <p class="fr-section-panel"><strong>Пример</strong><br>${esc(topic.example)}</p>
        <h4>${esc(topic.faq[0])}</h4><p>${esc(topic.faq[1])}</p>
        <h4>Связанные темы</h4>${topic.related.map(key=>topicButton(key)).join('')}</article>`:
        `<label class="fu-help-search"><span class="fr-visually-hidden">Поиск в справке</span><input type="search"
          aria-label="Поиск в справке" placeholder="Поиск в справке" value="${esc(query)}"></label>
          <div class="${bodyClass}" data-fu-results>${searchMarkup()}</div>`);
    if(brief&&view==='welcome'){
      dialog.querySelector('.fr-guidance-actions').insertAdjacentHTML('beforebegin',
        `<p class="fr-guidance-return">Подсказку можно снова открыть через <span>${icon('info')}</span> рядом с названием.</p>`);
    }
    onLayout?.();
  }
  render();
  function dismiss(){
    if(dialog.dataset.helpFlight||dialog.dataset.closing)return;
    if(brief){
      firstVisit?.seen();
      const anchor=previous?.closest('[data-help-brief]');
      if(flyHelp(dialog,anchor,false))return;
    }
    return closeAnimatedDialog(dialog);
  }
  dialog.onclick=event=>{
    if(dialog.dataset.helpFlight||dialog.dataset.closing)return;
    if(event.target.closest('[data-fu-ok],[data-fu-close]'))return dismiss();
    if(!page&&event.target===dialog){
      const bounds=dialog.getBoundingClientRect();
      if(event.clientX<bounds.left||event.clientX>bounds.right||
        event.clientY<bounds.top||event.clientY>bounds.bottom)return dismiss();
    }
    if(event.target.closest('[data-fu-more]')){
      firstVisit?.seen();
      history.length=0;
      history.push({view:'',brief:false});
      brief=false;
    }else if(event.target.closest('[data-fu-back]')){
      if(page&&!view)return onExit();
      ({view,brief}=history.pop()||{view:'',brief:false});
    }else{
      const key=event.target.closest('[data-fu-topic]')?.dataset.fuTopic;
      if(!key)return;
      history.push({view,brief});
      view=key;
    }
    render();
    dialog.querySelector('#fu-help-title').focus({preventScroll:true});
  };
  dialog.oninput=event=>{
    query=event.target.value;
    dialog.querySelector('[data-fu-results]').innerHTML=searchMarkup();
  };
  if(page){
    dialog.querySelector('#fu-help-title').focus({preventScroll:true});
    return;
  }
  const place=()=>{if(brief&&!dialog.dataset.helpFlight)placeHelp(dialog,previous);};
  window.addEventListener('resize',place);
  dialog.addEventListener('close',()=>{
    window.removeEventListener('resize',place);
    dialog.remove();
    if(firstVisit)firstVisit.closed();
    else if(previous?.isConnected)previous.focus({preventScroll:true});
  },{once:true});
  document.body.append(dialog);
  dialog.oncancel=event=>{event.preventDefault();dismiss();};
  dialog.showModal();
  place();
  dialog.querySelector('#fu-help-title').focus({preventScroll:true});
  if(!brief||!flyHelp(dialog,previous?.closest('[data-help-brief]'),true))animatePopover(dialog);
}
