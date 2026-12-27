import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('the violin invitation opens the shared track and preserves its attribution', async () => {
  const html = await readFile(new URL('../sandbox/violin/index.html', import.meta.url), 'utf8');
  const [link] = html.match(/<a id="sing"[^>]*>[\s\S]*?<\/a>/g) ?? [];
  assert.ok(link);
  const href = link.match(/href="([^"]+)"/)[1];
  assert.equal(href, 'https://t.me/anyminusbot?startapp=sh1_UP2xzk0B_t_34568042');
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noopener noreferrer"/);
  assert.match(link, /Спеть «Фраера» в караоке/);
});

test('credit and large social preview are present before scripts run', async () => {
  const folder = new URL('../sandbox/violin/', import.meta.url);
  const html = await readFile(new URL('index.html',folder),'utf8');
  const head = html.split('</head>')[0];
  const tags = Object.fromEntries([...head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)].map(m=>m.slice(1)));
  assert.ok(html.split('</header>')[0].includes('href="https://www.tsingular.ru/portfolio/violin/"'));
  assert.match(html.split('</header>')[0], /Михаил Малышев/);
  assert.doesNotMatch(html.split('</header>')[0], /Песочница AnyMinus|href="\.\.\/"/);
  assert.equal(tags['og:url'],'https://anyminus.github.io/sandbox/violin/');
  assert.equal(tags['twitter:card'],'summary_large_image');
  for(const tag of ['title','description','image','image:alt']){
    assert.ok(tags['og:'+tag]);
    assert.equal(tags['twitter:'+tag],tags['og:'+tag]);
  }
  assert.match(tags['og:description'], /Михаила Круга.*караоке/);
  assert.match(tags['og:description'], /^Оригинал — Михаил Малышев \(Tsingular\)/);
  assert.equal(tags.description, tags['og:description']);
  const file = 'fraer-violin-v1.jpg';
  assert.equal(tags['og:image'],tags['og:url']+file);
  assert.equal(tags['og:image:type'],'image/jpeg');
  const bytes = await readFile(new URL(file,folder));
  assert.equal(bytes.readUInt16BE(0),0xffd8);
  const start = bytes.indexOf(Buffer.from([0xff,0xc0]));
  assert.ok(start>0);
  assert.equal(bytes.readUInt16BE(start+5),Number(tags['og:image:height']));
  assert.equal(bytes.readUInt16BE(start+7),Number(tags['og:image:width']));
  assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
});
