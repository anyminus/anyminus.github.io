import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolveInterfaceTemplate} from '../../src/interface-templates/index';

test('Tablet by default, explicit admin selection retained',()=>{
 expect(resolveInterfaceTemplate(null).id).toBe('tablet');
 expect(resolveInterfaceTemplate('default').id).toBe('default');
});
for(const [width,height] of [[1919,917],[1024,768],[800,500]]){
 test('Tablet dock fits '+width+'x'+height,async({page})=>{
  await page.setViewportSize({width,height});
  await page.setContent(`<meta name="viewport" content="width=device-width"><style>
  *{box-sizing:border-box}body{margin:0;--am-content-top:0px;--am-safe-bottom:0px}
  .karaoke-screen{position:fixed;inset:0;height:100dvh}.karaoke-dock{display:grid}
  ${readFileSync('src/interface-templates/tablet/styles/index.css','utf8')}
  </style><div class="app" data-interface-template="tablet"><div class="karaoke-screen">
  <div class="karaoke-top"><div class="karaoke-header"><div class="karaoke-cover"></div>
  <div class="karaoke-heading" style="height:80px"></div></div></div>
  <div class="karaoke-lyrics"></div>
  <div class="karaoke-dock"><div style="height:36px"></div><div style="height:56px"></div><div style="height:42px"></div></div>
  </div></div>`);
  const dock=page.locator('.karaoke-dock');
  expect(await dock.evaluate(el=>el.scrollHeight-el.clientHeight)).toBe(0);
  expect(await dock.evaluate(el=>el.getBoundingClientRect().bottom)).toBe(height-16);
  expect(await page.locator('.karaoke-top').evaluate(el=>el.scrollHeight-el.clientHeight)).toBe(0);
 });
}
