// esbuild injects these bindings for unqualified browser storage calls.
import {scopedStorage} from './environment.mjs';
export const localStorage=scopedStorage(()=>globalThis.localStorage);
export const sessionStorage=scopedStorage(()=>globalThis.sessionStorage);
