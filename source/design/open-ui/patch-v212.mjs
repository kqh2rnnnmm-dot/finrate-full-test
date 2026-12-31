import assert from 'node:assert/strict';

function dates212(root, form, today, incomeDates, paymentDates, tomorrow) {
  const income = form.dynamic === 'income';
  const payment = form.dynamic === 'payment-plan';
  if (!payment && !income) return;
  const values = form.values;
  const editingIncome = income && !('start' in values);
  if (income && !editingIncome) return;
  const target = root.querySelector(payment ? '[data-form-field=start]' :
    '[data-form-field=schedule], [data-form-field=repeat]:not(:has(~ [data-form-field=schedule]))');
  if (!target) return;
  let hint = target.querySelector('.dates212');
  if (!hint) {
    hint = document.createElement('small');
    hint.className = 'dates212';
    hint.setAttribute('aria-live','polite');
    target.append(hint);
  }
  const format = day => new Date(day+'T12:00:00Z').toLocaleDateString('ru-RU',{
    day:'numeric', month:'long', year:'numeric', timeZone:'UTC'
  });
  const limit = day => {
    const end = new Date(day+'T12:00:00Z');
    end.setUTCDate(end.getUTCDate()+367);
    return end.toISOString().slice(0,10);
  };
  const {repeat,start,schedule} = values;
  hint.textContent = '';
  if (editingIncome) {
    const from = form.validFrom;
    if (today < from) {
      hint.textContent = 'План начнётся '+format(from)+'. Изменить его можно с этой даты.';
      return;
    }
    const rule = {from:today,repeat,month:schedule.month,days:schedule[repeat]};
    const [next] = incomeDates({schedules:[rule],pauses:form.pauses},today,limit(today));
    hint.textContent = 'Изменения с '+format(today)+(next?' · Ближайшее поступление по графику — '+format(next.date):'');
    return;
  }
  const label = target.querySelector('.label211');
  if (form.instance) {
    if(label) label.textContent='Дата этого платежа';
    if(values.scope==='future') hint.textContent='Новая дата относится только к этому платежу. Остальные изменения действуют и для последующих платежей.';
    return;
  }
  if(label) label.textContent=repeat==='once'?'Дата платежа':form.editPlan?'Начало графика':'Первый платёж';
  if(!start || repeat==='once') return;
  const from = form.editPlan ? tomorrow(today) : start;
  const anchor = from > start ? from : start;
  const [first,second] = paymentDates({from,start,repeat},from,limit(anchor));
  const next = form.editPlan || start < today
    ? paymentDates({from,start,repeat},anchor>today?anchor:today,limit(anchor>today?anchor:today))[0]
    : second;
  const lines = [];
  if(form.editPlan) lines.push('Изменения с '+format(from));
  if(next && first) lines.push((form.editPlan||start<today?'Ближайший платёж по графику — ':'Затем — ')+format(next));
  hint.textContent=lines.join(' · ');
}

export function refine212({js,css}){
  function replaceLast(before,after){
    const index=js.lastIndexOf(before);
    assert.ok(index>=0,before);
    js=js.slice(0,index)+after+js.slice(index+before.length);
  }
  replaceLast('function first211(',dates212.toString()+'\nfunction first211(');
  replaceLast('dynamic:"income"})','dynamic:"income",validFrom:a?.from||n?.start,pauses:n?.pauses})');
  replaceLast('dynamic:"payment-plan",paymentPreview:D','dynamic:"payment-plan",instance:!!s,editPlan:!!n,paymentPreview:D');
  replaceLast('n.paymentPreview&&Jr(n)),n.page==="trend"','n.paymentPreview&&Jr(n),dates212(e,n,je(),om,Fy,Up)),n.page==="trend"');
  replaceLast('a.paymentPreview&&["amount","start","repeat"].includes(s.name)&&Jr(a)','a.paymentPreview&&["start","repeat","scope"].includes(s.name)&&dates212(e,a,je(),om,Fy,Up),a.paymentPreview&&["amount","start","repeat"].includes(s.name)&&Jr(a)');
  for(const [before,after] of [
    ['wa("due","Срок",!1)','wa("due","Срок достижения цели",!1)'],
    ['wa("dueDate","Срок")','wa("dueDate","Погасить до")'],
    ['wa("creditDueDate","Срок по выписке")','wa("creditDueDate","Погасить по выписке до")'],
    ['va("accountId","Откуда",[]),{...wa("date","Дата")','va("accountId","Откуда",[]),{...wa("date","Дата погашения")'],
    ['wa("date","Дата")];W("Записать поступление"','wa("date","Дата поступления")];W("Записать поступление"'],
    ['"Фактический остаток"),wa("date","Дата")','"Фактический остаток"),wa("date","Дата сверки")'],
    ['W("Дата перевода",[wa("date","Дата")]','W("Дата перевода",[wa("date","Дата перевода")]']
  ]) replaceLast(before,after);
  // Legacy monthly plans store the due day in the start date.
  replaceLast('monthly:A("monthly")||[a?.day||y.getUTCDate()]',
    'monthly:A("monthly")||[a?.day||(a?.repeat==="monthly"&&Number(a.start?.slice(8)))||y.getUTCDate()]');
  css=css.replaceAll(':is(.fu-field,.fu-money-field):has(input:not(:placeholder-shown):not([type=file]))',
    ':is(.fu-field>input:not(:placeholder-shown):not([type=file]),.fu-money-field:has(input:not(:placeholder-shown)))')
    .replace(':is(.fu-field,.fu-money-field)>input:not([type=file])','.fu-money-field>input:not([type=file])')
    .replace(':is(.fu-field,.fu-money-field):focus-within',':is(.fu-field>input:focus,.fu-money-field:focus-within)');
  css+=`
#finrate .fr-menu-list .mode-items>.fr-direct+.fr-menu-accordion{margin-top:var(--fr-block-gap)}
#finrate .toast209{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
#finrate .fr-screen.fu-underlap > .fr-section-form.fu-underlap-body{padding-top:0;scroll-padding-top:0}
#finrate .dates212:not(:empty){display:block;margin:6px 12px 6px;color:var(--dim);font-size:13px;line-height:1.35}
`;
  return {js,css};
}
