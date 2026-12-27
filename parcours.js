// Portail investisseurs — parcours de qualification. Tout se passe dans le navigateur :
// aucun appel réseau, aucun cookie, aucun stockage. La fiche part seulement si le visiteur envoie le message préparé.
(function () {
  var MOBILE = "+33609712791", WHATSAPP = "https://wa.me/33609712791", EMAIL = "remi@lepacteimmo.com";
  function $(i) { return document.getElementById(i); }
  function el(t, a, h) { var e = document.createElement(t); for (var k in a || {}) { if (k === "text") e.textContent = a[k]; else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k] === true ? "" : a[k]); } (h || []).forEach(function (c) { if (c) e.appendChild(c); }); return e; }
  var tactile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia("(pointer:coarse)").matches;
  var racine = document.documentElement; racine.classList.add(tactile ? "tactile" : "ordi");
  function tag(v) { return (v || "").replace(/[^0-9A-Za-zÀ-ÿ _.\-]/g, "").slice(0, 40); }
  var qs = new URLSearchParams(location.search), campagne = tag(qs.get("c") || qs.get("utm_campaign"));
  var origine = [tag(qs.get("src") || qs.get("utm_source")), campagne].filter(Boolean).join(" / ");

  var BUDGETS = [150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 3000, 5000];
  var fmt = function (n) { return n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0"); };
  function euros(k, plus) { return (plus && k === 5000 ? "Plus de " : "") + fmt(k * 1000) + "\u00a0€"; }
  function ord(n) { return n === 1 ? "1er" : n + "e"; }

  var L = {
    profil: { t: "Vous achetez en tant que", o: [["particulier", "Investisseur particulier"], ["sci", "SCI ou holding familiale"], ["fonciere", "Foncière, fonds, family office"], ["marchand", "Marchand de biens"], ["entreprise", "Entreprise pour ses locaux"], ["conseil", "Conseil d’un acquéreur"]] },
    objectif: { t: "Que doit vous apporter ce bien ?", o: [["revenu", "Un revenu régulier"], ["valoriser", "De la valeur à créer, puis à conserver"], ["revendre", "Une revente après travaux"], ["occuper", "Mes propres locaux"], ["mixte", "Mes locaux, et un loyer en plus"]] },
    types: { t: "Quels biens étudiez-vous ?", o: [["activite", "Locaux d’activité"], ["bureaux", "Bureaux"], ["commerce", "Murs de commerce"], ["immeuble", "Immeuble d’habitation"], ["mixte", "Ensemble mixte"], ["terrain", "Terrain à bâtir"]] },
    finance: { t: "Où en est le financement ?", o: [["fonds", "Fonds disponibles"], ["accord", "Accord de la banque"], ["cours", "Dossier en cours"], ["etude", "Pas encore étudié"]] },
    apport: { t: "Votre part d’apport", o: [["10", "Moins de 20 %"], ["30", "De 20 à 40 %"], ["60", "Plus de 40 %"], ["100", "Sans emprunt"]] },
    occupation: { t: "Le bien doit être", o: [["loue", "Déjà loué"], ["libre", "Libre"], ["partie", "En partie loué"], ["indifferent", "Peu importe"]] },
    parking: { t: "Le stationnement", o: [["oui", "Indispensable"], ["utile", "Utile"], ["non", "Pas nécessaire"]] },
    travaux: { t: "Quels travaux acceptez-vous ?", o: [["0", "Aucun"], ["1", "Un rafraîchissement"], ["2", "Une rénovation complète"], ["3", "Une restructuration ou une division"]] },
    duree: { t: "Vous pensez garder ce bien", o: [["court", "Moins de 5 ans"], ["moyen", "De 5 à 10 ans"], ["long", "Plus de 10 ans"], ["libre", "Pas encore fixé"]] },
    delai: { t: "Quand souhaitez\u2060-\u2060vous acheter ?", o: [["0", "Dès que possible"], ["1", "D’ici 3 mois"], ["2", "Dans l’année"], ["3", "Je me renseigne"]] },
    decision: { t: "Qui décide de l’achat ?", o: [["seul", "Moi seul"], ["associes", "Mes associés et moi"], ["comite", "Un comité"], ["client", "Mon client"]] }
  };
  function lib(k, v) { var r = L[k].o.filter(function (x) { return x[0] === String(v); })[0]; return r ? r[1] : ""; }

  var s = { types: [], secteurs: [] }, etape = 0, FIN = 9;
  function occupant() { return s.objectif === "occuper" || s.objectif === "mixte"; }

  /* --- Composants --- */
  function choix(k, opt) {
    opt = opt || {}; var multi = !!opt.multi, f = el("fieldset"), g = el("div", { "class": "choix " + (opt.c || "") });
    f.appendChild(el("legend", { "class": opt.titre ? "titre" : null, text: L[k].t }));
    if (opt.aide) f.appendChild(el("p", { "class": "chapo", text: opt.aide }));
    L[k].o.forEach(function (o) {
      var i = el("input", { type: multi ? "checkbox" : "radio", name: k, value: o[0] });
      i.checked = multi ? s[k].indexOf(o[0]) >= 0 : String(s[k]) === o[0];
      i.addEventListener("change", function () { if (multi) { s[k] = s[k].filter(function (x) { return x !== o[0]; }); if (i.checked) s[k].push(o[0]); } else s[k] = o[0]; signaler(); });
      // Un appui (pas le clavier) sur un choix unique passe à la question suivante.
      if (opt.auto) i.addEventListener("click", function (e) { if (e.detail > 0) { var ici = etape; setTimeout(function () { if (etape === ici) aller(etape + 1); }, 320); } });
      g.appendChild(el("label", {}, [i, el("span", { text: o[1] })]));
    });
    f.appendChild(g); return f;
  }
  function curseur(k, o) {
    if (s[k] == null) s[k] = o.def;
    var v = el("output", { "class": "valeur", "for": "c-" + k }), sm = el("small"), r = el("input", { type: "range", id: "c-" + k, min: o.min, max: o.max, step: o.pas || 1, "aria-label": o.nom });
    r.value = s[k];
    function maj() { s[k] = +r.value; v.textContent = o.dit(s[k]); sm.textContent = o.sous ? o.sous(s[k]) : ""; r.setAttribute("aria-valuetext", v.textContent); r.style.setProperty("--p", (s[k] - o.min) / (o.max - o.min) * 100 + "%"); }
    r.addEventListener("input", function () { maj(); signaler(); }); maj();
    return el("div", {}, [v, sm, r, el("div", { "class": "bornes" }, [el("span", { text: o.g }), el("span", { text: o.d })])]);
  }
  function titre(t, p, h1) { return [el(h1 ? "h1" : "h1", { text: t }), p ? el("p", { "class": "chapo", text: p }) : null]; }
  function secteurs() {
    var f = el("fieldset"), g = el("div", { "class": "choix c4" });
    f.appendChild(el("legend", { "class": "titre", text: "Où cherchez-vous ?" }));
    f.appendChild(el("p", { "class": "chapo", text: fixe() ? "Choisissez un ou plusieurs arrondissements." : "Touchez la carte ou les numéros d’arrondissement." }));
    function un(v, t, c) {
      var i = el("input", { type: "checkbox", name: "secteurs", value: v }); i.checked = s.secteurs.indexOf(v) >= 0;
      i.addEventListener("change", function () { basculer(v, i.checked); });
      g.appendChild(el("label", { "class": c || null }, [i, el("span", { text: t })]));
    }
    un("tout", "Tout Marseille", "large"); un("aix", "Pays d’Aix", "large");
    for (var n = 1; n <= 16; n++) un(n, ord(n));
    un("dep", "Reste des Bouches-du-Rhône", "large"); un("ailleurs", "Ailleurs", "large");
    f.appendChild(g); return f;
  }
  function basculer(v, on) {
    s.secteurs = s.secteurs.filter(function (x) { return x !== v && !(on && (v === "tout" ? typeof x === "number" : typeof v === "number" && x === "tout")); });
    if (on) s.secteurs.push(v);
    document.querySelectorAll("input[name=secteurs]").forEach(function (i) { i.checked = s.secteurs.indexOf(isNaN(i.value) ? i.value : +i.value) >= 0; });
    signaler();
  }
  document.addEventListener("portail:secteur", function (e) { if (etape === 3) basculer(e.detail, s.secteurs.indexOf(e.detail) < 0); });

  /* --- Les neuf écrans --- */
  var ECRANS = [
    function () { var d = el("button", { type: "button", "class": "direct", text: "J’ai vu l’annonce, je veux le dossier" }); d.addEventListener("click", function () { aller(FIN); });
      return titre("Quel bien cherchez\u2060-\u2060vous à Marseille ?", "Neuf questions pour cerner votre projet.").concat([choix("profil", { auto: true, c: "c2" }), d]); },
    function () { return [choix("objectif", { titre: true, auto: true })]; },
    function () { return [choix("types", { titre: true, multi: true, c: "c2", aide: "Plusieurs réponses possibles." })]; },
    function () { return [secteurs()]; },
    function () { return titre("Quel budget total pouvez\u2060-\u2060vous engager ?", "Frais d’acquisition et travaux compris.").concat([curseur("budget", { nom: "Budget total", min: 0, max: BUDGETS.length - 1, def: 5, dit: function (i) { return euros(BUDGETS[i], true); }, g: "150 000 €", d: "Plus de 5 M€" })]); },
    function () { return titre("Comment financez\u2060-\u2060vous l’achat ?").concat([choix("finance", { c: "c2" }), choix("apport", { c: "c2" })]); },
    function () {
      if (occupant()) return titre("De quelle surface avez-vous besoin ?").concat([curseur("surface", { nom: "Surface", min: 50, max: 1000, pas: 25, def: 200, dit: function (v) { return (v === 1000 ? "Plus de " : "") + fmt(v) + "\u00a0m²"; }, g: "50 m²", d: "Plus de 1 000 m²" }), el("br"), choix("parking", { c: "c2" })]);
      return titre("Quel rendement net visez\u2060-\u2060vous au minimum ?", "Net : loyers moins charges et taxe foncière, rapportés au prix.").concat([curseur("rendement", { nom: "Rendement net minimal", min: 2.5, max: 10, pas: .5, def: 2.5, dit: function (v) { return v === 2.5 ? "Pas de minimum" : v.toLocaleString("fr-FR") + "\u00a0%"; }, g: "Pas de minimum", d: "10 %" }), el("br"), choix("occupation", { c: "c2" })]);
    },
    function () { return [choix("travaux", { titre: true }), s.objectif === "occuper" ? null : choix("duree", { c: "c2" })]; },
    function () { return [choix("delai", { titre: true, c: "c2" }), choix("decision", { c: "c2" })]; }
  ];
  function repondu() {
    return [s.profil, s.objectif, s.types.length, s.secteurs.length, true, s.finance || s.apport, true, s.travaux || s.duree, s.delai || s.decision][etape];
  }

  /* --- Navigation --- */
  var vue = $("vue");
  function aller(n, sansHisto) {
    var sens = n >= etape ? 1 : -1; etape = Math.max(0, Math.min(FIN, n));
    if (!sansHisto) history.pushState({ e: etape }, "");
    vue.textContent = ""; vue.classList.remove("entre"); void vue.offsetWidth;
    vue.style.setProperty("--sens", sens * 24 + "px"); vue.classList.add("entre");
    racine.classList.toggle("fini", etape === FIN);
    if (etape === FIN) finir(); else ECRANS[etape]().forEach(function (x) { if (x) vue.appendChild(x); });
    $("retour").hidden = etape === 0;
    $("barre").style.transform = "scaleX(" + etape / FIN + ")"; $("avance").setAttribute("aria-valuenow", etape);
    scrollTo(0, 0); $("panneau").scrollTop = 0;
    if (n !== 0 || !sansHisto) vue.focus({ preventScroll: true });
    signaler();
  }
  $("suite").addEventListener("click", function () { aller(etape + 1); });
  $("retour").addEventListener("click", function () { history.back(); });
  addEventListener("popstate", function (e) { aller(e.state && e.state.e || 0, true); });
  $("parcours").addEventListener("submit", function (e) { e.preventDefault(); if (etape < FIN) aller(etape + 1); });

  // Sans 3D sur l'appareil, une image fixe remplace la maquette : pas de légende qui parle de mouvement.
  function fixe() { return $("scene").classList.contains("fixe"); }
  function legende() {
    if (fixe()) return etape === 0 || etape === FIN ? "En turquoise : l’ensemble de Saint-Just (IGN)." : "";
    var T = s.types;
    return ["En turquoise : l’ensemble de Saint-Just (IGN).", "La maquette suit vos réponses. Faites-la tourner.",
      !T.length ? "Les bâtiments qui correspondent s’allument." : T.indexOf("mixte") >= 0 || (T.indexOf("immeuble") >= 0 && T.length > 1) ? "En turquoise : habitat collectif, commerces, services et activité du quartier (IGN)." : T.indexOf("immeuble") >= 0 ? "En turquoise : les 212 immeubles d’habitation du quartier (IGN)." : T[0] === "terrain" && T.length === 1 ? "" : "En turquoise : les 159 bâtiments de commerce, services et activité du quartier (IGN).",
      "Les 16 arrondissements de Marseille (IGN).", "Le niveau monte avec votre budget.", s.apport ? "En foncé : votre apport. En clair : l’emprunt." : "Le niveau représente votre budget.",
      "", ["", "", "", "La maquette se met à nu : on ne garde que la structure."][s.travaux] || "", s.delai != null ? "La lumière avance avec votre calendrier." : "", "L’ensemble de Saint-Just et sa parcelle de 1 103 m² (IGN, cadastre)."][etape];
  }
  function signaler() {
    $("legende").textContent = legende();
    if (etape < FIN) $("suite").textContent = !repondu() ? "Passer" : etape === FIN - 1 ? "Voir ma fiche" : "Continuer";
    window.portailEtat = { etape: etape, s: { types: s.types.slice(), secteurs: s.secteurs.slice(), budgetPart: s.budget == null ? .33 : s.budget / (BUDGETS.length - 1), apport: s.apport == null ? null : +s.apport, travaux: s.travaux == null ? null : +s.travaux, delai: s.delai == null ? 0 : +s.delai } };
    document.dispatchEvent(new CustomEvent("portail:change", { detail: window.portailEtat }));
  }

  /* --- Fiche --- */
  function listeSecteurs() { return s.secteurs.slice().sort(function (a, b) { return (typeof a === "number" ? a : 50) - (typeof b === "number" ? b : 50); }).map(function (x) { return typeof x === "number" ? ord(x) : { tout: "tout Marseille", aix: "Pays d’Aix", dep: "reste des Bouches-du-Rhône", ailleurs: "ailleurs" }[x]; }).join(", "); }
  function maj1(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function lignes() {
    var r = [], v = vues; function a(n, t, e) { if (t) r.push([n, t, e]); }
    a("Profil", lib("profil", s.profil), 0); a("Objectif", lib("objectif", s.objectif), 1);
    a("Biens", s.types.map(function (x) { return lib("types", x); }).join(", "), 2); a("Secteurs", maj1(listeSecteurs()), 3);
    if (v[4]) a("Budget", euros(BUDGETS[s.budget], true) + ", tout compris", 4);
    a("Financement", [lib("finance", s.finance), s.apport ? (s.apport === "100" ? "sans emprunt" : "apport : " + lib("apport", s.apport).toLowerCase()) : ""].filter(Boolean).join(", "), 5);
    if (v[6] && occupant()) { a("Surface", (s.surface === 1000 ? "Plus de " : "") + fmt(s.surface) + "\u00a0m²", 6); a("Parking", lib("parking", s.parking), 6); }
    if (v[6] && !occupant()) { a("Rendement", s.rendement === 2.5 ? "Pas de minimum" : s.rendement.toLocaleString("fr-FR") + "\u00a0% net au minimum", 6); a("Occupation", lib("occupation", s.occupation), 6); }
    a("Travaux", lib("travaux", s.travaux), 7); if (s.objectif !== "occuper") a("Détention", lib("duree", s.duree), 7);
    a("Calendrier", lib("delai", s.delai), 8); a("Décision", lib("decision", s.decision), 8);
    return r;
  }
  // Comparaison avec l'ensemble de Saint-Just : faits de la fiche de présentation v5 (octobre 2026).
  function comparer() {
    var r = [], v = vues, T = s.types, S = s.secteurs; function a(e, n, t) { r.push([e, n, t]); }
    if (v[4]) { var b = BUDGETS[s.budget]; a(b >= 900 ? "oui" : b >= 800 ? "part" : "non", "Budget", "840 000 €, soit environ 900 000 € avec les frais d’acquisition (estimés à 7 %, à confirmer par le notaire), hors travaux."); }
    if (T.length) { var d = T.indexOf("activite") >= 0 || T.indexOf("bureaux") >= 0 || T.indexOf("mixte") >= 0;
      a(d ? "oui" : "part", "Type de bien", d ? "Un ensemble mixte : locaux d’activité, bureaux et logement." : T.indexOf("terrain") >= 0 && T.length === 1 ? "Un terrain de 1 103 m², mais déjà bâti. Tout projet est à étudier avec l’urbanisme." : "Un ensemble mixte, avec un logement et des locaux d’activité."); }
    if (S.length) { var o = S.indexOf(13) >= 0 || S.indexOf("tout") >= 0, p = [4, 12, 14].some(function (n) { return S.indexOf(n) >= 0; }); a(o ? "oui" : p ? "part" : "non", "Secteur", o ? "Saint-Just, dans le 13e arrondissement, près du métro." : p ? "Saint-Just est dans le 13e arrondissement, à moins de 600 mètres du secteur que vous visez." : "Saint-Just est dans le 13e arrondissement de Marseille."); }
    if (v[6] && !occupant()) {
      if (s.rendement > 2.5) a(s.rendement <= 3.7 ? "oui" : s.rendement <= 8.6 ? "part" : "non", "Rendement net", "3,7 % aujourd’hui. Environ 8,6 % projeté une fois tout loué, hors frais d’acquisition et travaux.");
      if (s.occupation) a(s.occupation === "partie" || s.occupation === "indifferent" ? "oui" : "part", "Occupation", "Environ 390 m² restent loués, avec une activité en place depuis 2000. Environ 322 m² seront libres à la vente.");
    }
    if (v[6] && occupant()) { a(s.surface <= 322 ? "oui" : "non", "Surface", "Environ 322 m² libres, dont 118 m² de bureaux rénovés. Pas d’activité liée à l’automobile dans ces locaux."); if (s.parking && s.parking !== "non") a("oui", "Stationnement", "Un parking clos de 146 m² et un garage."); }
    if (s.travaux != null) a(+s.travaux >= 2 ? "oui" : +s.travaux === 1 ? "part" : "non", "Travaux", "Bureaux déjà rénovés. Logement à reprendre : énergie, électricité, et plomb dans la loge.");
    return r;
  }
  function compte(c, e) { return c.filter(function (x) { return x[0] === e; }).length; }
  var vues = {};
  function icone(e) {
    var n = "http://www.w3.org/2000/svg", g = document.createElementNS(n, "svg"), p = document.createElementNS(n, "path");
    g.setAttribute("viewBox", "0 0 22 22"); g.setAttribute("role", "img"); g.setAttribute("aria-label", { oui: "Répond", part: "Répond en partie", non: "Ne répond pas" }[e]);
    p.setAttribute("d", { oui: "M4 11.5l4.6 4.6L18 6.5", part: "M4 11h14", non: "M5.5 5.5l11 11M16.5 5.5l-11 11" }[e]); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "3"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    g.appendChild(p); return g;
  }
  var CH = ["nom", "prenom", "tel", "email", "societe", "note"], garde = {}, coche = { dossier: campagne === "raguse", alerte: false };
  function finir() {
    vue.appendChild($("fin").content.cloneNode(true));
    var l = lignes(), c = comparer(), f = $("fiche");
    if (l.length) {
      l.forEach(function (x) { var b = el("button", { type: "button", text: "Modifier", "aria-label": "Modifier : " + x[0] }); b.addEventListener("click", function () { aller(x[2]); }); f.appendChild(el("div", {}, [el("dt", { text: x[0] }), el("dd", { text: x[1] }), b])); });
    } else {
      $("s-fiche").remove();
      var b = el("button", { type: "button", "class": "direct", text: "Répondre aux neuf questions pour une réponse plus précise" }); b.addEventListener("click", function () { aller(0); });
      $("verdict").after(b);
    }
    if (c.length) {
      var o = compte(c, "oui"), p = compte(c, "part");
      var n = c.length, de = " de vos " + n + " critères";
      $("titre").textContent = n < 2 ? "L’ensemble de Saint-Just face à votre projet" : o === n ? "L’ensemble de Saint-Just répond à vos " + n + " critères" : o ? "L’ensemble de Saint-Just répond à " + o + de : "L’ensemble de Saint-Just s’éloigne de votre recherche";
      $("verdict").textContent = o === n ? "Voici le détail. Demandez le dossier pour aller plus loin." : (p ? "Il répond en partie à " + p + (o ? " autre" + (p > 1 ? "s" : "") + "." : de + ".") + " " : "") + (o * 2 < n ? "Demandez à être prévenu quand un autre bien correspond mieux." : "Voici le détail.");
      c.forEach(function (x) { $("compare").appendChild(el("li", { "class": x[0] }, [icone(x[0]), el("div", {}, [el("b", { text: x[1] }), el("span", { text: x[2] })])])); });
    } else { $("titre").textContent = "L’ensemble de Saint-Just, 1 103 m² d’un seul tenant"; $("verdict").textContent = "Une activité en place depuis 2000, environ 322 m² libres à la vente et un parking clos. Prix : 840 000 €, honoraires à la charge du vendeur."; $("compare").remove(); }
    CH.forEach(function (k) { $(k).value = garde[k] || ""; $(k).addEventListener("input", function () { garde[k] = $(k).value; if (!$("err").hidden) verifier(); liens(); }); });
    ["dossier", "alerte"].forEach(function (k) { $(k).checked = coche[k]; $(k).addEventListener("change", function () { coche[k] = $(k).checked; liens(); }); });
    vue.querySelectorAll("[data-send]").forEach(function (a) { a.addEventListener("click", envoyer); });
    $("copier").addEventListener("click", function () { if (!verifier(true)) return; navigator.clipboard.writeText(message()).then(function () { dire("Fiche copiée. Collez-la dans un message à remi@lepacteimmo.com."); }, function () { dire("La copie n’a pas fonctionné. Utilisez plutôt WhatsApp ou l’envoi direct."); }); });
    liens();
  }

  /* --- Envoi --- */
  function val(k) { return (garde[k] || "").trim(); }
  var REGLES = [["nom", "votre nom", function (v) { return v; }], ["prenom", "votre prénom", function (v) { return v; }], ["tel", "un numéro de téléphone valide", function (v) { return v.replace(/\D/g, "").length >= 9; }], ["email", "une adresse e-mail valide", function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }]];
  function verifier(viser) {
    var m = REGLES.filter(function (r) { var ko = !r[2](val(r[0])); if (ko) $(r[0]).setAttribute("aria-invalid", "true"); else $(r[0]).removeAttribute("aria-invalid"); return ko; });
    var t = m.map(function (r) { return r[1]; }); $("err").hidden = !m.length;
    if (m.length) { $("err").textContent = "Il manque " + (t.length > 1 ? t.slice(0, -1).join(", ") + " et " + t[t.length - 1] : t[0]) + "."; if (viser) $(m[0][0]).focus(); }
    return !m.length;
  }
  function dire(t) { $("sent").textContent = t; $("sent").hidden = false; }
  function deux(n) { return (n < 10 ? "0" : "") + n; }
  function message() {
    var d = new Date(), r = ["Bonjour Rémi, voici ma fiche acquéreur. Pouvez-vous me rappeler ?", ""], c = comparer();
    r.push("Nom : " + val("prenom") + " " + val("nom")); if (val("societe")) r.push("Société : " + val("societe")); r.push("Téléphone : " + val("tel"), "E-mail : " + val("email"));
    var l = lignes(); if (l.length) { r.push(""); l.forEach(function (x) { r.push(x[0] + " : " + x[1].replace(/\u00a0/g, " ")); }); }
    if (c.length) r.push("Face à Saint-Just : " + compte(c, "oui") + " oui, " + compte(c, "part") + " en partie, " + compte(c, "non") + " non");
    if (val("note")) r.push("", "Précisions : " + val("note"));
    var w = []; if (coche.dossier) w.push("Je souhaite recevoir le dossier de Saint-Just (Raguse)."); if (coche.alerte) w.push("Je souhaite être prévenu si un autre bien répond à ces critères."); if (w.length) r = r.concat([""], w);
    r.push("", (origine ? "Origine : " + origine + ". " : "") + "Fiche du " + deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + "/" + d.getFullYear() + " à " + deux(d.getHours()) + " h " + deux(d.getMinutes()) + ".");
    return r.join("\n");
  }
  function canal(a) { var k = a.getAttribute("data-send"); return k === "rappel" ? (tactile ? "sms" : "mail") : k; }
  function liens() {
    var t = message(), e = encodeURIComponent;
    vue.querySelectorAll("[data-send]").forEach(function (a) { var k = canal(a); a.href = k === "sms" ? "sms:" + MOBILE + "?&body=" + e(t) : k === "whatsapp" ? WHATSAPP + "?text=" + e(t) : "mailto:" + EMAIL + "?subject=" + e("Fiche acquéreur" + (val("nom") ? " : " + val("prenom") + " " + val("nom") : "")) + "&body=" + e(t.replace(/\n/g, "\r\n")); });
  }
  function envoyer(e) {
    $("sent").hidden = true; if (!verifier(true)) { e.preventDefault(); return; }
    liens(); var k = canal(e.currentTarget); dire("Dernière étape : envoyez le message ouvert dans " + (k === "whatsapp" ? "WhatsApp" : k === "sms" ? "votre application SMS" : "votre messagerie") + ".");
  }

  document.addEventListener("portail:change", function (e) { vues[e.detail.etape] = true; });
  window.portailRafraichir = signaler;
  history.replaceState({ e: 0 }, ""); aller(0, true);
})();
