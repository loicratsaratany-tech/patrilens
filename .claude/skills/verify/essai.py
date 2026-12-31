"""Ouvre Patrilens avec un faux gardien et des données fictives. Aucun appel au vrai service."""
import base64, copy, datetime as dt, functools, gzip, http.server, json, os, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright

RACINE = pathlib.Path(__file__).resolve().parents[3]
SORTIE = pathlib.Path(tempfile.mkdtemp(prefix="patrilens-"))
J = dt.date.today()
fr = lambda d: d.strftime("%d/%m/%Y")
jour = lambda n: J - dt.timedelta(days=n)
mot = lambda d: f"{d.day} " + "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()[d.month - 1] + ("" if d.year == J.year else f" {d.year}")
serie = lambda d: str((d - dt.date(1899, 12, 30)).days)


def donnees(J):
    """Jeu fictif cohérent à la date J : aucun chiffre trompeur, donc aucune alerte sauf le versement à venir."""
    jour = lambda n: J - dt.timedelta(days=n)
    prix = {jour(n).isoformat(): round(100 + (90 - n) / 9, 2) for n in range(91)}  # 100 -> 110
    return {
        "cfg": {"ter": {"XX0000000000": 0.2}, "frais": {"Contrat A": 0.5}, "seuil": {}, "hebdo": [], "extra": {}, "courbe": ["Contrat A"],
                "separer": [], "sansOuverture": [], "sansFrais": ["Contrat B"], "libelleMoi": "Moi",
                "noteFrais": "Frais fictifs.", "notePreleves": "Frais prélevés"},
        "prix": base64.b64encode(gzip.compress(json.dumps({"FIC": prix}).encode())).decode(),
        "lignes": [["Compte", "Ligne", "ISIN", "Code cotation", "Classe", "Mode", "Date cours manuel", "Date relevé",
                    "Investi", "Quantité", "Cours", "Valeur", "Plus-value", "Source valeur"],
                   ["Contrat A", "Fonds Fictif Monde", "XX0000000000", "FIC", "Actions", "Cours", "", "", "10000", "100", "110", "11000", "1000", "Cours manuel"],
                   ["Contrat B", "Fonds euros fictif", "", "", "Fonds euros", "Valeur relevé", "", fr(jour(10)), "1000", "", "", "1000", "-", "Relevé + versements postérieurs"]],
        "cours": [["Code", "Date du cours", "Heure de récupération", "Statut"], ["FIC", fr(J), serie(J) + ",01", "Actualisé"]],
        "perf": [["Contrat", "TRI par an", "Depuis"], ["Contrat A", "8%", fr(jour(90))]],
        "fisc": [["Enveloppe", "Valeur", "Ouverture", "Impôts estimés", "Net estimé"],
                 ["Contrat A", "11000", fr(jour(90)), "300", "10700"], ["Contrat B", "1000", fr(jour(90)), "-", "1000"],
                 ["Total hors PER", "12000", "", "300", "11700"], ["Taux", "Valeur", "Source"],
                 ["Impôt, taux forfaitaire", "12,8%", f"Source fictive du 08/04/{J.year}"]],
        "expo": [["Ligne", "Dimension", "Catégorie", "Poids"], ["Fonds Fictif Monde", "Zone", "Monde", "100%"]],
        "dca": [["Ligne", "Montant mensuel", "Fin (facultatif)", "Actif", "Prochaine échéance"], ["Fonds Fictif Monde", "100", "", "Oui", fr(jour(-3))]],
        "mouv": [["Date", "Ligne", "Type", "Montant EUR", "Quantité", "Prix"], [fr(jour(90)), "Fonds Fictif Monde", "Achat", "10000", "100", "100"]],
        "gen": [["Ligne", "Date", "Montant", "Quantité", "Prix réel", "Qté réelle"]],
        "hist": [["Code", "Prix", "Devise", "Date de cotation"], ["FIC", "110", "EUR", fr(J)]],
        "rel": [["Date", "Compte", "Contrôle"], [fr(jour(10)), "Contrat B", "OK"]],
        "calc": [["Date de clôture", serie(J)], ["Moi", "12000"], ["Mêmes versements, valeur de l'ETF", "11900"], ["Mon rendement annualisé", "8%"], ["Rendement annualisé de l'ETF", "7%"]],
    }


DONNEES = donnees(J)

