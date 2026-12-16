import {addAccount} from './engine/model.mjs';
import {localDate,saveOperation} from './engine/operations.mjs';
import {confirmPlannedIncome,saveIncome} from './engine/planning.mjs';
import {savePaymentPlan} from './engine/scheduled-payments.mjs';
import {assignSavings,saveSavingsGoal,saveShares} from './engine/month-budget.mjs';

export const demoMode = new URLSearchParams(location.search).get('demo') === '1';

export function populateDemo(document) {
  const today = localDate();
  const month = today.slice(0,7);
  const end = Number(today.slice(8));
  const day = value => month+'-'+String(Math.min(value,end)).padStart(2,'0');
  const categories = Object.fromEntries(document.categories.map(category=>[category.name,category.id]));
  const accountId = addAccount(document,{id:'demo-card',name:'Основная карта',opening:3800000});
  addAccount(document,{id:'demo-cash',name:'Наличные',kind:'cash',opening:720000});
  const save = (id,name,amount,date,kind='expense') => saveOperation(document,{
    id,kind,amount,date,accountId,allocations:[{categoryId:categories[name],amount}]
  });

  saveIncome(document,{id:'demo-salary',name:'Зарплата',amount:9600000,start:month+'-'+String(Math.min(end+5,28)).padStart(2,'0'),
    repeat:'monthly',accountId,categoryId:categories['Зарплата']});
  confirmPlannedIncome(document,'demo-salary:'+month,{
    id:'demo-receipt',amount:7200000,date:day(1),today,accountId,
    allocations:[{categoryId:categories['Зарплата'],amount:7200000}]
  },{final:false});
  save('demo-side','Дополнительный доход',660000,day(12),'income');

  const expenses = [
    ['Жильё',2880000,2],['Продукты',960000,5],['Транспорт',430000,7],
    ['Кафе и рестораны',590000,13],['Продукты',490000,17],['Связь',79000,19]
  ];
  expenses.forEach(([name,amount,date],index)=>save('demo-expense-'+index,name,amount,day(date)));
  for (let offset=1; offset<=5; offset++) {
    const reference = new Date(today+'T12:00:00Z');
    reference.setUTCDate(1);
    reference.setUTCMonth(reference.getUTCMonth()-offset);
    const previous = reference.toISOString().slice(0,7);
    save('demo-past-income-'+offset,'Зарплата',7600000+(offset%3)*510000,previous+'-05','income');
    save('demo-past-rent-'+offset,'Жильё',2800000,previous+'-07');
    save('demo-past-food-'+offset,'Продукты',1350000+offset*92000,previous+'-16');
    save('demo-past-other-'+offset,'Покупки',650000+(offset%2)*360000,previous+'-22');
  }

  saveSavingsGoal(document,{id:'demo-goal',name:'На поездку',target:6000000,due:'',today:month+'-01'});
  assignSavings(document,{id:'demo-goal-funding',categoryId:'demo-goal',date:today,amount:1800000});
  saveShares(document,month,{
    [categories['Жильё']]:3500,[categories['Продукты']]:1400,[categories['Транспорт']]:650,
    [categories['Кафе и рестораны']]:500,[categories['Связь']]:200,'demo-goal':750
  });
  const upcoming = new Date(today+'T12:00:00Z');
  upcoming.setUTCDate(upcoming.getUTCDate()+3);
  const start = upcoming.toISOString().slice(0,10);
  savePaymentPlan(document,{id:'demo-internet',name:'Домашний интернет',amount:85000,start,
    repeat:'monthly',amountMode:'fixed',method:'manual',accountId,categoryId:categories['Связь']},today);
  for(const [id,name,amount,days,category] of [
    ['demo-music','Подписка на музыку',29900,7,'Связь'],
    ['demo-language','Занятие по английскому',170000,12,'Образование']
  ]){
    const due=new Date(today+'T12:00:00Z');
    due.setUTCDate(due.getUTCDate()+days);
    savePaymentPlan(document,{id,name,amount,start:due.toISOString().slice(0,10),
      repeat:'once',amountMode:'fixed',method:'manual',accountId,categoryId:categories[category]||categories['Связь']},today);
  }
}
export const reviewMode=false;
