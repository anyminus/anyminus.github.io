import {chromium} from 'playwright';
const browser=await chromium.launch();
try{
const p=await browser.newPage({viewport:{width:390,height:844}});
await p.addInitScript(()=>localStorage.setItem('anyminus:language','en'));
await p.goto('https://anyminus.github.io/app/',{waitUntil:'domcontentloaded'});
await p.getByRole('button',{name:'Search',exact:true}).click();
await p.locator('input').filter({visible:true}).first().fill('Jingle Bell Rock');
await p.waitForTimeout(10000);
console.log('TRACK CANDIDATES',JSON.stringify(await p.locator('button.track-title').evaluateAll(es=>es.map(e=>{let row=e.closest('li')||e.parentElement.parentElement;return {title:e.innerText,text:row.innerText.slice(0,200),art:row.querySelector('img')?.getAttribute('src'),html:row.outerHTML.slice(0,2400)}}))));
}finally{await browser.close()}
