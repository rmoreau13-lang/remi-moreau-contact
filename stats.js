// Mesure de fréquentation (Vercel Web Analytics) : sans cookie, statistiques agrégées.
// Seuls l'origine du lien (?src=…&c=…) et la page sont transmis ; le reste de l'adresse est retiré.
// Rien de ce qui est saisi dans le portail n'est lu ici.
(function () {
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  function tag(v) { return (v || "").replace(/[^0-9A-Za-z_\-]/g, "").slice(0, 40); }
  window.va("beforeSend", function (event) {
    // Le visiteur qui refuse le suivi dans son navigateur n'est pas compté.
    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return null;
    var u = new URL(event.url), q = u.searchParams;
    var src = tag(q.get("src") || q.get("utm_source")), c = tag(q.get("c") || q.get("utm_campaign"));
    var path = src || c ? "/origine/" + (src || "inconnue") + (c ? "/" + c : "") : "/";
    return { type: event.type, url: u.origin + path };
  });
})();
