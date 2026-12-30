from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':980,'height':750})
 a.on('pageerror',lambda e:print(str(e)[:200]))
 a.goto(Path('docs/index.html').resolve().as_uri())
 a.wait_for_timeout(500)
 a.locator('#sound').click();a.get_by_text('Mute',exact=True).wait_for(timeout=3500);a.locator('#sound').click()
 a.locator('nav button').last.click(timeout=2000)
 a.wait_for_timeout(200)
 a.keyboard.press('Space')
 print(a.locator('section').inner_text())
 a=b.new_page(viewport={'width':390,'height':844},has_touch=True)
 a.set_default_timeout(2500)
 a.goto(Path('docs/index.html').resolve().as_uri())
 a.locator('nav button').last.tap()
 a.locator('canvas').tap(position={'x':184,'y':250})
 a.wait_for_function("document.querySelector('progress').value>.81",timeout=13000)
 a.locator('#go').tap()
 print(a.locator('section').inner_text())
 a.locator('nav button').first.tap()
 a.locator('nav button').first.tap()
 for i in range(9):
  a.locator('nav button').nth(1).tap()
  a.locator('nav button').first.tap()
  a.locator('nav button').first.tap()
 print(a.locator('section').inner_text())
 for i in [1,2]:
  a.select_option('select',index=i)
  assert a.locator('nav button').count()==3
