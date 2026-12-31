"""Ouvre Patrilens avec un faux gardien et des données fictives. Aucun appel au vrai service."""
import base64, datetime as dt, functools, gzip, http.server, json, os, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright

RACINE = pathlib.Path(__file__).resolve().parents[3]
SORTIE = pathlib.Path(tempfile.mkdtemp(prefix="patrilens-"))
J = dt.date.today()
fr = lambda d: d.strftime("%d/%m/%Y")
jour = lambda n: J - dt.timedelta(days=n)
prix = {jour(n).isoformat(): round(100 + (90 - n) / 9, 2) for n in range(91)}  # 100 -> 110

DONNEES = {
    "cfg": {"ter": {}, "frais": {"Contrat A": 0.5}, "seuil": {}, "hebdo": [], "extra": {}, "courbe": ["Contrat A"],
            "separer": [], "sansOuverture": [], "sansFrais": ["Contrat B"], "libelleMoi": "Moi",
            "noteFrais": "Frais fictifs.", "notePreleves": "Frais prélevés"},
    "prix": base64.b64encode(gzip.compress(json.dumps({"FIC": prix}).encode())).decode(),
    "lignes": [["Compte", "Ligne", "ISIN", "Code cotation", "Classe", "Mode", "Date cours manuel", "Date relevé",
                "Investi", "Quantité", "Valeur", "Plus-value", "Perf"],
               ["Contrat A", "Fonds Fictif Monde", "XX0000000000", "FIC", "Actions", "Cours", "", "", "10000", "100", "11000", "1000", "10%"],
               ["Contrat B", "Fonds euros fictif", "", "", "Fonds euros", "Relevé", "", fr(jour(10)), "1000", "", "1000", "0", "0%"]],
    "cours": [["Code", "Date du cours", "Heure de récupération", "Statut"], ["FIC", fr(J), "", "Actualisé"]],
    "perf": [["Contrat", "TRI par an", "Depuis"], ["Contrat A", "8%", fr(jour(90))]],
    "fisc": [["Enveloppe", "Valeur", "Ouverture", "Impôts estimés", "Net estimé"],
             ["Contrat A", "11000", fr(jour(90)), "300", "10700"], ["Contrat B", "1000", fr(jour(90)), "0", "1000"],
             ["Total hors PER", "12000", "", "300", "11700"]],
    "expo": [["Ligne", "Dimension", "Catégorie", "Poids"], ["Fonds Fictif Monde", "Zone", "Monde", "1"]],
    "dca": [["Ligne", "Montant mensuel", "Actif", "Prochaine échéance"], ["Fonds Fictif Monde", "100", "Oui", fr(jour(-3))]],
    "mouv": [["Date", "Ligne", "Type", "Montant EUR", "Quantité", "Prix"], [fr(jour(90)), "Fonds Fictif Monde", "Achat", "10000", "100", "100"]],
    "gen": [["Ligne", "Date", "Montant", "Quantité"]],
    "hist": [["Code", "Prix", "Date de cotation"], ["FIC", "110", fr(J)]],
    "rel": [["Date", "Compte", "Contrôle"], [fr(jour(10)), "Contrat B", "OK"]],
    "calc": [["Moi", "12000"], ["Mêmes versements, valeur de l'ETF", "11900"], ["Mon rendement annualisé", "8%"], ["Rendement annualisé de l'ETF", "7%"]],
}
CODE, MAIL = "2580", "12345678"
panne, erreurs, appels = {"on": False}, [], []


def gardien(route):
    if panne["on"]:
        return route.abort()
    q = json.loads(route.request.post_data)
    a = q["a"]
    appels.append(a)
    faux = q.get("pin") != CODE
    r = {"demander": {"r": "demande"},
         "verifier": {"t": "jeton", "existe": True} if q.get("code") == MAIL else {"err": "code", "reste": 4},
         "associer": {"err": "pin", "reste": 4} if faux else {"d": "appareil", "s": "session", "v": DONNEES},
         "ouvrir": {"err": "pin", "reste": 4} if faux else {"s": "session", "v": DONNEES},
         "donnees": {"v": DONNEES}, "fermer": {}}.get(a, {"err": "inconnu"})
    route.fulfill(json=r, headers={"access-control-allow-origin": "*"})


def verifie(nom, ok):
    print(("OK      " if ok else "ÉCHEC   ") + nom)
    if not ok:
        erreurs.append(nom)


class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(RACINE)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_port}/index.html"

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    ctx = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris")
    # Tout ce qui n'est pas la page locale passe par le faux gardien
    ctx.route(lambda u: not u.startswith("http://127.0.0.1"), gardien)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(f"erreur JavaScript : {e}"))
    texte = lambda s: pg.locator(s).inner_text().replace("\u202f", " ").replace("\u00a0", " ")
    def taper(code):
        for c in code:
            pg.click(f"[data-n='{c}']")

    pg.goto(url)
    verifie("appli verrouillée au départ", "ferme" in (pg.get_attribute("body", "class") or ""))
    panne["on"] = True
    pg.click("#env"); pg.wait_for_selector("#aide.err")
    verifie("coupure réseau expliquée", "Connexion impossible" in texte("#aide"))
    panne["on"] = False
    pg.click("#env"); pg.fill("#mc", "00000000"); pg.wait_for_selector("#aide.err")
    verifie("mauvais code mail refusé", "ne correspond pas" in texte("#aide"))
    pg.fill("#mc", MAIL); pg.wait_for_selector("#pave")
    taper("1111"); pg.wait_for_selector("#aide.err")
    verifie("mauvais code refusé, appli toujours fermée", "Code faux" in texte("#aide") and "ferme" in pg.get_attribute("body", "class"))
    taper(CODE); pg.wait_for_selector("body:not(.ferme)"); pg.wait_for_function("document.querySelector('#chart path')")
    verifie("montants masqués à l'ouverture", "••••" in texte("#total") and "12 000" not in texte("main"))
    pg.screenshot(path=SORTIE / "1-masque.png")
    pg.click("#hide")
    verifie("total exact : 12 000 €", texte("#total") == "12 000 €")
    pg.click("#hide"); pg.click("#hide")
    verifie("double appui sur l'œil sans effet", texte("#total") == "12 000 €")
    for per in ("1J", "1M", "6M", "1A", "Max"):
        pg.click(f"#per [data-k='{per}']")
    pg.screenshot(path=SORTIE / "2-accueil.png")
    for i, t in enumerate(("contrats", "analyse", "alertes"), 3):
        pg.click(f"nav a[href='#{t}']"); pg.wait_for_selector(f"#p-{t}:not([hidden])")
        pg.screenshot(path=SORTIE / f"{i}-{t}.png")
    for larg in (320, 390, 1280):
        pg.set_viewport_size({"width": larg, "height": 844})
        verifie(f"rien ne dépasse à {larg} px", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    pg.reload(); pg.wait_for_selector("#pave")
    verifie("reverrouillée après rechargement", "ferme" in pg.get_attribute("body", "class") and "12 000" not in pg.content().replace("\u202f", " "))
    taper(CODE); pg.wait_for_selector("body:not(.ferme)")
    verifie("de nouveau masquée après déverrouillage", "••••" in texte("#total"))
    nav.close()

print("\nCaptures :", SORTIE)
if erreurs:
    print("PROBLÈMES :", *erreurs, sep="\n- ")
sys.exit(bool(erreurs))