# Chiffres faux ou trompeurs : chaque cas abîme le jeu fictif, puis dit ce qui doit être visible et ce qui ne doit jamais l'être.
# met(v, onglet, ligne, colonne, valeur) change une cellule ; ligne 1 = première ligne sous les en-têtes.
def met(v, onglet, n, col, x):
    v[onglet][n][v[onglet][0].index(col)] = x


def sans_cours(v):
    # Le fichier remplace un cours absent par le prix d'achat : 10 000 € au lieu de 11 000 €
    for c, x in (("Cours", ""), ("Valeur", "10000"), ("Plus-value", "-"), ("Source valeur", "Au prix de revient : cours manquant")):
        met(v, "lignes", 1, c, x)
    met(v, "fisc", 1, "Valeur", "10000"); met(v, "fisc", 3, "Valeur", "11000")


def vendre(v):
    for c, x in (("Quantité", "0,00"), ("Valeur", "-")):
        met(v, "lignes", 1, c, x)
    v["mouv"].append([fr(J), "Fonds Fictif Monde", "Vente", "11000", "100", "110"])
    met(v, "fisc", 1, "Valeur", "-"); met(v, "fisc", 3, "Valeur", "1000")


def verse(v, q="1", m="110", valeur="11110"):
    v["gen"].append(["Fonds Fictif Monde", fr(J), m, q, "", ""])
    for c, x in (("Investi", "10110"), ("Quantité", "101" if q == "1" else "100"), ("Valeur", valeur), ("Plus-value", "1000" if q == "1" else "890")):
        met(v, "lignes", 1, c, x)
    met(v, "fisc", 1, "Valeur", valeur); met(v, "fisc", 3, "Valeur", str(int(valeur) + 1000))


def deux_fois(v):
    verse(v)
    v["mouv"].append([fr(jour(1)), "Fonds Fictif Monde", "Achat", "109", "1", "109"])


def ancien_puis_neuf(v):
    v["lignes"].append(["Contrat A", "Autre Fonds", "XX0000000001", "AUT", "Actions", "Cours", "", "", "100", "1", "100", "100", "-", "Cours manuel"])
    v["cours"].append(["AUT", fr(jour(3)), serie(J), "Actualisé"])


def nouveau_fonds(v):
    # Acheté avant le premier cours de clôture connu
    v["prix"] = base64.b64encode(gzip.compress(json.dumps({"FIC": {jour(n).isoformat(): 105 for n in range(20)}}).encode())).decode()


def deux_achats(v):
    # 100 parts à 100 € puis 100 parts à 120 €, premier cours connu 20 jours avant aujourd'hui : 105 €
    nouveau_fonds(v)
    met(v, "mouv", 1, "Date", fr(jour(60)))
    v["mouv"].append([fr(jour(35)), "Fonds Fictif Monde", "Achat", "12000", "100", "120"])
    for c, x in (("Investi", "22000"), ("Quantité", "200"), ("Cours", "105"), ("Valeur", "21000"), ("Plus-value", "-1000")):
        met(v, "lignes", 1, c, x)
    met(v, "hist", 1, "Prix", "105"); met(v, "fisc", 1, "Valeur", "21000"); met(v, "fisc", 3, "Valeur", "22000")


def moitie(v): met(v, "expo", 1, "Poids", "60%")
def ajoute(onglet, *l): return lambda v: v[onglet].append(list(l))
def cellule(*a): return lambda v: met(v, *a)
def renomme(onglet, a, b): return lambda v: v[onglet][0].__setitem__(v[onglet][0].index(a), b)
def retire(onglet, n): return lambda v: v[onglet].pop(n)


