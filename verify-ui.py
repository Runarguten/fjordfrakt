"""Run with Python Playwright and Chromium installed."""
import os
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    url = Path('index.html').resolve().as_uri()
    errors = []
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    page.on('pageerror', lambda error: errors.append(error))
    page.set_default_timeout(4000)
    page.goto(url)
    assert page.is_hidden('main')
    page.evaluate("document.querySelector('#play').click()")
    page.click('#choices button')
    assert page.is_visible('.locked') and page.is_disabled('#undo')
    page.tap('.lane')
    assert page.is_visible('.returning') and 'Felt 1' in page.inner_text('#undo')
    page.tap('#undo')
    assert page.is_visible('.locked') and not page.is_visible('.returning')
    page.click('#map')
    page.get_by_text('73', exact=True).click()
    page.get_by_text('Start tur 73').click()
    page.locator('.lane').first.tap()
    page.reload()
    page.tap('#play')
    page.tap('#help')
    page.get_by_text('Start turen på nytt').click()
    page.get_by_text('Hald fram der eg slapp').click()
    assert 'Felt A' in page.inner_text('#undo')
    page.tap('#home')
    page.get_by_text('Hald fram på tur 73').tap()
    assert 'Felt A' in page.inner_text('#undo')
    page.tap('#home')
    page.get_by_text('Tidsprøve', exact=True).tap()
    page.get_by_text('Start · 60 s').tap()
    page.tap('#home')
    page.get_by_text('Avslutt og gå heim').tap()
    page.get_by_text('Hald fram på tur 73').tap()
    assert 'Felt A' in page.inner_text('#undo')
    page.click('#help')
    page.get_by_text('Start turen på nytt').click()
    page.get_by_text('Ja, start på nytt').click()
    assert page.is_disabled('#undo') and not page.is_visible('.returning')
    page.locator('.lane').first.tap()
    page.tap('#hint')
    assert 'tilbake i køen' in page.inner_text('#guide')
    page.tap('#rewind')
    for field in 'BCACADBD':
        page.wait_for_timeout(210)
        assert 'Vel felt ' + field in page.inner_text('#guide')
        page.tap('.tip')
    page.wait_for_selector('dialog[open]')
    assert 'OLDEIDE' in page.inner_text('dialog')
    page.click('#choices button')
    assert 'TUR 74' in page.inner_text('dialog')
    page.tap('#choices button:text-is("Heim")')
    assert page.is_visible('#landing') and page.is_hidden('main') and page.is_hidden('dialog')
    page.tap('#play')
    page.tap('#choices button')
    page.tap('#home')
    assert page.is_visible('#landing') and page.is_hidden('main')
    page.tap('#first')
    assert 'TUR 1 AV' in page.inner_text('dialog')
    page.tap('#choices button:text-is("Heim")')
    page.reload()
    assert page.is_visible('#landing') and '1 av 78' in page.inner_text('#progressText')
    page.close()

    page = browser.new_page(viewport=dict(width=320, height=568), reduced_motion='reduce')
    page.on('pageerror', lambda error: errors.append(error))
    page.clock.install(time=datetime(2026, 1, 1, tzinfo=timezone.utc))
    page.clock.pause_at(datetime(2026, 1, 1, 0, 1, tzinfo=timezone.utc))
    page.goto(url)
    assert page.is_hidden('main')
    page.evaluate("document.querySelector('#play').click()")
    def press(selector):
        page.evaluate('(s) => document.querySelector(s).click()', selector)

    for turn in range(1, 79):
        assert f'TUR {turn} AV 78' in page.inner_text('dialog'), page.inner_text('dialog')
        press('#choices button')
        press('#hint')
        for move in range(20):
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), turn
            press('.lane.tip')
            page.clock.fast_forward(220)
            if not page.locator('.lane.tip').count():
                break
        page.clock.run_for(500)
        assert page.is_visible('dialog'), turn
        assert ('Alle kom med!' if turn < 78 else 'Fjorden rundt!') in page.inner_text('dialog')
        if turn < 78:
            press('#choices button')
    assert not errors, errors
    print('OK: tur 73 med feilstart og alle 78 turane med hint')
