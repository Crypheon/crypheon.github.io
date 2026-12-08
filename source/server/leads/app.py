"""Crypheon lead receiver: the website's contact form posts here.

Saves every lead to /data/leads.jsonl, then emails it to LEAD_TO through SMTP
(when SMTP_USER and SMTP_PASS are set in .env). Standard library only.
"""
import json, os, re, smtplib, threading, time, urllib.parse
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DATA = os.environ.get('DATA_FILE', '/data/leads.jsonl')
SMTP_HOST = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
SMTP_PORT = int(os.environ.get('SMTP_PORT', '587'))
SMTP_USER = os.environ.get('SMTP_USER', '')
SMTP_PASS = os.environ.get('SMTP_PASS', '')
SMTP_RELAY = os.environ.get('SMTP_RELAY', '') == '1'  # Google Workspace SMTP relay: allowed by server IP, no password
SMTP_FROM = os.environ.get('SMTP_FROM', SMTP_USER or 'hello@crypheon.com')
LEAD_TO = os.environ.get('LEAD_TO', 'hello@crypheon.com')
EMAIL_RE = re.compile(r'^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[A-Za-z]{2,24}$')
LIMITS = {'name': 120, 'email': 200, 'company': 160, 'note': 1000}
lock = threading.Lock()
hits = {}  # ip -> recent submission times (in memory only; IPs are never stored)

def log(msg):
    print(time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), msg, flush=True)

def rate_ok(ip):
    now = time.time()
    with lock:
        recent = [t for t in hits.get(ip, []) if now - t < 600]
        if len(recent) >= 5:
            hits[ip] = recent
            return False
        recent.append(now)
        hits[ip] = recent
    return True

def send_mail(lead):
    if not (SMTP_RELAY or (SMTP_USER and SMTP_PASS)):
        log('email not configured; lead saved only')
        return
    kind = 'Book a demo' if lead['intent'] == 'demo' else 'Request access'
    msg = EmailMessage()
    msg['Subject'] = f"[Crypheon] {kind}: {lead['name']}" + (f" ({lead['company']})" if lead['company'] else '')
    msg['From'] = SMTP_FROM
    msg['To'] = LEAD_TO
    msg['Reply-To'] = lead['email']
    msg.set_content(
        f"{kind}\n\nName: {lead['name']}\nEmail: {lead['email']}\nCompany: {lead['company'] or '-'}\n"
        f"Would run privately: {lead['note'] or '-'}\n\nReceived: {lead['received']}\n"
        "Reply to this email to answer them directly.\n")
    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=20) as s:
            s.ehlo('crypheon.com')
            s.starttls()
            s.ehlo('crypheon.com')
            if not SMTP_RELAY:
                s.login(SMTP_USER, SMTP_PASS)
            s.send_message(msg)
        log('email sent')
    except Exception as e:  # the lead is already saved; never lose it on a mail error
        log(f'email failed: {type(e).__name__}')

class H(BaseHTTPRequestHandler):
    server_version = 'crypheon-leads'
    def log_message(self, *a): pass

    def back(self, sent, y=0):
        self.send_response(303)
        self.send_header('Location', f'/?sent={sent}' + (f'&y={y}' if y else ''))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/health':
            self.send_response(200); self.send_header('Content-Type', 'text/plain'); self.end_headers(); self.wfile.write(b'ok')
        else:
            self.send_response(404); self.end_headers()

    def do_POST(self):
        if self.path.split('?')[0] != '/api/lead':
            self.send_response(404); self.end_headers(); return
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > 8192:
            return self.back('error')
        form = urllib.parse.parse_qs(self.rfile.read(n).decode('utf-8', 'replace'), max_num_fields=12)
        f = {k: (form.get(k, [''])[0]).strip() for k in ('intent', 'name', 'email', 'company', 'note', 'website', 't', 'y')}
        intent = 'demo' if f['intent'] == 'demo' else 'access'
        y = int(f['y']) if f['y'].isdigit() and int(f['y']) < 200000 else 0  # where the visitor was on the page
        ip = self.headers.get('X-Real-IP') or self.client_address[0]
        # bots: filled the hidden field, or submitted within 3 s of the page loading
        try:
            fast = f['t'] and (time.time() * 1000 - int(f['t'])) < 3000
        except ValueError:
            fast = False
        if f['website'] or fast:
            log('bot dropped'); return self.back(intent, y)
        if not f['name'] or not EMAIL_RE.match(f['email']) or any(len(f[k]) > v for k, v in LIMITS.items()):
            return self.back('error', y)
        if not rate_ok(ip):
            log('rate limited'); return self.back('error', y)
        lead = {'received': time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime()), 'intent': intent,
                'name': f['name'], 'email': f['email'], 'company': f['company'], 'note': f['note']}
        with lock, open(DATA, 'a', encoding='utf-8') as fh:
            fh.write(json.dumps(lead, ensure_ascii=False) + '\n')
        log(f'lead saved ({intent})')
        threading.Thread(target=send_mail, args=(lead,), daemon=True).start()
        self.back(intent, y)

if __name__ == '__main__':
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    log(f'listening on :8080; email {"relay" if SMTP_RELAY else "on" if SMTP_USER and SMTP_PASS else "off"}')
    ThreadingHTTPServer(('0.0.0.0', 8080), H).serve_forever()