# (nom, modification, textes attendus, textes interdits)
CAS = [
    ("cours manquant : jamais compté au prix d'achat", sans_cours, ["Total sans Fonds Fictif Monde", "Cours manquant", "Gain non affiché", "Estimation incomplète"], ["au plus haut", "11 000 €", "10 000 €", "11 700 €"]),
    ("tous les cours manquants : total indisponible", lambda v: (sans_cours(v), v["lignes"].pop(2), v["rel"].pop(1)), ["Total sans", "Cours manquant"], ["10 000 €", "Patrimoine total 0 €"]),
    ("cours ancien", cellule("cours", 1, "Date du cours", fr(jour(20))), ["ligne non actualisée", "1 cours non actualisé"], ["Tout est à jour"]),
    ("statut « Non actualisé » avec date récente", cellule("cours", 1, "Statut", "Non actualisé"), ["ligne non actualisée"], ["Tout est à jour"]),
    ("crypto vieille de 3 jours", lambda v: (met(v, "lignes", 1, "Classe", "Cryptomonnaies"), met(v, "cours", 1, "Date du cours", fr(jour(3)))), ["ligne non actualisée"], []),
    ("date du cours vide", cellule("cours", 1, "Date du cours", ""), ["date inconnue"], ["1970", "Tout est à jour", "décembre 1969"]),
    ("date impossible (31/02)", cellule("cours", 1, "Date du cours", "31/02/2026"), ["date inconnue"], ["Tout est à jour"]),
    ("date dans le futur (année mal saisie)", cellule("cours", 1, "Date du cours", fr(jour(-366))), ["Date dans le futur", "Vérifie l'année"], ["Tout est à jour"]),
    ("cours de dates différentes : la plus ancienne est dite", ancien_puis_neuf, [f"Cours du {mot(jour(3))} au {mot(J)}"], []),
    ("mise à jour du matin sans heure", cellule("cours", 1, "Heure de récupération", ""), ["Mise à jour du matin inconnue"], ["Rien à signaler"]),
    ("cours qui bondit", lambda v: (met(v, "hist", 1, "Prix", "1100"), met(v, "lignes", 1, "Cours", "1100"), met(v, "lignes", 1, "Valeur", "110000")), ["Variation inhabituelle"], []),
    ("cours en dollars dans l'historique", lambda v: v["hist"].append(["FIC", "150", "USD", fr(jour(1))]), ["Cours en devise non converti"], []),
    ("fonds acheté avant son premier cours connu", nouveau_fonds, ["+1 000 €"], ["+11 000 €"]),
    ("deux achats avant le premier cours connu : dernier prix payé retenu", deux_achats, ["−1 000 €", "−3 000 €"], ["+1 000 €"]),
    ("valeur vide", cellule("lignes", 1, "Valeur", ""), ["Indisponible", "valeur vide pour Fonds Fictif Monde"], ["12 000", "1 000 €"]),
    ("valeur en erreur (#N/A)", cellule("lignes", 1, "Valeur", "#N/A"), ["Indisponible", "valeur illisible"], ["1 000 €"]),
    ("quantité en erreur", cellule("lignes", 1, "Quantité", "#REF!"), ["Indisponible", "colonne Quantité"], []),
    ("ligne sans nom de contrat", cellule("lignes", 1, "Compte", ""), ["Indisponible", "valeur sans contrat"], ["1 000 €"]),
    ("ligne sans contrat et valeur en erreur", lambda v: (met(v, "lignes", 1, "Compte", ""), met(v, "lignes", 1, "Valeur", "#N/A")), ["Indisponible", "valeur sans contrat"], ["1 000 €"]),
    ("valeur tapée à la place de la formule", cellule("lignes", 1, "Valeur", "15000"), ["Valeur à contrôler"], []),
    ("valeur négative", lambda v: v["lignes"].append(["Contrat A", "Vendu en trop", "", "", "Actions", "Valeur relevé", "", fr(J), "0", "-5", "", "-500", "-500", "Relevé"]), ["Valeur négative"], []),
    ("plus-value sans argent investi : pas de 0 %", cellule("lignes", 1, "Investi", "-"), ["+1 000 € · –"], []),
    ("deux lignes du même nom", lambda v: v["lignes"].append(["Contrat B"] + v["lignes"][1][1:]), ["Ligne en double"], ["+8,0 % par an"]),
    ("MSCI World vide : pas de 0 €", lambda v: (met_calc(v, "Mêmes versements, valeur de l'ETF", ""), met_calc(v, "Rendement annualisé de l'ETF", "")), ["Comparaison MSCI World indisponible", "Écart –"], ["+12 000 €", "MSCI World : 0"]),
    ("cours du MSCI World ancien", lambda v: met_calc(v, "Date de clôture", serie(jour(9))), ["Cours du MSCI World ancien"], []),
    ("date du cours MSCI World absente", lambda v: met_calc(v, "Date de clôture", ""), ["Date du cours MSCI World inconnue"], ["Rien à signaler"]),
    ("rendement sans format pourcentage", lambda v: met_calc(v, "Mon rendement annualisé", "1,5"), ["Rendement global illisible"], ["150,0 %"]),
    ("impôts vides : pas de 0 €", lambda v: (met(v, "fisc", 1, "Impôts estimés", ""), met(v, "fisc", 1, "Net estimé", "#N/A")), ["Contrat A Impôts : – –"], ["NaN"]),
    ("total fiscal vide", cellule("fisc", 3, "Valeur", ""), ["Totaux à contrôler"], []),
    ("taux d'impôt de l'an dernier", cellule("fisc", 5, "Ouverture", f"Source fictive du 08/04/{J.year - 1}"), [f"Taux d'impôt de {J.year - 1}", f"à confirmer pour {J.year}"], []),
    ("vente totale : le gain reste, la perte n'est pas inventée", vendre, ["Tout vendu", "+1 000 €"], ["−100,0 %", "−10 000 €", "Courbe à contrôler"]),
    ("vente absente de Mouvements", lambda v: (vendre(v), v["mouv"].pop()), ["Courbe à contrôler", "Gain non affiché"], ["−11 000 €", "+1 000 €", "+8,0 %"]),
    ("versement le jour même : pas compté comme un gain", verse, ["+1 000 €", "1 achat programmé compté"], ["+1 110 €", "Courbe à contrôler"]),
    ("versement le jour même sans quantité : pas de fausse perte", lambda v: verse(v, "0,00", "110", "11000"), ["Achat programmé incomplet", "Gain non affiché"], ["+890 €", "−110 €"]),
    ("achat compté deux fois", deux_fois, ["Achat peut-être compté deux fois"], []),
    ("achat sans montant", cellule("mouv", 1, "Montant EUR", ""), ["Mouvement à compléter", "Gain non affiché"], ["+11 000 €"]),
    ("mouvement daté dans le futur", ajoute("mouv", fr(jour(-366)), "Fonds Fictif Monde", "Achat", "100", "1", "100"), ["mouvement daté dans le futur"], []),
    ("mouvement sans date", cellule("mouv", 1, "Date", ""), ["mouvement sans date"], ["+11 000 €"]),
    ("type de mouvement inconnu", ajoute("mouv", fr(jour(5)), "Fonds Fictif Monde", "Transfert", "100", "1", "100"), ["type « Transfert » non prévu"], []),
    ("mouvement vers une ligne inconnue", ajoute("mouv", fr(jour(5)), "Fonds Renommé", "Achat", "100", "1", "100"), ["Mouvement sans ligne"], []),
    ("mouvement plus récent que le relevé", ajoute("mouv", fr(jour(2)), "Fonds euros fictif", "Achat", "100", "100", "1"), ["plus récent que le relevé"], []),
    ("onglet Mouvements vidé", lambda v: v["mouv"].pop(1), ["Courbe indisponible"], ["Tout vendu"]),
    ("versement programmé sans date", cellule("dca", 1, "Prochaine échéance", ""), ["Versement programmé à vérifier", "Aucun achat programmé"], []),
    ("versement programmé dépassé", cellule("dca", 1, "Prochaine échéance", fr(jour(2))), ["échéance passée"], []),
    ("un seul achat programmé", lambda v: None, ["1 achat programmé"], ["1 achats", "programmés"]),
    ("deux achats programmés", lambda v: v["dca"].append(v["dca"][1][:]), ["2 achats programmés"], []),
    ("répartition incomplète : la part manquante est montrée", moitie, ["Non ventilé", "55,0 %"], ["Monde 91,7 %"]),
    ("frais d'un fonds inconnus", lambda v: v["cfg"].__setitem__("ter", {}), ["Estimation incomplète"], ["au plus haut"]),
    ("relevé sans contrôle", cellule("rel", 1, "Contrôle", ""), ["Relevé Contrat B non contrôlé"], ["Rien à signaler"]),
    ("relevé ancien", lambda v: (met(v, "rel", 1, "Date", fr(jour(200))), met(v, "lignes", 2, "Date relevé", fr(jour(200)))), ["Relevé Contrat B à renouveler"], ["Tout est à jour"]),
    ("contrat renommé", lambda v: (met(v, "lignes", 1, "Compte", "Contrat Z"), met(v, "fisc", 1, "Enveloppe", "Contrat Z")), ["« Contrat A » introuvable"], []),
    ("espace en trop dans un nom", cellule("lignes", 1, "Compte", "Contrat A "), ["Rien ne manque"], ["introuvable"]),
    ("colonne renommée", renomme("lignes", "Valeur", "Montant"), ["Indisponible", "colonne « Valeur » introuvable"], []),
    ("colonne en double", lambda v: [l.append(l[v["lignes"][0].index("Valeur")]) for l in v["lignes"]], ["Indisponible", "« Valeur » en double"], []),
    ("onglet lu jusqu'au bout de la plage", lambda v: v["mouv"].extend([v["mouv"][1]] * 1000), ["Onglet Mouvements trop long"], []),
]


