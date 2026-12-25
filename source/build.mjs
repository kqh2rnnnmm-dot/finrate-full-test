import {build} from 'esbuild';
import {readFile, writeFile, mkdir, readdir, unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {environmentName} from './src/environment.mjs';

const outdir = process.env.FINRATE_BUILD_DIR || 'site';
const env=environmentName(process.env.FINRATE_ENV);
const preview=env!=='main';
const label=env==='review'?'Тест':'Эксперимент';
const isolation=preview?{define:{__FINRATE_ENV__:JSON.stringify(env)},inject:['./src/environment-storage.mjs']}:{};
// Refuse accidental direct storage bypasses. New storage APIs must be reviewed explicitly.
if(preview){
 for(const name of await readdir('src',{recursive:true})){
  if(!/\.(mjs|js)$/.test(name)||name==='environment-storage.mjs'||name==='sw.js')continue;
  const src=await readFile(join('src',name),'utf8');
  const rest=src.replace(/\b(?:localStorage|sessionStorage)\s*\.\s*(?:getItem|setItem|removeItem)\b/g,'');
  if(/\b(?:localStorage|sessionStorage|indexedDB|BroadcastChannel|caches)\b/.test(rest)||
     /(?:\.|\[\s*['"])(?:localStorage|sessionStorage)\b/.test(src)){
   throw Error('Unreviewed storage access: '+name);
  }
  if(name!=='engine/store.mjs'&&/\bnew\s+Dexie\b/.test(src))throw Error('Unreviewed database access: '+name);
 }
}
const {version: release} = JSON.parse(await readFile('package.json','utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const {outputFiles:[bundle]} = await build({
  entryPoints:['src/app.mjs'],bundle:true,minify:true,legalComments:'eof',
  charset:'utf8',target:'safari16',write:false,...isolation
});
const {outputFiles:[lite]}=await build({entryPoints:['src/lite/app.mjs'],bundle:true,minify:true,charset:'utf8',target:'safari16',write:false,...isolation});
const liteStyles=await readFile('src/lite/styles.css');
const boot=preview?(await build({entryPoints:['src/boot.js'],bundle:true,minify:true,charset:'utf8',target:'safari16',write:false,...isolation})).outputFiles[0].contents:await readFile('src/boot.js');
const worker = await readFile('src/sw.js','utf8');
const template=await readFile('src/index.html','utf8');
let shell=process.env.FINRATE_FULL_ONLY==='1'?template.replace('<html ','<html data-full-only '):template;
if(preview)shell=shell.replace('<html ','<html data-finrate-environment="'+env+'" ').replace('<head>','<head>\n<meta name="robots" content="noindex,nofollow">').replace('<title>FinRate Full</title>','<title>FinRate · '+label+'</title>');
const styles = await readFile('src/styles.css');
const fixed = ['manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png',
  'entry-grain.png','entry-grip-light.webp','entry-grip-dark.webp'];
const files = new Map(await Promise.all(fixed.map(async name=>[name,await readFile('src/'+name)])));
if(preview){
 const manifest=JSON.parse(files.get('manifest.webmanifest').toString());
 manifest.id='/finrate-full-test/'+env+'/';manifest.name='FinRate · '+label;manifest.short_name='FR '+label;
 files.set('manifest.webmanifest',Buffer.from(JSON.stringify(manifest,null,2)));
}
const inputs = [release,lite.contents,liteStyles,boot,worker,shell,styles,bundle.contents,...files.values()];
const id = digest(inputs.map(digest).join('')).slice(0,16);
files.set(`lite-app-${id}.js`,lite.contents);
files.set(`lite-styles-${id}.css`,liteStyles);
files.set(`boot-${id}.js`,boot);
const metadata = {release,id};
files.set(`app-${id}.js`,bundle.contents);
files.set(`styles-${id}.css`,styles);
files.set('index.html',shell.replaceAll('__BUILD_ID__',id).replaceAll('__RELEASE__',release));
const assets = Object.fromEntries([...files].map(([name,bytes])=>[name,digest(bytes)]));

await mkdir(outdir,{recursive:true});
for(const name of await readdir(outdir)){
  if(/^(?:lite-)?(boot-[a-f0-9]{16}\.js|app(?:-[a-f0-9]{16})?\.js|styles(?:-[a-f0-9]{16})?\.css)$/.test(name) && !files.has(name)){
    await unlink(join(outdir,name));
  }
}
for(const [name,bytes] of files)await writeFile(join(outdir,name),bytes);
await writeFile(join(outdir,'sw.js'),worker
  .replace('__BUILD_METADATA__',JSON.stringify(metadata))
  .replace('__ASSET_DIGESTS__',JSON.stringify(assets)));
await writeFile(join(outdir,'.nojekyll'),'');
console.log('FinRate Full',release,id);

// Experiment-only full Open UI Lab (the production and review build paths do not use this).
if(env==='experiment'){
 const {buildOpenUi195}=await import('./design/open-ui/build-v195.mjs');
 await buildOpenUi195(join(outdir,'design/open-ui'));
}
