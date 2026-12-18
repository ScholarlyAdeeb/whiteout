from playwright.sync_api import sync_playwright
from pathlib import Path
import os
import json
from threading import Thread
from serve import Dashboard,ThreadingHTTPServer
from PIL import Image
from io import BytesIO
with sync_playwright() as pw,ThreadingHTTPServer(("127.0.0.1",0),Dashboard) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(headless=True)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on('requestfailed',lambda r:print(r.url[:45],r.failure) if 'tile.' not in r.url else None)

    if not os.getenv('LIVE_TEST') and Path('.weather-cache/ui-check.json').exists():
        data=json.loads(Path('.weather-cache/ui-check.json').read_text())
        page.route("**/api/route?*",lambda route:route.fulfill(json=data))
    page.goto(f"http://127.0.0.1:{server.server_port}/preview",wait_until="domcontentloaded")
    page.locator('form input').nth(0).fill('Delhi')
    page.locator('form input').nth(1).fill('Noida')
    page.locator('form button[type=submit]').click()
    page.locator('.routeItem').first.wait_for(timeout=100000)
    page.locator('.routeItem').last.click()
    page.locator('.suggest').click()
    page.locator('.pin').last.wait_for(state='visible')
    print(page.locator('.journey aside').inner_text()[:230])
    for width in [1440,390,320]:
        page.set_viewport_size(dict(width=width,height=850))
        page.locator('.tools select').select_option('ml')
        page.locator('.dock input').press('End')
        page.locator('.strip button').last.click()
        assert page.locator("body").evaluate("(b)=>b.scrollWidth")<=width
        print(width,page.locator('body').evaluate('(b)=>b.scrollWidth'),page.locator('.dock b').inner_text(),page.locator('.leaflet-interactive').count(),flush=True)
        im=Image.open(BytesIO(page.screenshot(full_page=True,timeout=15000)))
        im.thumbnail((800,900))
        im.save(f'.weather-cache/ui{width}.png')
    page.evaluate("location.hash='comparison'")
    page.locator('.journey h1').filter(has_text='Compare routes').wait_for(timeout=5000)
    print(errors)
    assert not errors
    browser.close()
    server.shutdown()
