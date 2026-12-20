import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');
const html=read('dist/index.html'),manifest=JSON.parse(read('dist/manifest.webmanifest')),app=read('dist/app.mjs');
assert.ok(!/\b(?:href|src)="\//.test(html),'Assets must work below the repository path');
assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.id,'./');
for(const icon of manifest.icons)assert.ok(!icon.src.startsWith('/'));
assert.ok(app.includes('r.scope===APP_BASE'),'Do not unregister other PWAs');
assert.ok(app.includes('name.startsWith(CACHE_PREFIX)'),'Do not clear other app caches');
assert.ok(html.includes('Content-Security-Policy'));
const sw=read('dist/sw.js');for(const scope of ['https://reezal87.github.io/lensa-live/','https://example.test/']){
 const context={URL,self:{registration:{scope},location:{origin:new URL(scope).origin},addEventListener(){}}};vm.createContext(context);vm.runInContext(sw+'\nthis.testCore=core;this.testAllowed=[...allowed];this.testPrefix=PREFIX;',context);
 for(const url of context.testCore)assert.ok(url.startsWith(scope));assert.ok(context.testAllowed.includes(new URL(scope).pathname));assert.ok(context.testPrefix.includes(scope));
}
console.log('Passed: project subpaths, manifest scope, service-worker scope, isolated caches, CSP.');
