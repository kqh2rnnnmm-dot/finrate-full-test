import {validReceipt} from '../engine/receipt-policy.mjs';

function drawPhoto(canvas,context,image,limit) {
  const scale=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  context.fillStyle='#fff';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
}

export async function prepareReceipt(file) {
  if(file.size>35*1024*1024)throw new Error('Выберите фото размером до 35 МБ.');
  const url=URL.createObjectURL(file);
  const image=new Image();
  const canvas=document.createElement('canvas');
  try {
    image.src=url;
    try {await image.decode();}
    catch {throw new Error('Фото не открылось. Попробуйте снимок в JPEG или PNG.');}
    const context=canvas.getContext('2d',{alpha:false});
    if(!context||!image.naturalWidth||!image.naturalHeight)throw new Error('Не удалось подготовить фото.');
    const longReceipt=Math.max(image.naturalWidth,image.naturalHeight)/Math.min(image.naturalWidth,image.naturalHeight)>2;
    const limits=longReceipt?[3600,3000,2600,2200,1800,1500,1250]:[2400,2000,1700,1450,1250,1050];
    let lastSize=0;
    for(const limit of limits){
      const size=Math.min(limit,Math.max(image.naturalWidth,image.naturalHeight));
      if(size===lastSize)continue;
      lastSize=size;
      drawPhoto(canvas,context,image,limit);
      for(const quality of [.94,.90,.86,.82,.78]){
        const photo=canvas.toDataURL('image/jpeg',quality);
        if(!photo.startsWith('data:image/jpeg;base64,')){
          throw new Error('Не удалось преобразовать фото в JPEG. Попробуйте выбрать другой снимок.');
        }
        if(validReceipt(photo))return {photo};
      }
    }
    throw new Error('Не удалось сохранить мелкий текст в пределах размера. Снимите чек ближе, чтобы в кадре было меньше фона.');
  }finally{
    canvas.width=canvas.height=1;
    URL.revokeObjectURL(url);
  }
}
