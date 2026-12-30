import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
 for (const width of [1280,390]) {
  const page = await browser.newPage({viewport:{width,height:800},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(-600))})
  await page.goto(new URL('./docs/index.html',import.meta.url).href)
  await page.waitForSelector('canvas')
  assert.ok(await page.evaluate(()=>!!document.querySelector('canvas').getContext('webgl2')))
  await page.waitForTimeout(500)
  await page.screenshot({path:'/tmp/lineup'+width+'.png'})
  if(width===1280){
   for(const k of ['2','3','4']){
    await page.keyboard.press(k)
    await page.waitForTimeout(250)
    await page.screenshot({path:'/tmp/view'+k+'.png'})
   }
   await page.locator('#auto').click()
   await page.mouse.click(465,395)
   await page.waitForTimeout(900)
   await page.keyboard.press('d')
   await page.locator('#guide').click()
   const progress=()=>page.locator('progress').evaluate(el=>el.value)
   const paused=await progress()
   await page.waitForTimeout(300)
   assert.equal(await progress(),paused)
   await page.keyboard.press('Escape')
   await page.keyboard.down('ArrowUp')
   await page.keyboard.down('q')
   assert.equal(await page.locator('#views button').nth(2).getAttribute('aria-pressed'),'true')
   await page.keyboard.up('q')
   assert.equal(await page.locator('#views button').nth(1).getAttribute('aria-pressed'),'true')
   await page.waitForSelector('#go.ready',{timeout:30000}).catch(async e=>{console.log(await page.locator('main').innerText(),errors);throw e})
   await page.keyboard.up('ArrowUp')
   await page.keyboard.press('Space')
   console.log(await page.locator('section').innerText())
   await page.screenshot({path:'/tmp/ride.png'})
   assert.match(await page.locator('section').innerText(),/up!/)
   await page.keyboard.press('4')
   await page.waitForTimeout(600)
   await page.screenshot({path:'/tmp/feet.png'})
  }else{
   await page.locator('#views button').nth(2).tap()
   await page.screenshot({path:'/tmp/back-mobile.png'})
   await page.touchscreen.tap(96,350)
   await page.locator('nav button').nth(1).tap()
   await page.locator('nav button').first().tap()
   await page.locator('nav button').last().tap()
   assert.equal(await page.locator('nav button').count(),3)
   await page.locator('nav button').last().tap()
   await page.locator('#go').tap()
   assert.doesNotMatch(await page.locator('section').innerText(),/You’re up!/)
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
