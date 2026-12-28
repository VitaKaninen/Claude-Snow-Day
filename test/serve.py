# Stand-in for claude.ai/new, for testing the script without the script manager: python test/serve.py [port]
import http.server, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = '''<!doctype html><html data-mode="dark"><head><meta charset="utf-8"><title>Snow test</title><style>
body{margin:0;background:#1a1a1a;color:#eee;font-family:sans-serif}main{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:290px;box-sizing:border-box}
h1{font-size:32px;font-weight:400;margin:0 0 20px}#card{width:656px;max-width:90%;height:103px;border-radius:14px;background:#303030}#rec{position:absolute;bottom:40px}</style></head>
<body><main><header style="position:fixed;top:0;left:0;right:2px;height:45px;background:#191919;z-index:6"></header><div><h1><span data-new-page-greeting-text>Good evening, Tester</span></h1></div><div id="card" data-cds-part="composer-card"></div><a id="rec" href="#">Recents</a></main>
<script>
// ?step: time stands still until step(seconds) is called
if (location.search.includes('step')) { let now = 1000, next = []; performance.now = () => now; window.requestAnimationFrame = (f) => next.push(f);
  window.step = (seconds) => { for (const end = now + seconds * 1000; now < end;) { now += 33.4; const run = next; next = []; for (const f of run) f(now); } }; }
</script><script src="/script.js"></script></body></html>'''
class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split('?')[0]
        if path in ('/', '/new'): kind, body = 'text/html', PAGE.encode('utf-8')
        elif path == '/script.js':
            # /new?old runs a saved copy, to compare with
            old = 'old' in self.headers.get('Referer', '')
            with open(os.path.join(ROOT, '.claude-temp', 'old.js') if old else os.path.join(ROOT, 'Claude-Snow-Day.user.js'), 'rb') as f: kind, body = 'text/javascript', f.read()
        elif path in ('/sweep.js', '/wind.js', '/stir.js', '/snowman.js', '/start.js', '/shake.js', '/cost.js', '/boxsweep.js', '/push.js', '/slider.js'):
            with open(os.path.join(ROOT, 'test', path[1:]), 'rb') as f: kind, body = 'text/javascript', f.read()
        elif path == '/soak-film.html':
            with open(os.path.join(ROOT, 'test', path[1:]), 'rb') as f: kind, body = 'text/html', f.read()
        elif path.startswith('/film/') and os.path.isfile(os.path.join(ROOT, 'test', 'film', os.path.basename(path))):
            with open(os.path.join(ROOT, 'test', 'film', os.path.basename(path)), 'rb') as f: kind, body = 'application/json', f.read()
        else: self.send_error(404); return
        self.send_response(200); self.send_header('Content-Type', kind + '; charset=utf-8'); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8791), Handler).serve_forever()
