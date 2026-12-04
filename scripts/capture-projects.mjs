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
  const social=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1})
  try{await social.setContent('<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden}</style>'+await readFile('public/share-card.svg','utf8'));await social.screenshot({path:'public/share-card.png',type:'png'})}finally{await social.close()}
  for (const [slug,url] of targets) {
    const prior=manifest[slug]; const images=typeof prior==='string'?{desktop:prior}:{...prior}
    for(const [kind,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]) {
    const context = await browser.newContext({viewport,deviceScaleFactor:1,isMobile:kind==='mobile',hasTouch:kind==='mobile',reducedMotion:'reduce',acceptDownloads:false})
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
      const file=slug+'-'+kind+'.jpg'
      await page.screenshot({path:'public/project-shots/'+file,type:'jpeg',quality:86,animations:'allow',timeout:15000})
      images[kind]='/project-shots/'+file
      manifest[slug]=images
      count++
      console.log('Captured '+slug+' / '+kind+' — '+page.url())
    } catch(error) { console.error('Skipped '+slug+' / '+kind+': '+error.message) }
    finally { await context.close() }
    }
  }
} finally { await browser.close() }
await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n')
console.log('Captured '+count+' of '+(targets.length*2)+' views.')
if(!count)console.warn('No project screenshots captured; existing images remain intact.')
