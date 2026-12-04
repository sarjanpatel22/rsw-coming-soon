"""Plays the India page for a minute: every round is 16 bars, and the end never leaves while its form shows.
Needs Chromium and Selenium: python3 check.py"""
import functools, http.server, threading, time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=Path(__file__).parent))
threading.Thread(target=server.serve_forever, daemon=True).start()
options = Options()
options.binary_location = '/usr/bin/chromium'
for flag in ('--headless=new', '--mute-audio', '--autoplay-policy=no-user-gesture-required'): options.add_argument(flag)
page = webdriver.Chrome(service=Service('/usr/bin/chromedriver'), options=options)
end_hidden = lambda: page.execute_script("return document.querySelector('.finale').hidden")
try:
    page.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument', {'source': '''
      window.drops = [];
      addEventListener('DOMContentLoaded', () => {
        const beats = rswSound.beats;
        rswSound.beats = () => { const heard = beats(); if (heard.includes('drop')) drops.push(performance.now() / 1000); return heard; };
      });'''})
    page.get(f'http://127.0.0.1:{server.server_port}/india/')
    time.sleep(35)
    first, second = page.execute_script('return drops')
    assert abs(second - first - 16 * 4 * 60 / 130) < 0.2, f'a round took {second - first:.2f} s'
    assert end_hidden(), 'the end never left'
    page.execute_script("document.querySelector('.waitlist').hidden = false")
    time.sleep(32)
    assert not end_hidden(), 'the end left while its form was showing'
    print('ok')
finally:
    page.quit()
