export const validAmount = value => /^\d{1,9}(,\d{0,2})?$/.test(value)&&Number(value.replace(',','.'))>0;
export const normalizedAmount = value => value.endsWith(',') ? value.slice(0,-1) : value;

export function editAmount(value,key) {
  if(key==='backspace')return value.slice(0,-1);
  if(key===',')return value.includes(',') ? value : (value||'0')+',';
  if(!/^\d$/.test(key))return value;
  const next=value==='0'?key:value+key;
  return /^\d{1,9}(,\d{0,2})?$/.test(next) ? next : value;
}

export function readEntryMoney(value,signed=false) {
  const clean=String(value??'').replace(/[^0-9.,-]/g,'');
  const sign=signed&&clean.startsWith('-')?'-':'';
  const unsigned=clean.replace(/-/g,'').replaceAll('.',',');
  const comma=unsigned.indexOf(',');
  const whole=(comma<0?unsigned:unsigned.slice(0,comma)).replace(/^0+(?=[0-9])/,'');
  return sign+(comma<0?whole:(whole||'0')+unsigned.slice(comma));
}

export function formatEntryMoney(value) {
  const clean=String(value??'').replaceAll('.',',');
  const comma=clean.indexOf(',');
  const whole=comma<0?clean:clean.slice(0,comma);
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+(comma<0?'':clean.slice(comma));
}

let measuringContext;
function measure(control,text,style=getComputedStyle(control)) {
  measuringContext||=document.createElement('canvas').getContext('2d');
  measuringContext.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return measuringContext.measureText(text).width+
    text.length*(parseFloat(style.letterSpacing)||0);
}

export function fitFieldPlaceholder(input) {
  input.style.removeProperty('--fr-placeholder-size');
  if(input.value||!input.placeholder||!input.clientWidth)return;
  const control=getComputedStyle(input);
  const space=input.clientWidth-parseFloat(control.paddingLeft)-parseFloat(control.paddingRight)-2;
  const hint=getComputedStyle(input,'::placeholder');
  const width=measure(input,input.placeholder,hint);
  if(space>0&&width>space)input.style.setProperty('--fr-placeholder-size',
    Math.floor(parseFloat(hint.fontSize)*space/width*10)/10+'px');
}

export function fitEntryMoney(element) {
  if(!element)return;
  element.style.removeProperty('--entry-font-size');
  if(element.matches('.fu-money-field')){
    const input=element.querySelector('[data-decimal]');
    const unit=input.nextElementSibling;
    unit.hidden=!/\d/.test(input.value);
    if(!input.value){
      input.style.removeProperty('width');
      fitFieldPlaceholder(input);
      return;
    }
    const style=getComputedStyle(element);
    const space=element.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-parseFloat(style.columnGap);
    if(space<=0)return;
    // Use the rendered tabular digits and narrow spaces, just like the input.
    const sample=document.createElement('span');
    sample.className='fr-money-measure';
    sample.textContent=input.value;
    element.append(sample);
    const allowance=6;
    const width=sample.getBoundingClientRect().width+allowance;
    const symbol=unit.getBoundingClientRect().width;
    const scale=Math.min(1,(space-allowance)/(width+symbol-allowance));
    if(scale>0&&scale<1)element.style.setProperty('--entry-font-size',Math.floor(parseFloat(getComputedStyle(input).fontSize)*scale*10)/10+'px');
    const available=space-unit.getBoundingClientRect().width;
    input.style.width=Math.min(Math.floor(available),Math.ceil(sample.getBoundingClientRect().width+allowance))+'px';
    sample.remove();
    return;
  }
  const size=parseFloat(getComputedStyle(element).fontSize);
  if(element.clientWidth>0&&element.scrollWidth>element.clientWidth){
    element.style.setProperty('--entry-font-size',Math.floor(size*(element.clientWidth-1)/element.scrollWidth*10)/10+'px');
  }
}
