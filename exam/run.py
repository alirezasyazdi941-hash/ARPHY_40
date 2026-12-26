"""امتحان پنهان: python3 exam/run.py مسیر/فایل.json
قالب: [{"q": "...", "expect": ["رشته‌ی لازم", ...]}] ؛ expect=null یعنی جواب درست «نمی‌دانم» است.
فقط شمارش‌ها چاپ می‌شود؛ متن سؤال و جواب نه. هر سؤال در مرورگر تازه؛ اینترنت بسته."""
import sys, os, json, re, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FA = str.maketrans('۰۱۲۳۴۵۶۷۸۹', '0123456789')
norm = lambda s: re.sub(r'[*٬,\u200c]', '', s.translate(FA))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
items = json.load(open(sys.argv[1], encoding='utf-8'))
n = dict(correct=0, confident_wrong=0, unknown=0, error=0); local_model = 0
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    for it in items:
        c = br.new_context(service_workers='block')
        c.route(re.compile(r'^https?://(?!127\.0\.0\.1).*'), lambda r: r.abort())
        g = c.new_page()
        try:
            g.goto(f'http://127.0.0.1:{srv.server_address[1]}/'); g.wait_for_selector('#chips button')
            g.fill('#inp', it['q']); g.evaluate("document.getElementById('form').requestSubmit()")
            g.wait_for_selector('#log .msg.ai:not(.busy)', timeout=25000); g.wait_for_timeout(400)
            m = g.evaluate("(()=>{const a=JSON.parse(localStorage.getItem('aylm.chat'));return (Array.isArray(a)?a:a.messages||a.msgs).filter(v=>!v.me).at(-1)})()")
            local_model += 'مدل' in (m.get('src') or '')
            unknown = m.get('src') == 'نمی‌دانم' or m.get('unknown')
            ok = unknown if it['expect'] is None else not unknown and all(norm(x) in norm(m['text']) for x in it['expect'])
            n['correct' if ok else 'unknown' if unknown else 'confident_wrong'] += 1
        except Exception: n['error'] += 1
        c.close()
    br.close()
print(f"کل {len(items)} | درست {n['correct']} | غلطِ مطمئن {n['confident_wrong']} | نمی‌دانم {n['unknown']} | خطا {n['error']} | از مدل محلی {local_model}")
