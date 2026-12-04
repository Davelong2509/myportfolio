// Capture actual public website homepages, without synthetic mockups.
// Run with Playwright installed: node scripts/capture-projects.mjs
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const targets = [
  ['mojito','https://mojito-bar.vercel.app/'],
  ['cityhamlets','https://cityhamlets.com/'],
  ['becksquare','https://becksquare.co.uk/'],
  ['savvysphere','https://savvyspheregroup.com/'],
  ['cityandbeyond','https://cityandbeyond.co.uk/']
]
const manifestPath = resolve('src/projectScreenshots.json')
const manifest = JSON.parse(await readFile(manifestPath,'utf8'))
await mkdir('public/project-shots',{recursive:true})
const browser = await chromium.launch({headless:true})
let count=0
try {
  for (const [slug,url] of targets) {
    const context = await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:false})
    try {
      const page=await context.newPage()
      const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000})
      if(!response||response.status()>=400)throw new Error('HTTP '+response?.status())
      const expected=new URL(url).hostname.replace(/^www\./,'')
      const actual=new URL(page.url()).hostname.replace(/^www\./,'')
      if(actual!==expected)throw new Error('Unexpected redirect: '+actual)
      await page.waitForLoadState('load',{timeout:15000}).catch(()=>{})
      await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3500))]))
      await page.waitForTimeout(2500)
      const text=await page.locator('body').innerText({timeout:10000}).catch(()=> '')
      if(text.trim().length<30||/^(access denied|just a moment|site not found|domain for sale|this site can.?t be reached|403 forbidden|404 not found)/i.test(text.trim()))throw new Error('Homepage appears blocked or empty')
      // Capture the actual rendered viewport, without altering page content.
      await page.screenshot({path:'public/project-shots/'+slug+'.jpg',type:'jpeg',quality:86,animations:'allow',timeout:15000})
      manifest[slug]='/project-shots/'+slug+'.jpg'
      count++
      console.log('Captured '+slug+' — '+page.url())
    } catch(error) { console.error('Skipped '+slug+': '+error.message) }
    finally { await context.close() }
  }
} finally { await browser.close() }
await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n')
console.log('Captured '+count+' of '+targets.length+' sites.')
if(!count)process.exitCode=1