def met_calc(v, nom, x):
    next(l for l in v["calc"] if l[0] == nom)[1] = x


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
    taper(CODE); pg.wait_for_selector("body:not(.ferme)"); pg.wait_for_selector("#chart path", state="attached")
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

    # Chiffres faux ou trompeurs
    LIRE = """() => ['p-accueil','p-contrats','p-analyse','p-alertes','wbody','elist','fees','feen','msci','net','netan','plan','flist','din']
      .map(i => {const e = document.getElementById(i).cloneNode(true); e.querySelectorAll('*').forEach(x => x.append(' ')); return e.textContent}).join(' | ')
      .replace(/[\\s\u00a0\u202f]+/g, ' ')"""
    def ouvrir(v, page=pg):
        page.evaluate("async v => {Appli.vider(); await Appli.ouvrir(v)}", v)
        if "••••" in page.inner_text("#total") or page.evaluate("document.querySelector('#hide').getAttribute('aria-label')") == "Afficher les montants":
            page.evaluate("document.querySelector('#hide').click()")
        t = ""
        for per in ("1J", "1M", "Max"):
            page.evaluate("p => {const b = document.querySelector(`#per [data-k='${p}']`); if (b) b.click()}", per)
            # Ouvre chaque contrat pour lire aussi son détail
            page.evaluate("""() => {for (const b of document.querySelectorAll('#perfs [aria-expanded=false]')) b.click()}""")
            t += page.evaluate(LIRE)
        for n in range(page.locator("#clist [data-c]").count()):
            page.evaluate("n => {document.querySelectorAll('#clist [data-c]')[n].click(); document.querySelector('#dlg').close()}", n)
            t += " | " + page.evaluate(LIRE)
        return t
    pg.set_viewport_size({"width": 390, "height": 844})
    temoin = ouvrir(copy.deepcopy(DONNEES))
    verifie("données saines : aucune fausse alerte", not any(x in temoin for x in ("NaN", "undefined", "non affiché", "contrôler", "à vérifier", "manquant", "illisible")))
    for nom, abime, voulus, interdits in CAS:
        v = copy.deepcopy(DONNEES); abime(v); n0 = len(erreurs)
        try:
            t = ouvrir(v)
        except Exception as e:
            verifie(f"{nom} (l'appli plante : {str(e).splitlines()[0]})", False); continue
        if voulus == ["Rien ne manque"]:
            voulus = ["12 000 €"]
        manque = [x for x in voulus if x not in t]; trop = [x for x in interdits + ["NaN", "undefined", "Infinity", "Invalid"] if x in t]
        verifie(nom + (f" (absent : {manque})" if manque else "") + (f" (présent : {trop})" if trop else ""), not manque and not trop and len(erreurs) == n0)
    # Le total et le gain ne couvrent pas les mêmes contrats : la ligne sous le gain nomme ceux qui manquent
    def sous_gain(v):
        ouvrir(v); r = []
        for per in ("1J", "1M", "6M", "1A", "Max"):
            pg.click(f"#per [data-k='{per}']"); r.append(texte("#sub"))
        return r
    pg.evaluate("location.hash = 'accueil'"); pg.wait_for_selector("#p-accueil:not([hidden])")
    v = copy.deepcopy(DONNEES)
    verifie("contrat hors du gain nommé, sur chaque période", all("hors versements" in t and "Hors Contrat B" in t for t in sous_gain(v)))
    haut = lambda: pg.evaluate("document.querySelector('#chart').getBoundingClientRect().top")
    y = haut(); b = pg.locator("#chart").bounding_box(); pg.mouse.move(b["x"] + 100, b["y"] + 40); pg.mouse.down(); pg.mouse.move(b["x"] + 150, b["y"] + 40)
    lu = texte("#sub"); y2 = haut(); pg.mouse.up(); pg.mouse.move(0, 0)
    verifie("doigt sur la courbe : elle ne bouge pas", "Hors" not in lu and abs(y2 - y) < .1)
    pg.screenshot(path=SORTIE / "9-hors-contrat.png")
    ajoute("lignes", "Contrat <i>C", "Autre relevé", "", "", "Fonds euros", "Valeur relevé", "", fr(jour(10)), "500", "", "", "500", "-", "Relevé")(v)
    verifie("deux contrats hors du gain, texte protégé", all("Hors Contrat B et Contrat <i>C" in t for t in sous_gain(v)))
    pg.set_viewport_size({"width": 320, "height": 844})
    verifie("deux contrats hors du gain, rien ne dépasse à 320 px", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    pg.screenshot(path=SORTIE / "10-hors-320.png"); pg.set_viewport_size({"width": 390, "height": 844})
    v = copy.deepcopy(DONNEES); v["lignes"].pop(2); v["rel"].pop(1)
    verifie("tous les contrats dans le gain : aucune mention", all("hors versements" in t and "Hors" not in t for t in sous_gain(v)))
    # L'écart entre onglets suit l'œil : masqué puis affiché, sans relire le fichier
    v = copy.deepcopy(DONNEES); met(v, "fisc", 3, "Valeur", "13234"); t = ouvrir(v)
    pg.evaluate("document.querySelector('#hide').click()"); m = pg.evaluate(LIRE)
    verifie("alerte d'écart masquée avec les montants", "Écart de 1 234 €" in t and "1 234" not in m and "Écart de ••••" in m)
    for i, abime in enumerate((sans_cours, lambda v: verse(v, "0,00", "110", "11000"), vendre), 6):
        v = copy.deepcopy(DONNEES); abime(v); ouvrir(v)
        for t in ("accueil", "alertes"):
            pg.evaluate("t => {location.hash = t}", t); pg.wait_for_selector(f"#p-{t}:not([hidden])")
            pg.screenshot(path=SORTIE / f"{i}-cas-{t}.png")
    pg.set_viewport_size({"width": 320, "height": 844}); v = copy.deepcopy(DONNEES); sans_cours(v); ouvrir(v)
    for t in ("contrats", "analyse", "alertes", "accueil"):
        pg.evaluate("t => {location.hash = t}", t); pg.wait_for_selector(f"#p-{t}:not([hidden])")
        verifie(f"cours manquant, rien ne dépasse à 320 px ({t})", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))

    # Changement d'année, appli laissée ouverte la nuit du 31 décembre
    c2 = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris")
    lectures = []
    def nuit(route):
        lectures.append(json.loads(route.request.post_data)["a"])
        route.fulfill(json={"s": "session", "d": "appareil", "t": "jeton", "existe": True, "r": "demande", "v": AN}, headers={"access-control-allow-origin": "*"})
    AN = donnees(dt.date(2026, 12, 31))
    c2.route(lambda u: not u.startswith("http://127.0.0.1"), nuit)
    p2 = c2.new_page(); p2.on("pageerror", lambda e: erreurs.append(f"erreur JavaScript : {e}"))
    p2.clock.install(time=dt.datetime(2026, 12, 31, 22, 50, tzinfo=dt.timezone.utc))
    p2.goto(url); p2.click("#env"); p2.fill("#mc", MAIL); p2.wait_for_selector("#pave")
    for c in CODE:
        p2.click(f"[data-n='{c}']")
    p2.wait_for_selector("body:not(.ferme)"); p2.click("#hide")
    verifie("31 décembre : l'échéance de janvier porte son année", "3 janvier 2027" in p2.evaluate(LIRE))
    p2.clock.fast_forward(11 * 60 * 1000); p2.wait_for_selector("#netan:not(:empty)", state="attached", timeout=5000)
    t = p2.evaluate(LIRE)
    verifie("minuit passé, appli ouverte : le fichier est relu", "donnees" in lectures)
    verifie("1er janvier : l'année du dernier cours est écrite", "31 décembre 2026" in t)
    verifie("1er janvier : taux d'impôt de l'an passé signalé", "Taux d'impôt de 2026" in t)
    nav.close()

print("\nCaptures :", SORTIE)
if erreurs:
    print("PROBLÈMES :", *erreurs, sep="\n- ")
sys.exit(bool(erreurs))
