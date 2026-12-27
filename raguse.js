// Portail Raguse — simulation et qualification. Tout se passe dans le navigateur :
// aucun envoi, aucun cookie, aucun stockage. La demande part seulement si le visiteur envoie le message préparé.
(function () {
  var MOBILE = "+33609712791", WHATSAPP = "https://wa.me/33609712791", EMAIL = "remi@lepacteimmo.com";
  function $(i) { return document.getElementById(i); }
  function el(t, a, h) { var e = document.createElement(t); for (var k in a || {}) { if (k === "text") e.textContent = a[k]; else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k] === true ? "" : a[k]); } (h || []).forEach(function (c) { if (c) e.appendChild(c); }); return e; }
  var tactile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia("(pointer:coarse)").matches, calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.documentElement.classList.add(tactile ? "tactile" : "ordi");
  function tag(v) { return (v || "").replace(/[^0-9A-Za-zÀ-ÿ _.\-]/g, "").slice(0, 40); }
  var qs = new URLSearchParams(location.search), origine = [tag(qs.get("src") || qs.get("utm_source")), tag(qs.get("c") || qs.get("utm_campaign"))].filter(Boolean).join(" / ");
  var nb = function (n) { return Math.round(n).toLocaleString("fr-FR").replace(/\s/g, "\u00a0"); };
  function eur(n) { return nb(n) + "\u00a0€"; }
  function dec(n, d) { return n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function ord(n) { return n === 1 ? "1er" : n + "e"; }

  /* --- Données du bien : fiche de présentation v5 (octobre 2026) --- */
  var PRIX = 840000, FRAIS = .07, NET0 = .037, NET1 = .086, LIBRE = 322;
  // Observatoire Crédit Logement/CSA, novembre 2026, hors assurance
  var TAUX = { 15: 3.44, 20: 3.69, 25: 3.72 };

  var L = {
    profil: { t: "Vous achetez en tant que", o: [["particulier", "Investisseur particulier"], ["sci", "SCI ou holding familiale"], ["fonciere", "Foncière, fonds, family office"], ["marchand", "Marchand de biens"], ["entreprise", "Entreprise pour ses locaux"], ["conseil", "Conseil d’un acquéreur"]] },
    projet: { t: "Que feriez-vous des 322 m² libres ?", o: [["louer", "Tout louer", "Un revenu complété par de nouveaux baux", "cour"], ["occuper", "Y installer mon activité", "Avec un loyer déjà en place à côté", "bureaux"], ["mixte", "En occuper une partie, louer le reste", "Bureaux, garage ou logement", "etage"], ["revendre", "Rénover, puis revendre", "De la valeur à créer", "sejour"], ["voir", "Je n’ai pas encore choisi", "La simulation peut vous y aider", "terrasse"]] },
    finance: { t: "Votre financement", o: [["fonds", "Fonds disponibles"], ["accord", "Accord de la banque"], ["cours", "Dossier en cours"], ["etude", "Pas encore étudié"]] },
    delai: { t: "Votre calendrier", o: [["0", "Dès que possible"], ["1", "D’ici 3 mois"], ["2", "Dans l’année"], ["3", "Je me renseigne"]] },
    decision: { t: "Qui décide de l’achat ?", o: [["seul", "Moi seul"], ["associes", "Mes associés et moi"], ["comite", "Un comité"], ["client", "Mon client"]] },
    types: { t: "Les biens qui vous intéressent", o: [["activite", "Locaux d’activité"], ["bureaux", "Bureaux"], ["commerce", "Murs de commerce"], ["immeuble", "Immeuble d’habitation"], ["mixte", "Ensemble mixte"], ["terrain", "Terrain à bâtir"]] }
  };
  var BUDGETS = [0, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 3000, 5000];
  function lib(k, v) { var r = L[k].o.filter(function (x) { return x[0] === String(v); })[0]; return r ? r[1] : ""; }
  var s = { types: [], secteurs: [], loue: null, apport: 30, travaux: 0, duree: 20, taux: TAUX[20], budget: 0, creneaux: [], format: "visite", fiscal: null };
  var etape = 0, FIN = 6, FONDS = [null, null, ["bureaux", "etage", "sejour", "terrasse"], null, ["sejour"], null, ["cour"]], CARTES = [null, "quartier", null, null, null, "marseille", null], simule = false;

  function calcul(x) {
    x = x || s; var loue = x.loue == null ? 0 : x.loue, total = PRIX * (1 + FRAIS) + x.travaux, apport = total * x.apport / 100, pret = total - apport, n = x.duree * 12, i = x.taux / 1200;
    var rend = NET0 + (NET1 - NET0) * loue / LIBRE, men = pret < 1 ? 0 : pret * i / (1 - Math.pow(1 + i, -n)), rev = PRIX * rend / 12;
    return { total: total, apport: apport, pret: pret, rendement: rend * 100, mensualite: men, revenu: rev, solde: rev - men, part: (390 + loue) / (390 + LIBRE) };
  }

  // Traitement fiscal des travaux : CGI art. 39 et 31, BOI-BIC-AMT-10-40 et BOI-RFPI-BASE-20-30-20
  var AMORT = 15, REGIMES = [["is", "Société à l’IS"], ["foncier", "Revenus fonciers"]];
  function fisc() {
    if (s.profil === "marchand") return "Chez un marchand de biens, le bien est en stock : les travaux s’ajoutent au prix de revient et ne s’amortissent pas.";
    if (s.fiscal === "is") return "Travaux amortissables. Sur 15 ans, par exemple : environ " + eur(Math.round(s.travaux / AMORT / 10) * 10) + " par an déduits du résultat imposable. Le bâti s’amortit aussi, hors terrain.";
    if (s.fiscal === "foncier") return "Au régime réel, l’entretien et les réparations se déduisent des loyers, comme les améliorations du logement. Celles des locaux professionnels ne se déduisent pas, sauf amiante et accessibilité.";
    return "Selon votre régime, vos travaux peuvent être amortis ou déduits. Choisissez pour voir l’effet.";
  }

  /* --- Composants --- */
  function choix(k, o) {
    o = o || {}; var f = el("fieldset"), g = el("div", { "class": "choix " + (o.c || "") });
    f.appendChild(el("legend", { text: L[k].t, "class": o.muet ? "cache" : null }));
    L[k].o.forEach(function (x) {
      var i = el("input", { type: o.multi ? "checkbox" : "radio", name: k, value: x[0] }); i.checked = o.multi ? s[k].indexOf(x[0]) >= 0 : String(s[k]) === x[0];
      i.addEventListener("change", function () { if (o.multi) { s[k] = s[k].filter(function (y) { return y !== x[0]; }); if (i.checked) s[k].push(x[0]); } else { if (k === "projet" && s.projet !== x[0]) s.loue = null; s[k] = x[0]; } signaler(); });
      if (o.auto) i.addEventListener("click", function (e) { if (e.detail > 0) { var ici = etape; setTimeout(function () { if (etape === ici) aller(etape + 1); }, 300); } });
      g.appendChild(el("label", { "class": x[3] ? "vign" : null }, [i, x[3] ? el("img", { src: "vignette-" + x[3] + ".webp", alt: "", width: 58, height: 58 }) : null, el("span", { text: x[1] }, [x[2] ? el("small", { text: x[2] }) : null])]));
    });
    f.appendChild(g); return f;
  }
  function regle(id, sortie, dit, maj) { // curseur
    var r = $(id); function m() { $(sortie).textContent = dit(+r.value); r.setAttribute("aria-valuetext", dit(+r.value)); r.style.setProperty("--p", (r.value - r.min) / (r.max - r.min) * 100 + "%"); }
    r.addEventListener("input", function () { maj(+r.value); m(); }); m(); return m;
  }
  function segments(boite, nom, o, val, maj) { o.forEach(function (x) { var i = el("input", { type: "radio", name: nom, value: x[0] }); i.checked = String(val()) === String(x[0]); i.addEventListener("change", function () { maj(x[0]); }); boite.appendChild(el("label", {}, [i, el("span", { text: x[1] })])); }); }
  // Un chiffre qui glisse vers sa nouvelle valeur
  var glisse = {}, tourne = false;
  function chiffre(id, v, f) { var g = glisse[id] || (glisse[id] = { c: 0 }); g.v = v; g.f = f; if (calme) g.c = v; if (!tourne) { tourne = true; requestAnimationFrame(pas); } }
  function pas() { var reste = false; for (var id in glisse) { var g = glisse[id], e = $(id); if (!e) { delete glisse[id]; continue; } var d = g.v - g.c; g.c = Math.abs(d) < Math.max(.0005, Math.abs(g.v) * .0008) ? g.v : g.c + d * .2; if (g.c !== g.v) reste = true; g.f(e, g.c); } if (reste) requestAnimationFrame(pas); else tourne = false; }
  function euros10(n) { return eur(Math.round(n / 10) * 10); }

  /* --- Écrans --- */
  var volet = "bien", plan = "quartier", vuAcces = false, minuterie = 0;
  function voir(v) { // volet de l'accueil : la photo du bien ou la carte des accès
    volet = v; if (v === "acces") vuAcces = true;
    document.querySelectorAll("input[name=volet]").forEach(function (i) { i.checked = i.value === v; });
    ["bien", "acces"].forEach(function (k) { var e = $("v-" + k); e.classList.toggle("on", k === v); e.inert = k !== v; });
    document.querySelectorAll("[data-plan]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.plan === plan); }); signaler();
  }
  function accueil() {
    vue.appendChild($("t-accueil").content.cloneNode(true));
    segments($("volets"), "volet", [["bien", "Le bien"], ["acces", "Les accès"]], function () { return volet; }, function (v) { clearTimeout(minuterie); if (v === "acces") plan = plan === "tous" ? "quartier" : "tous"; voir(v); });
    $("acces").addEventListener("click", function (e) { var b = e.target.closest("[data-plan]"); if (!b) return; clearTimeout(minuterie); plan = plan === b.dataset.plan ? "tous" : b.dataset.plan; voir("acces"); });
    voir(volet); // Une fois : la photo, puis les accès à pied, puis les autoroutes. Le moindre appui arrête l'enchaînement.
    if (!vuAcces && !calme) minuterie = setTimeout(function () { if (etape !== 0 || dlg.open) return; plan = "quartier"; voir("acces"); minuterie = setTimeout(function () { if (etape === 0 && !dlg.open) { plan = "tous"; voir("acces"); } }, 6500); }, 5200);
    $("tester").addEventListener("click", function () { aller(1); }); $("direct").addEventListener("click", function () { aller(FIN); });
  }
  function simulateur() {
    vue.appendChild($("t-simu").content.cloneNode(true));
    var cible = s.loue == null ? { louer: LIBRE, mixte: 154, occuper: 0, revendre: 0, voir: 0 }[s.projet || "voir"] : s.loue, neuf = s.loue == null; s.loue = neuf ? 0 : cible; simule = true;
    $("r-loue").value = s.loue; $("r-apport").value = s.apport; $("r-travaux").value = s.travaux;
    var m1 = regle("r-loue", "v-loue", function (v) { return v ? nb(v) + "\u00a0m² sur 322" : "aucune"; }, function (v) { s.loue = v; anim = null; montre(); });
    regle("r-apport", "v-apport", function (v) { return v === 100 ? "sans emprunt" : v + "\u00a0%, soit " + eur(Math.round(calcul({ loue: 0, apport: v, travaux: s.travaux, duree: 20, taux: 3 }).apport / 1000) * 1000); }, function (v) { s.apport = v; montre(); });
    var m2 = regle("r-travaux", "v-travaux", function (v) { return v === 0 ? "aucune" : eur(v); }, function (v) { s.travaux = v; $("r-apport").dispatchEvent(new Event("input")); impot(); });
    function impot() { $("fisc").hidden = !s.travaux; $("regimes").hidden = s.profil === "marchand"; $("v-fisc").textContent = fisc(); }
    segments($("regimes"), "fiscal", REGIMES, function () { return s.fiscal; }, function (v) { s.fiscal = v; impot(); }); impot();
    segments($("durees"), "duree", [[15, "15 ans"], [20, "20 ans"], [25, "25 ans"]], function () { return s.duree; }, function (v) { s.duree = v; s.taux = TAUX[v]; montre(); });
    [["t-moins", -.1], ["t-plus", .1]].forEach(function (x) { $(x[0]).addEventListener("click", function () { s.taux = Math.round(Math.min(8, Math.max(1, s.taux + x[1])) * 100) / 100; montre(); }); });
    var anim = null; montre(); requestAnimationFrame(function () { if (etape === 3) graphe(calcul()); });
    if (neuf && cible > 0) { if (calme) { s.loue = cible; $("r-loue").value = cible; m1(); montre(); } else { var d = performance.now() + 900; anim = function (t) { if (!anim || etape !== 3) return; var x = Math.min(1, Math.max(0, (t - d) / 1500)); x = 1 - Math.pow(1 - x, 3); $("r-loue").value = cible * x; s.loue = +$("r-loue").value; m1(); montre(); if (x < 1) requestAnimationFrame(anim); else anim = null; }; requestAnimationFrame(anim); } }
    function montre() {
      var c = calcul(), M = Math.max(c.revenu, c.mensualite, 1);
      chiffre("o-rend", c.rendement, function (e, v) { e.textContent = (s.loue > 0 ? "≈\u00a0" : "") + dec(v, 1) + "\u00a0%"; });
      chiffre("o-solde", c.solde, function (e, v) { var a = Math.round(v / 10) * 10; e.textContent = (a > 0 ? "+\u00a0" : a < 0 ? "−\u00a0" : "") + eur(Math.abs(a)); e.className = a < 0 ? "moins" : "plus"; });
      chiffre("o-rev", c.revenu, function (e, v) { e.textContent = euros10(v) + " par mois"; }); chiffre("o-men", c.mensualite, function (e, v) { e.textContent = v < 5 ? "sans emprunt" : euros10(v) + " par mois"; });
      chiffre("b-rev", c.revenu / M, function (e, v) { e.style.transform = "scaleX(" + v + ")"; }); chiffre("b-men", c.mensualite / M, function (e, v) { e.style.transform = "scaleX(" + v + ")"; });
      $("v-taux").textContent = dec(s.taux, 2) + "\u00a0%"; graphe(c); signaler();
    }
  }
  function ailleurs() {
    vue.appendChild(el("h1", { text: "Et si un autre bien vous convenait mieux ?" })); vue.appendChild(el("p", { "class": "chapo", text: "Facultatif. Rémi vous préviendra si vous le souhaitez." }));
    vue.appendChild(choix("types", { multi: true, c: "c2 serre" }));
    var f = el("fieldset"), g = el("div", { "class": "choix c4" }); f.appendChild(el("legend", { text: "Vos secteurs" }));
    function un(v, t, c) { var i = el("input", { type: "checkbox", name: "secteurs", value: v }); i.checked = s.secteurs.indexOf(v) >= 0;
      i.addEventListener("change", function () { s.secteurs = s.secteurs.filter(function (x) { return x !== v && !(i.checked && (v === "tout" ? typeof x === "number" : typeof v === "number" && x === "tout")); }); if (i.checked) s.secteurs.push(v); document.querySelectorAll("input[name=secteurs]").forEach(function (j) { j.checked = s.secteurs.indexOf(isNaN(j.value) ? j.value : +j.value) >= 0; }); signaler(); });
      g.appendChild(el("label", { "class": c || null }, [i, el("span", { text: t })])); }
    un("tout", "Tout Marseille", "large"); un("aix", "Pays d’Aix", "large"); for (var n = 1; n <= 16; n++) un(n, ord(n)); f.appendChild(g); vue.appendChild(f);
    var r = el("input", { type: "range", id: "r-budget", min: 0, max: BUDGETS.length - 1, step: 1 }); r.value = s.budget; vue.appendChild(el("div", { "class": "reglage" }, [el("label", { "for": "r-budget" }, [el("span", { text: "Votre budget total, tout compris" }), el("output", { id: "v-budget", "for": "r-budget" })]), r]));
    regle("r-budget", "v-budget", budget, function (v) { s.budget = v; signaler(); });
  }
  function budget(v) { return v === 0 ? "à préciser" : (v === BUDGETS.length - 1 ? "plus de " : "") + eur(BUDGETS[v] * 1000); }
  var ECRANS = [accueil,
    function () { vue.appendChild(el("h1", { text: L.profil.t })); vue.appendChild(choix("profil", { auto: true, c: "c2", muet: true })); },
    function () { vue.appendChild(el("h1", { text: L.projet.t })); vue.appendChild(choix("projet", { auto: true, muet: true })); },
    simulateur,
    function () { vue.appendChild(el("h1", { text: "Où en est votre achat ?" })); ["finance", "delai", "decision"].forEach(function (k) { vue.appendChild(choix(k, { c: "c2 serre" })); }); },
    ailleurs, finir];
  function repondu() { return [true, s.profil, s.projet, true, s.finance || s.delai || s.decision, s.types.length || s.secteurs.length || s.budget, true][etape]; }

  /* --- Navigation --- */
  var vue = $("vue"), pan = $("panneau"), dlg = $("bien");
  function aller(n, sansHisto) {
    var sens = n >= etape ? 1 : -1; etape = Math.max(0, Math.min(FIN, n)); if (!sansHisto) history.pushState({ e: etape }, "");
    vue.textContent = ""; vue.classList.remove("entre"); void vue.offsetWidth; vue.style.setProperty("--sens", sens * 26 + "px"); vue.classList.add("entre");
    pan.classList.toggle("nu", etape === 0); pan.classList.toggle("feuille", etape === FIN); pan.classList.toggle("haut", etape === 4); pan.classList.toggle("place", etape === 5); $("pas").hidden = etape === 0 || etape === FIN; $("avance").hidden = etape === 0;
    glisse = {}; ECRANS[etape]();
    [].forEach.call($("avance").children, function (i, k) { i.classList.toggle("on", k < etape); }); $("avance").setAttribute("aria-valuenow", Math.min(5, etape));
    $("parcours").scrollTop = 0; if (n !== 0 || !sansHisto) vue.focus({ preventScroll: true }); signaler();
  }
  $("suite").addEventListener("click", function () { aller(etape + 1); }); $("retour").addEventListener("click", function () { history.back(); });
  $("parcours").addEventListener("submit", function (e) { e.preventDefault(); if (etape > 0 && etape < FIN) aller(etape + 1); });
  function ouvrir() { if (!dlg.showModal) { dlg.setAttribute("open", ""); return; } history.pushState({ e: etape, b: 1 }, ""); $("b-tester").textContent = etape === 0 ? "Tester mon projet" : "Revenir à mon projet"; dlg.showModal(); dlg.querySelector(".b-corps").scrollTop = 0; signaler(); }
  document.addEventListener("click", function (e) { if (e.target.closest("[data-bien]")) ouvrir(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) fermer(); }); dlg.addEventListener("cancel", function (e) { e.preventDefault(); fermer(); }); $("fermer").addEventListener("click", fermer);
  var suite = null; function fermer(apres) { suite = typeof apres === "function" ? apres : null; if (dlg.showModal) history.back(); else dlg.removeAttribute("open"); }
  $("b-tester").addEventListener("click", function () { var v = etape === 0 ? 1 : null; fermer(function () { if (v) aller(v); }); });
  addEventListener("popstate", function (e) { if (dlg.open) { dlg.close(); signaler(); if (suite) { var f = suite; suite = null; f(); } return; } if (e.state && e.state.b) { history.back(); return; } aller(e.state && e.state.e || 0, true); });
  function signaler() {
    var b = $("suite"), r = repondu(); b.textContent = etape === 3 ? "Garder cette simulation" : r ? (etape === 5 ? "Voir mon projet" : "Continuer") : "Passer"; b.classList.toggle("passe", !r);
    var acc = etape === 0 && volet === "acces"; $("scene").className = $("scene").className.replace(/ ?(en-carte|en-graphe|en-fond)\b/g, "") + (acc || CARTES[etape] ? " en-carte" : etape === 3 ? " en-graphe" : " en-fond"); fonds(etape === 0 ? ["cour"] : FONDS[etape]);
    window.portailEtat = { carte: acc ? plan : CARTES[etape], secteurs: s.secteurs.filter(function (x) { return x !== "aix"; }) }; document.dispatchEvent(new CustomEvent("portail:etat", { detail: window.portailEtat }));
  }

  document.addEventListener("portail:secteur", function (e) { if (etape !== 5) return; var i = document.querySelector('input[name=secteurs][value="' + e.detail + '"]'); if (i) i.click(); });

  /* --- Fonds photo --- */
  var serie = "", rang = 0, defile = 0;
  function fonds(L) { var k = (L || []).join(); if (k === serie) return; serie = k; clearInterval(defile); if (!L) return; rang = 0; photo(L[0]); if (L.length > 1 && !calme) defile = setInterval(function () { rang = (rang + 1) % L.length; photo(L[rang]); }, 3200); }
  function photo(n) {
    var F = $("fonds"), i = $("f-" + n);
    if (!i) { i = el("img", { id: "f-" + n, src: "fond-" + n + "-p.webp", alt: "" }); F.appendChild(el("picture", {}, [el("source", { media: "(min-width:900px)", srcset: "fond-" + n + "-l.webp" }), i])); }
    var montrer = function () { F.querySelectorAll("img").forEach(function (x) { x.classList.toggle("on", x === i); }); };
    if (i.decode) i.decode().then(montrer, montrer); else montrer();
  }

  /* --- Graphique : ce que devient l'emprunt, année après année --- */
  function graphe(c) {
    var B = $("graphe"), W = B.clientWidth, H = B.clientHeight, p = pan.getBoundingClientRect(), large = innerWidth >= 900, X0 = large ? 70 : 20, X1 = large ? p.left - 70 : W - 20, Y0 = large ? 190 : 112, Y1 = large ? H - 110 : p.top + 18; if (Y1 - Y0 < 60) Y1 = Y0 + 60;
    var N = s.duree, i = s.taux / 1200, D = [], reste = c.pret, a; D.push(reste); for (a = 1; a <= N; a++) { for (var m = 0; m < 12; m++) reste -= c.mensualite - reste * i; D.push(Math.max(0, reste)); }
    var emprunt = c.pret > 1, S = emprunt ? D.map(function (r) { return c.pret - r; }) : D.map(function (r, k) { return c.revenu * 12 * k; }), M = Math.max.apply(null, S) || 1;
    var x = function (k) { return X0 + (X1 - X0) * k / N; }, y = function (v) { return Y1 - 22 - (Y1 - 22 - Y0) * v / M; };
    var ligne = function (T) { return T.map(function (v, k) { return (k ? "L" : "M") + x(k).toFixed(1) + " " + y(v).toFixed(1); }).join(""); };
    var mi = Math.round(N / 2), t = function (X, Y, txt, cl, an) { return '<text x="' + X.toFixed(1) + '" y="' + Y.toFixed(1) + '" class="' + (cl || "") + '" text-anchor="' + (an || "start") + '">' + txt + "</text>"; }, mil = function (v) { return eur(Math.round(v / 1000) * 1000); };
    var g = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cdbe8" stop-opacity=".55"/><stop offset="1" stop-color="#5cdbe8" stop-opacity=".04"/></linearGradient></defs>';
    for (a = 0; a <= N; a += 5) g += '<line x1="' + x(a) + '" x2="' + x(a) + '" y1="' + Y0 + '" y2="' + (Y1 - 22) + '" class="gl"/>' + t(x(a), Y1 - 4, a ? a + " ans" : "Achat", "ax", a === 0 ? "start" : a === N ? "end" : "middle");
    g += '<path d="' + ligne(S) + "L" + x(N) + " " + (Y1 - 22) + "L" + X0 + " " + (Y1 - 22) + 'Z" fill="url(#gr)"/><path d="' + ligne(S) + '" class="cl"/>';
    if (emprunt) g += '<path d="' + ligne(D) + '" class="cd"/>';
    g += '<circle cx="' + x(mi) + '" cy="' + y(S[mi]) + '" r="6" class="pt"/>' + t(X0, Y0 - (large ? 34 : 24), emprunt ? "Capital remboursé" : "Revenu net cumulé, à loyers constants", "ti") + t(x(mi) + 13, y(S[mi]) + 17, mil(S[mi]) + " après " + mi + " ans", "va") + (emprunt ? t(X0, Y0 - (large ? 12 : 7), "En pointillé : ce qu’il reste à rembourser", "le") : "");
    B.innerHTML = g + "</svg>";
  }
  addEventListener("resize", function () { if (etape === 3) graphe(calcul()); });

  /* --- Résultat --- */
  function listeSecteurs() { return s.secteurs.slice().sort(function (a, b) { return (typeof a === "number" ? a : 50) - (typeof b === "number" ? b : 50); }).map(function (x) { return typeof x === "number" ? ord(x) : { tout: "tout Marseille", aix: "Pays d’Aix" }[x]; }).join(", "); }
  function solde(c) { var a = Math.round(c.solde / 10) * 10; return (a > 0 ? "+\u00a0" : a < 0 ? "−\u00a0" : "") + eur(Math.abs(a)); }
  function rdt(c) { return (s.loue > 0 ? "≈\u00a0" : "") + dec(c.rendement, 1) + "\u00a0%"; }
  function lignes() {
    var r = [], c = calcul(); function a(n, t, e) { if (t) r.push([n, t, e]); }
    a("Profil", lib("profil", s.profil), 1); a("Projet", lib("projet", s.projet), 2);
    if (simule) { a("Location", s.loue ? nb(s.loue) + "\u00a0m² libres mis en location sur 322" : "aucune surface libre mise en location", 3); a("Apport", s.apport === 100 ? "sans emprunt, " + eur(Math.round(c.apport / 1000) * 1000) : s.apport + "\u00a0%, soit " + eur(Math.round(c.apport / 1000) * 1000), 3); if (s.apport < 100) a("Prêt", s.duree + " ans à " + dec(s.taux, 2) + "\u00a0%", 3); a("Travaux", s.travaux ? eur(s.travaux) : "aucune enveloppe", 3); if (s.travaux && s.fiscal) a("Fiscalité", s.fiscal === "is" ? "société à l’IS" : "revenus fonciers", 3); }
    a("Financement", lib("finance", s.finance), 4); a("Calendrier", lib("delai", s.delai), 4); a("Décision", lib("decision", s.decision), 4);
    a("Autres biens", s.types.map(function (x) { return lib("types", x); }).join(", "), 5); a("Secteurs", listeSecteurs(), 5); if (s.budget) a("Budget", budget(s.budget), 5);
    return r;
  }
  function savoir() { // points du dossier qui comptent pour ce projet
    var r = [], p = s.projet;
    if (p === "occuper" || p === "mixte" || s.profil === "entreprise") r.push(["Votre activité", "Le bail en place interdit toute activité liée à l’automobile dans les autres locaux."]);
    if (p === "louer" || p === "voir" || !p) r.push(["Vos futurs locataires", "Le bail en place interdit de louer les autres locaux à une activité liée à l’automobile."]);
    if (p === "revendre") r.push(["Le bail en place", "Il se poursuit par tacite prolongation : la partie louée se revend occupée."]);
    r.push(["Le logement", "Classé F, avec une rénovation énergétique et une mise en sécurité électrique à prévoir."]);
    if (simule && !s.travaux) r.push(["Les travaux", "Votre simulation n’en compte pas encore. La fiche du bien liste ceux qui sont à prévoir. Selon votre régime fiscal, ils peuvent être amortis ou déduits."]);
    if (simule && s.travaux) r.push(["Vos travaux et l’impôt", fisc().replace(" Choisissez pour voir l’effet.", "") + " À valider avec votre expert-comptable."]);
    return r;
  }
  var FERIES = ["1-1", "1-5", "8-5", "14-7", "15-8", "1-11", "11-11", "25-12", "29-3-2027", "6-5-2027", "17-5-2027"];
  function jours() { var r = [], d = new Date(); d.setHours(12, 0, 0, 0); while (r.length < 5) { d.setDate(d.getDate() + 1); var k = d.getDate() + "-" + (d.getMonth() + 1); if (d.getDay() % 6 && FERIES.indexOf(k) < 0 && FERIES.indexOf(k + "-" + d.getFullYear()) < 0) r.push(new Date(d)); } return r.slice(1).concat(r.slice(0, 0)); }
  var CH = ["nom", "prenom", "tel", "email", "societe", "note"], garde = {}, coche = { dossier: true, alerte: false };
  function finir() {
    vue.appendChild($("t-fin").content.cloneNode(true)); var c = calcul(), l = lignes();
    $("titre").textContent = simule ? "Votre projet à Raguse" : "Demandez le dossier Raguse";
    $("verdict").textContent = simule ? (c.solde >= 0 ? "Dans votre scénario, le revenu net couvre la mensualité du prêt." : "Dans votre scénario, le revenu net ne couvre pas toute la mensualité du prêt.") : "Rémi vous envoie le dossier et répond à vos questions.";
    if (simule && s.apport === 100) $("verdict").textContent = "Dans votre scénario, vous achetez sans emprunt.";
    if (simule) [["Rendement net", rdt(c)], ["Solde par mois, avant impôt", solde(c)], ["Budget total, frais et travaux compris", "≈\u00a0" + eur(Math.round(c.total / 1000) * 1000)], [s.apport === 100 ? "Apport" : "Mensualité, hors assurance", s.apport === 100 ? eur(Math.round(c.apport / 1000) * 1000) : euros10(c.mensualite)]].forEach(function (x) { $("cartes").appendChild(el("div", {}, [el("span", { text: x[0] }), el("b", { text: x[1] })])); });
    else { $("cartes").remove(); var b = el("button", { type: "button", "class": "lien", text: "Tester mon projet d’abord" }); b.addEventListener("click", function () { aller(1); }); $("verdict").after(b); }
    if (simule || s.projet) savoir().forEach(function (x) { $("savoir").appendChild(el("li", {}, [el("b", { text: x[0] }), el("span", { text: x[1] })])); }); else $("savoir").remove();
    if (l.length) l.forEach(function (x) { var b = el("button", { type: "button", text: "Modifier", "aria-label": "Modifier : " + x[0] }); b.addEventListener("click", function () { aller(x[2]); }); $("fiche").appendChild(el("div", {}, [el("dt", { text: x[0] }), el("dd", { text: x[1] }), b])); }); else $("s-fiche").remove();
    segments($("format"), "format", [["visite", "Une visite"], ["appel", "Un appel"]], function () { return s.format; }, function (v) { s.format = v; liens(); });
    jours().forEach(function (d) { var t = d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); t = t.charAt(0).toUpperCase() + t.slice(1); var li = el("div", { "class": "jour" }, [el("span", { text: t })]);
      [["matin", "Matin"], ["après-midi", "Après-midi"]].forEach(function (m) { var v = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " " + m[0], i = el("input", { type: "checkbox", name: "creneau", value: v, "aria-label": v }); i.checked = s.creneaux.indexOf(v) >= 0; i.addEventListener("change", function () { s.creneaux = s.creneaux.filter(function (y) { return y !== v; }); if (i.checked) s.creneaux.push(v); limite(); liens(); }); li.appendChild(el("label", {}, [i, el("span", { text: m[1] })])); }); $("creneaux").appendChild(li); });
    function limite() { document.querySelectorAll("input[name=creneau]").forEach(function (i) { i.disabled = s.creneaux.length >= 3 && !i.checked; }); } limite();
    CH.forEach(function (k) { $(k).value = garde[k] || ""; $(k).addEventListener("input", function () { garde[k] = $(k).value; if (!$("err").hidden) verifier(); liens(); }); });
    ["dossier", "alerte"].forEach(function (k) { $(k).checked = coche[k]; $(k).addEventListener("change", function () { coche[k] = $(k).checked; liens(); }); });
    vue.querySelectorAll("[data-send]").forEach(function (a) { a.addEventListener("click", envoyer); });
    $("copier").addEventListener("click", function () { if (!verifier(true)) return; navigator.clipboard.writeText(message()).then(function () { dire("Demande copiée. Collez-la dans un message à remi@lepacteimmo.com."); }, function () { dire("La copie n’a pas fonctionné. Utilisez plutôt WhatsApp ou l’envoi direct."); }); });
    liens();
  }

  /* --- Envoi --- */
  function val(k) { return (garde[k] || "").trim(); }
  var REGLES = [["prenom", "votre prénom", function (v) { return v; }], ["nom", "votre nom", function (v) { return v; }], ["tel", "un numéro de téléphone valide", function (v) { return v.replace(/\D/g, "").length >= 9; }], ["email", "une adresse e-mail valide", function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }]];
  function verifier(viser) {
    var m = REGLES.filter(function (r) { var ko = !r[2](val(r[0])); if (ko) $(r[0]).setAttribute("aria-invalid", "true"); else $(r[0]).removeAttribute("aria-invalid"); return ko; }), t = m.map(function (r) { return r[1]; }); $("err").hidden = !m.length;
    if (m.length) { $("err").textContent = "Il manque " + (t.length > 1 ? t.slice(0, -1).join(", ") + " et " + t[t.length - 1] : t[0]) + "."; if (viser) $(m[0][0]).focus(); } return !m.length;
  }
  function dire(t) { $("sent").textContent = t; $("sent").hidden = false; }
  function deux(n) { return (n < 10 ? "0" : "") + n; }
  function message() {
    var d = new Date(), c = calcul(), r = ["Bonjour Rémi, le bien Raguse m’intéresse. Pouvez-vous me rappeler ?", "", "Nom : " + val("prenom") + " " + val("nom")];
    if (val("societe")) r.push("Société : " + val("societe")); r.push("Téléphone : " + val("tel"), "E-mail : " + val("email"));
    if (s.creneaux.length) r.push("", (s.format === "appel" ? "Appel" : "Visite") + " : " + s.creneaux.join(", ") + ".");
    var l = lignes(); if (l.length) { r.push(""); l.forEach(function (x) { r.push(x[0] + " : " + x[1]); }); }
    if (simule) r.push("Simulation : rendement net " + rdt(c) + ", solde " + solde(c) + " par mois avant impôt, budget total ≈ " + eur(Math.round(c.total / 1000) * 1000));
    if (val("note")) r.push("", "Précisions : " + val("note"));
    var w = []; if (coche.dossier) w.push("Je souhaite recevoir le dossier Raguse."); if (coche.alerte) w.push("Je souhaite être prévenu si un autre bien correspond."); if (w.length) r = r.concat([""], w);
    r.push("", (origine ? "Origine : " + origine + ". " : "") + "Demande du " + deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + "/" + d.getFullYear() + " à " + deux(d.getHours()) + " h " + deux(d.getMinutes()) + ".");
    return r.join("\n").replace(/\u00a0/g, " ");
  }
  function canal(a) { var k = a.getAttribute("data-send"); return k === "rappel" ? (tactile ? "sms" : "mail") : k; }
  function liens() { var t = message(), e = encodeURIComponent; vue.querySelectorAll("[data-send]").forEach(function (a) { var k = canal(a); a.href = k === "sms" ? "sms:" + MOBILE + "?&body=" + e(t) : k === "whatsapp" ? WHATSAPP + "?text=" + e(t) : "mailto:" + EMAIL + "?subject=" + e("Raguse" + (val("nom") ? " : " + val("prenom") + " " + val("nom") : "")) + "&body=" + e(t.replace(/\n/g, "\r\n")); }); }
  function envoyer(e) { $("sent").hidden = true; if (!verifier(true)) { e.preventDefault(); return; } liens(); var k = canal(e.currentTarget); dire("Dernière étape : envoyez le message ouvert dans " + (k === "whatsapp" ? "WhatsApp" : k === "sms" ? "votre application SMS" : "votre messagerie") + "."); }

  window.portailRafraichir = signaler; window.portailCalcul = calcul;
  history.replaceState({ e: 0 }, ""); aller(0, true);
})();
