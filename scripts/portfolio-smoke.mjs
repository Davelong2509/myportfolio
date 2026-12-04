import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'

const base='http://127.0.0.1:4173'
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'})
const fixture={hero:{name:'Dave',title:'Frontend developer'},about:{description:['A developer portfolio.']},work:{projectsList:[]},skills:{skillsList:[{title:'React',icon:'react',level:80}]},contact:{},testimonials:{testimonialsList:[]},footer:{}}
let browser
try{
  let ready=false
  for(let i=0;i<50;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{/* server starting */}await new Promise(r=>setTimeout(r,200))}
  assert.ok(ready,'Preview server started')
  browser=await chromium.launch({headless:true})
  // Brand ident: real opening animation, bounded completion and skip.
  const introContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
  try{
    const page=await introContext.newPage()
    await page.goto(base,{waitUntil:'domcontentloaded'})
    const intro=page.getByRole('dialog',{name:'Dave.codes opening sequence'})
    await intro.waitFor({state:'visible'})
    assert.equal(await page.locator('.site-under-intro').getAttribute('inert'),'')
    assert.ok(await page.locator('.intro-glyph-frame').count()>0,'Real project imagery in wordmark')
    await intro.waitFor({state:'detached',timeout:6000})
    assert.equal(await page.locator('.site-revealed').getAttribute('inert'),null)
    await page.reload({waitUntil:'domcontentloaded'})
    await intro.waitFor({state:'visible'})
    await page.getByRole('button',{name:/skip intro/i}).click()
    await intro.waitFor({state:'detached'})
    assert.equal(await page.locator('.site-revealed').getAttribute('inert'),null)
    console.log('PASS cinematic intro: automatic reveal and accessible skip')
  }finally{await introContext.close()}
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const context=await browser.newContext({viewport,reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']})
    try{
      const page=await context.newPage(),errors=[]
      page.on('pageerror',err=>errors.push(err.message))
      await page.route(/https:\/\/[^/]+\.sanity\.io\//,route=>route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({result:fixture})}))
      let submissions=0
      await page.route('https://formspree.io/**',async route=>{
        if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'}});return}
        const data=route.request().postDataJSON()
        assert.equal(data.name,'Portfolio QA')
        assert.equal(data.email,'qa@example.com')
        submissions++
        await route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"ok":true}'})
      })
      await page.goto(base,{waitUntil:'domcontentloaded'})
      await page.locator('.skill-tile').first().waitFor()
      assert.equal(await page.locator('.brand-intro').count(),0,'Reduced motion skips cinematic intro')
      assert.match(await page.locator('#dashboard h1').innerText(),/Made for\s+the experience\./)
      assert.equal(await page.locator('.opening-card.active img').count(),1)
      await page.locator('.opening-card.active img').evaluate(img=>img.decode())
      const firstTitle=await page.locator('.opening-project-meta h2').innerText()
      await page.getByRole('button',{name:'Next featured project'}).click()
      assert.notEqual(await page.locator('.opening-project-meta h2').innerText(),firstTitle)
      await page.getByRole('button',{name:'Previous featured project'}).click()
      assert.equal(await page.locator('.opening-project-meta h2').innerText(),firstTitle)
      await page.locator('.opening-case').click()
      await page.getByRole('dialog',{name:/Mojito Bar project details/i}).waitFor()
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({state:'detached'})
      await page.screenshot({path:'opening-'+viewport.width+'.png',fullPage:false,animations:'disabled'})
      await page.locator('.opening-gallery').scrollIntoViewIfNeeded()
      await page.locator('.story-actions button').first().click()
      await page.getByRole('dialog',{name:/Mojito Bar project details/i}).waitFor()
      await page.keyboard.press('Escape')
      await page.locator('dialog').waitFor({state:'detached'})
      await page.keyboard.press('Control+k')
      await page.getByRole('dialog',{name:'Quick navigation'}).waitFor()
      await page.locator('#command-search').fill('services')
      await page.locator('#command-search').press('Enter')
      await page.waitForURL('**/#services')
      await page.locator('.service-action').first().click()
      await page.waitForURL('**/#contact-form-start')
      assert.match(await page.locator('#message').inputValue(),/website development/i)
      await page.locator('#lab').scrollIntoViewIfNeeded()
      await page.getByRole('button',{name:'lens',exact:true}).click()
      assert.equal(await page.getByRole('button',{name:'lens',exact:true}).getAttribute('aria-pressed'),'true')
      await page.locator('#name').fill('Portfolio QA')
      await page.locator('#email').fill('qa@example.com')
      await page.locator('#message').fill('Mock submission; not sent to a real inbox.')
      await page.getByRole('button',{name:/send message/i}).click()
      await page.getByText('Thanks for reaching out. Your message has been sent!').waitFor()
      assert.equal(submissions,1)
      const widths=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}))
      assert.ok(widths.content<=widths.viewport+2,'No page-wide horizontal overflow: '+JSON.stringify(widths))
      assert.deepEqual(errors,[],'No uncaught page errors')
      console.log('PASS '+viewport.width+'px: project details, keyboard palette, service inquiry, lab and mocked contact')
    }finally{await context.close()}
  }
}finally{await browser?.close();server.kill()}
