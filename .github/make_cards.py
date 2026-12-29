# Makes a link-preview card for every listing in the public sheet: cards/<page-link>.jpg
# Runs by itself on GitHub (see workflows/cards.yml). Only new or changed listings are redrawn.
import base64, csv, hashlib, html, io, json, os, re, urllib.request

SHEET = os.environ.get("SHEET_URL", "https://docs.google.com/spreadsheets/d/1sbdty2O9NxyGsnHgysCsyttSWrO5SHfkzoMVy5MCG0U/gviz/tq?tqx=out:csv&headers=1")
DESIGN = "2"  # change this number to redraw every card

PL = "electricians|plumbers|carpenters|painters|masons|tile workers|key makers|locksmiths|property brokers|fabricators|gardeners|doctors|child specialists|skin doctors|dentists|nurses|clinics|pharmacies|physiotherapists|counsellors|chiropractors|vets|tutors|trainers|music teachers|dance teachers|yoga instructors|book sellers|caterers|home chefs|bakers|restaurants|drivers|travel agents|tailors|beauticians|mehendi artists|barbers|boutiques|fashion designers|makeup artists|jewellers|decorators|photographers|videographers|event planners|event halls|artists|musicians|grocers|water suppliers|accountants|tax consultants|consultants|lawyers|notaries|motor vehicle agents|interior designers|graphic designers|architects|journalists|writers|content creators|translators|social media managers|web developers|app developers|social workers|ngos".split("|")

def one(c):  # "Accountants" -> "Accountant" for one person
    c = (c or "").strip()
    if c.lower() not in PL:
        return c
    return c[:-3] + "y" if c.lower() in ("pharmacies", "notaries") else c[:-1]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "CityPros cards"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read(), r.headers.get("content-type", "")

def clean(t):
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", (t or "").lower()))

def links(people):  # must match the page links made by the website
    used = {"about", "faq", "join", "browse"}
    for p in people:
        k = clean(p.get("page link"))
        p["link"] = k if k and k not in used else ""
        if p["link"]:
            used.add(k)
    for p in people:
        if p["link"]:
            continue
        n, c, a = clean(p["name"]) or "pro", clean(p.get("category")), clean((p.get("area") or "").split(",")[0])
        base = [n, "-".join([n, c]), "-".join(x for x in [n, c, a] if x)]
        k, i = next((x for x in base if x and x not in used), None), 2
        while not k:
            if base[2] + "-" + str(i) not in used:
                k = base[2] + "-" + str(i)
            i += 1
        p["link"] = k
        used.add(k)

def photo_data(photo):
    if not photo:
        return ""
    try:
        if re.match(r"https://", photo, re.I):
            data, kind = get(photo)
        else:
            path = os.path.join("photos", os.path.basename(photo))
            data, kind = open(path, "rb").read(), "image/jpeg"
        if not kind.startswith("image/"):
            return ""
        return "data:%s;base64,%s" % (kind.split(";")[0], base64.b64encode(data).decode())
    except Exception as e:
        print("photo not loaded:", e)
        return ""

def card(p, logo):
    e = html.escape
    name, verified = p["name"], (p.get("verified") or "").lower() in ("yes", "y", "true")
    work = ((verified and p.get("headline")) or p.get("category") or "").split("·")[0].strip()
    work = one(work)
    area = (p.get("area") or "").strip()
    if len(area.split(",")) > 3:
        area = ",".join(area.split(",")[:3]) + " and more"
    img = photo_data(p.get("photo"))
    face = '<img src="%s">' % img if img else "<i>%s</i>" % e(name[:1].upper())
    size = 66 if len(name) <= 18 else 52 if len(name) <= 34 else 42
    return """<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=block" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;font-family:'Plus Jakarta Sans',sans-serif;color:#fff;background:linear-gradient(135deg,#140a2a,#2c1856 55%%,#5b3a80);display:flex;align-items:center;gap:60px;padding:0 70px 40px}
img,i{width:390px;height:390px;flex:none;border-radius:50%%;object-fit:cover;object-position:top;border:8px solid #e9c56a;background:#fff}i{display:flex;align-items:center;justify-content:center;font:800 190px 'Plus Jakarta Sans';background:#3a2166;color:#f8e1a0}
.lm{width:56px;height:62px;vertical-align:middle;margin-right:10px}h1{font-weight:800;line-height:1.12;margin:36px 0 16px;overflow-wrap:anywhere}h2{font:700 36px/1.25 'Plus Jakarta Sans';color:#f8e1a0}p{font:500 29px 'Plus Jakarta Sans';color:#d9cdf0;margin-top:14px}
footer{position:absolute;left:0;right:0;bottom:0;height:64px;background:#e9c56a;color:#241340;font:800 28px/64px 'Plus Jakarta Sans';text-align:center;white-space:nowrap;overflow:hidden}</style>
%s<div><div style="font-weight:800;font-size:40px">%s<span style="vertical-align:middle">City<span style="color:#ffc62b">Pros</span></span></div>
<h1 style="font-size:%dpx">%s</h1><h2>%s</h2><p>%s</p></div><footer>Call or WhatsApp · citypros.in/%s</footer>""" % (face, logo, size, e(name), e(work), e(area or "Kolkata"), p["link"])

def main():
    head, *rows = list(csv.reader(io.StringIO(get(SHEET)[0].decode("utf-8"))))
    head = [h.strip().lower() for h in head]
    people = [dict(zip(head, [v.strip() for v in r])) for r in rows]
    people = [p for p in people if p.get("name")]
    if "name" not in head or "category" not in head or "consent" in head:
        raise SystemExit("This is not the public sheet")
    links(people)
    os.makedirs("cards", exist_ok=True)
    try:
        done = json.load(open("cards/list.json"))
    except Exception:
        done = {}
    now, todo = {}, []
    for p in people:
        key = "|".join(p.get(k, "") for k in ("name", "category", "area", "headline", "photo", "verified"))
        now[p["link"]] = hashlib.md5((DESIGN + key).encode()).hexdigest()
        if done.get(p["link"]) != now[p["link"]] or not os.path.exists("cards/%s.jpg" % p["link"]):
            todo.append(p)
    for f in os.listdir("cards"):  # removed listings lose their card
        if f.endswith(".jpg") and f[:-4] not in now:
            os.remove("cards/" + f)
    print(len(todo), "card(s) to draw")
    if todo:
        from playwright.sync_api import sync_playwright
        logo = re.search(r'<svg class="lm".*?</svg>', open("index.html", encoding="utf-8").read(), re.S).group(0)
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={"width": 1200, "height": 630})
            for p in todo:
                page.set_content(card(p, logo))
                page.evaluate("document.fonts.ready")
                page.screenshot(path="cards/%s.jpg" % p["link"], type="jpeg", quality=82)
            browser.close()
    json.dump(now, open("cards/list.json", "w"), indent=0, sort_keys=True)

main()
