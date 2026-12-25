// Environment names are compiled into preview bundles. Node and normal builds keep the existing names.
export function environmentName(value){
 const env=value===undefined?'main':value;
 if(!['main','review','experiment'].includes(env))throw Error('Unknown FinRate environment: '+env);
 return env;
}
export const environment=environmentName(typeof __FINRATE_ENV__==='undefined'?undefined:__FINRATE_ENV__);
export function environmentKey(key,env=environment){
 env=environmentName(env);
 return env==='main'?String(key):'finrate-env:'+env+':'+String(key);
}
export function scopedStorage(getStorage,env=environment){
 env=environmentName(env);
 const key=name=>environmentKey(name,env);
 return Object.freeze({
  getItem(name){return getStorage().getItem(key(name));},
  setItem(name,value){getStorage().setItem(key(name),value);},
  removeItem(name){getStorage().removeItem(key(name));},
  clear(){throw Error('Unscoped storage clearing is prohibited');}
 });
}
