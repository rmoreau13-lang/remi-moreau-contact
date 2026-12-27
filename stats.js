// Mesure de fréquentation (Vercel Web Analytics) : sans cookie, statistiques agrégées.
// Sont transmis : l'origine du lien (?src=…&c=…) et le bouton de contact utilisé ; le reste de l'adresse est retiré.
// Rien de ce qui est saisi dans le portail n'est lu ici.
(function () {
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  function tag(v) { return (v || "").replace(/[^0-9A-Za-z_\-]/g, "").slice(0, 40); }
  var q = new URLSearchParams(location.search);
  var src = tag(q.get("src") || q.get("utm_source")), c = tag(q.get("c") || q.get("utm_campaign"));
  var origine = src || c ? "/" + (src || "inconnue") + (c ? "/" + c : "") : "";

  var vue = false;
  window.va("beforeSend", function (event) {
    // Le visiteur qui refuse le suivi dans son navigateur n'est pas compté.
    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return null;
    var u = new URL(event.url);
    var path = u.pathname.indexOf("/contact/") === 0 ? u.pathname : origine ? "/origine" + origine : "/";
    // Une visite compte une seule fois, quel que soit le nombre de questions parcourues ; les réponses ne sont jamais transmises.
    if (path.indexOf("/contact/") !== 0) { if (vue) return null; vue = true; }
    return { type: event.type, url: u.origin + path };
  });

  // Appui sur un bouton de contact : compté une fois par canal et par visite.
  // Si la saisie est incomplète, parcours.js a déjà bloqué le lien (defaultPrevented) : rien n'est compté.
  var vus = {};
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-send], a[href^='tel:']");
    if (!a || e.defaultPrevented) return;
    var canal = a.getAttribute("data-send") || "agence";
    if (vus[canal]) return;
    vus[canal] = true;
    window.va("pageview", { path: "/contact/" + canal + (origine || "/direct") });
  });
})();
