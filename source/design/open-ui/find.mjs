// node source/design/open-ui/find.mjs Slider
const tag = process.argv.slice(2).join(' ').trim().toLowerCase();
const root = 'https://raw.githubusercontent.com/21ar/open-ui/main/';
async function read(path) {
 const response = await fetch(root+path,{signal:AbortSignal.timeout(15000)});
 if(!response.ok) throw Error(String(response.status));
 return response.text();
}
export function find(tags, list, index, key) {
 if (!list) return [...tags.matchAll(/\[([^\]]+)\]\((tag-[\w-]+\.md)\)/g)].find(m=>m[1].toLowerCase()===key)?.[2];
 return [...list.matchAll(/\[([^\]]+)\]\([^)]*#entry-(\d{10})\)/g)].filter(m=>index.entries[m[2]]).map(m=>m[1]+' · https://github.com/21ar/open-ui/blob/main/'+index.entries[m[2]]);
}
if (tag) {
 const file=find(await read('browse/tags.md'),null,null,tag);
 if (!file) throw Error('Проверьте название в browse/tags.md');
 console.log(find(null,await read('browse/'+file),JSON.parse(await read('guides/index.json'))).join('\n'));
}