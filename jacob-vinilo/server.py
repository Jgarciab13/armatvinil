from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import sys,threading,webbrowser
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(Path(__file__).resolve().parent),**kwargs)
    def end_headers(self):
        self.send_header("Referrer-Policy","strict-origin-when-cross-origin")
        self.send_header("Cache-Control","no-cache")
        super().end_headers()
port=int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1].isdigit() else 8765
server=ThreadingHTTPServer(("127.0.0.1",port),Handler)
url=f"http://localhost:{port}/index.html"
print(f"Jacob_Vinilo Web: {url} | Ctrl+C para cerrar",flush=True)
if "--open" in sys.argv:threading.Timer(.4,lambda:webbrowser.open(url)).start()
try:server.serve_forever()
except KeyboardInterrupt:server.server_close()
