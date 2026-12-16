export const receiptMaxLength = 560_000;
export const receiptTotalLimit = 4_000_000;
export const validReceipt = value => typeof value==='string' && value.length<=receiptMaxLength &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
