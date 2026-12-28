// Run against a local static server. Never send test baskets to production.
const puppeteer = require(process.env.SS_PUPPETEER || 'puppeteer');
const assert = require('node:assert/strict');
const base = process.env.SS_PREVIEW || 'http://127.0.0.1:8731';
(async () => {
  const browser = await puppeteer.launch({headless:true});
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror',e => errors.push(e.message));
    let saved, failed = true;
    const url = 'https://www.seraphicstyler.com/estimate?e=abc2345';
    await page.setRequestInterception(true);
    page.on('request',r => {
      if (r.url().startsWith(base) || r.url().startsWith('data:')) return r.continue();
      if (!r.url().includes('/v1/estimate-link')) return r.abort();
      const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
      if (r.method() === 'OPTIONS') return r.respond({status:204,headers});
      if (failed) { failed = false; return r.abort(); }
      const expiresAt = new Date(Date.now()+86400000).toISOString();
      if (r.method() === 'POST') saved = {...JSON.parse(r.postData()),expiresAt};
      return r.respond({headers,contentType:'application/json',body:JSON.stringify({ok:true,url,expiresAt,estimate:saved})});
    });
    page.setDefaultTimeout(6000);
    await page.setViewport({width:320,height:850});
    await page.goto(base+'/estimate.html');
    await page.type('.item-price','850000');
    await page.select('#region','us');
    const total = await page.$eval('#rUsd',v=>v.textContent);
    await page.click('#previewLink');
    await page.waitForFunction(()=>!previewLink.disabled && /try again/i.test(previewMsg.textContent));
    await page.click('#previewLink');
    await page.waitForSelector('#shareUrl[href]',{visible:true});
    assert.equal(await page.$eval('#shareUrl',a=>a.href),url);
    assert.equal(await page.$eval('#shareCopy',b=>b.textContent),'Copy');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));
    await page.click('#shareCopy');
    assert.equal(await page.evaluate(()=>getSelection().toString()),url);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}}));
    await page.click('#shareCopy');
    assert.equal(await page.evaluate(()=>window.copied),url);
    await page.type('.item-link','https://example.com/dress');
    await page.click('#previewLink');
    await page.waitForSelector('#shareUrl[href]',{visible:true});
    await page.evaluate(()=>{window.__sent=null;window.Tally={openPopup:(_id,opts)=>window.__sent=opts.hiddenFields.estimate};});
    await page.click('#sendBasket');
    assert((await page.evaluate(()=>window.__sent||'')).includes('Preview link: '+url),'send includes active preview link');
    for (const width of [320,390,768,1440]) {
      await page.setViewport({width,height:900});
      assert(await page.evaluate(()=>shareCard.getBoundingClientRect().bottom<=sendBasket.getBoundingClientRect().top),'share above send '+width);
      assert(await page.evaluate(()=>shareUrl.scrollWidth<=shareUrl.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth),'URL overflow '+width);
    }
    await page.select('#region','eu');
    assert(await page.evaluate(()=>shareRow.hidden && !shareUrl.hasAttribute('href')));
    await page.goto(base+'/estimate.html?e=abc2345');
    await page.waitForFunction(()=>region.value==='us' && document.querySelector('.item-price').value==='850,000');
    assert.equal(await page.$eval('#rUsd',v=>v.textContent),total);
    await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.et-tour',{visible:true});
    await page.evaluate(()=>document.querySelector('.et-scene').scrollIntoView({behavior:'instant',block:'center'}));
    await page.waitForSelector('.et-focus');
    await page.evaluate(()=>document.querySelector('.et-top button').click());
    await page.evaluate(()=>document.querySelector('.et-steps li:last-child button').click());
    assert(await page.$('.et-bill.et-focus'));
    assert.equal(await page.$eval('.et-action a',a=>a.getAttribute('href')),'estimate');
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await page.waitForFunction(()=>document.querySelector('.et-top button').hidden);
    for (const width of [1440,920,768,390,320]) {
      await page.setViewport({width,height:900});
      assert(await page.$eval('.et-tour',n=>n.scrollWidth<=n.clientWidth+1 && n.getBoundingClientRect().right<=innerWidth),'tour overflow '+width);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: retry, copy, fallback, stale URL reset, preview restore, tour, reduced motion, widths');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
