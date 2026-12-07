"""Plays the India page for a minute: every round is 16 bars, and the end never leaves while its form shows.
First, ink.js's hand blur (rswBlur, for iPhones) must match Chrome's own canvas blur.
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
    native, worst, mean = page.execute_script('''
      const make = (native, sigma) => {
        const c = document.createElement('canvas'); c.width = c.height = 120;
        const g = c.getContext('2d');
        if (native) g.filter = `blur(${sigma}px)`;
        const fill = g.createRadialGradient(60, 60, 4, 60, 60, 40);
        fill.addColorStop(0, '#ffd27a'); fill.addColorStop(1, '#c8102e');
        g.fillStyle = fill; g.beginPath(); g.arc(60, 60, 30, 0, 7); g.fill();
        g.fillStyle = 'rgb(20 200 255 / 0.5)'; g.fillRect(14, 14, 34, 12);
        if (!native) rswBlur.blur(c, sigma);
        return g.getImageData(0, 0, 120, 120).data;
      };
      let worst = 0, total = 0, n = 0;
      for (const sigma of [1.2, 3.5, 9, 20]) {
        const a = make(true, sigma), b = make(false, sigma);
        for (let i = 0; i < a.length; i += 4) for (let ch = 0; ch < 4; ch++) {
          // colour compared premultiplied, as it's seen: a colour under no alpha doesn't count
          const pa = ch === 3 ? a[i + 3] : a[i + ch] * a[i + 3] / 255;
          const pb = ch === 3 ? b[i + 3] : b[i + ch] * b[i + 3] / 255;
          const d = Math.abs(pa - pb);
          worst = Math.max(worst, d); total += d; n++;
        }
      }
      return [rswBlur.native, worst, total / n];''')
    assert native, 'Chrome should blur canvases itself'
    assert worst < 16 and mean < 2, f'the hand blur is off Chrome\'s: worst {worst:.1f}, mean {mean:.2f}'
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
