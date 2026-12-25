import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const dir=dirname(fileURLToPath(import.meta.url));
const raw=join(dir,'v194');
const prefix='finrate-env:experiment-open-ui:';
const activeId='70f10d57432fbb3a';
const scopePath='/finrate-full-test/experiment/design/open-ui/';
const namespacePrelude=`(()=>{\nconst __frLabKey=(key)=>${JSON.stringify(prefix)}+String(key);\nconst __frLabStorage=(get)=>Object.freeze({getItem:(key)=>get().getItem(__frLabKey(key)),setItem:(key,value)=>get().setItem(__frLabKey(key),value),removeItem:(key)=>get().removeItem(__frLabKey(key))});\nconst __frLabLocal=__frLabStorage(()=>globalThis.localStorage);\nconst __frLabSession=__frLabStorage(()=>globalThis.sessionStorage);\n`;
const stateNames=['finrate-motion-demo-v1','finrate-motion-review-v1','finrate-local-v1','__dbnames','x-storagemutated-1'];
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
function isolateScript(name,original){
 // Keep the archived Site bytes unchanged; adapt only deployed copies.
 let text=original;
 for(const key of stateNames)text=text.replaceAll('"'+key+'"','"'+prefix+key+'"').replaceAll("'"+key+"'","'"+prefix+key+"'");
 const pattern=/\b(localStorage|sessionStorage)\.(getItem|setItem|removeItem)\b/g;
 const remaining=text.replace(pattern,'');
 assert.ok(!/\b(?:localStorage|sessionStorage)\b/.test(remaining),'Unreviewed storage access: '+name);
 const scoped=text.replace(pattern,(_,storage,method)=>(storage==='localStorage'?'__frLabLocal':'__frLabSession')+'.'+method);
 return scoped===text?text:namespacePrelude+scoped+'\n})();\n';
}

export async function buildOpenUi194(outdir,{writeIndex=false,verifyIndex=true}={}){
 const files=new Map();
 for(const entry of await readdir(raw,{withFileTypes:true})){
  assert.ok(entry.isFile(),'Unexpected directory in published source');
  files.set(entry.name,await readFile(join(raw,entry.name)));
 }
 const release=JSON.parse(files.get('version.json'));
 assert.equal(release.release,'0.2.0-review.194');assert.equal(release.id,activeId);
 assert.equal(files.size,48,'Expected the complete 48-file static source');
 for(const [name,bytes] of files){
  if(name.endsWith('.js')&&name!=='sw.js')files.set(name,Buffer.from(isolateScript(name,bytes.toString('utf8'))));
 }
 const manifest=JSON.parse(files.get('manifest.webmanifest'));
 manifest.id=scopePath;manifest.name='FinRate · Open UI Experiment';manifest.short_name='FinRate Open UI';
 files.set('manifest.webmanifest',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
 const html=files.get('index.html').toString().replace('<html ','<html data-finrate-environment="experiment-open-ui" ').replace('<head>','<head>\n<meta name="robots" content="noindex,nofollow">').replace('<title>FinRate Full</title>','<title>FinRate · Open UI Experiment</title>');
 assert.ok(html.includes('data-build="'+activeId+'"'));
 files.set('index.html',Buffer.from(html));
 // Existing Pages workflows copy this checked-in index after running the build.
 const indexPath=join(dir,'index.html');
 if(writeIndex)await writeFile(indexPath,html);
 else if(verifyIndex)assert.equal(await readFile(indexPath,'utf8'),html,'The checked-in Pages index must match generated v194');
 let worker=files.get('sw.js').toString();
 // The legacy boot-170 bridge is JS source embedded in the worker; it also uses the scoped key.
 worker=worker.replace("sessionStorage.getItem('finrate-confirmed-update')",`sessionStorage.getItem('${prefix}finrate-confirmed-update')`);
 assert.ok(worker.includes("const prefix = 'finrate-full-restart:'+scope+':'"),'Worker must retain scoped cache prefix');
 worker=worker.replace(/const assets = new Map\(Object\.entries\((\{[^\n]+\})\)\.map/,(_,rawDigest)=>{
  const digests=JSON.parse(rawDigest);
  for(const name of Object.keys(digests)){assert.ok(files.has(name),'Missing cached asset '+name);digests[name]=sha256(files.get(name));}
  return 'const assets = new Map(Object.entries('+JSON.stringify(digests)+').map';
 });
 assert.ok(worker.includes(sha256(files.get('index.html'))),'Recomputed worker digests');
 files.set('sw.js',Buffer.from(worker));
 await mkdir(outdir,{recursive:true});
 for(const [name,bytes] of files)await writeFile(join(outdir,name),bytes);
 console.log('FinRate Open UI',release.release,release.id,'isolated source files:',files.size);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const out=process.argv[2];if(!out)throw Error('Output directory required');
 await buildOpenUi194(out,{writeIndex:process.argv.includes('--write-index')});
}
