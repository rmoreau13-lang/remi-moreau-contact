# Portail contact — Rémi Moreau

Portail de contact de Rémi Moreau, négociateur immobilier chez Pardo & Chartier by Le Pacte Immo (Marseille).

Site statique (HTML, CSS, JavaScript) hébergé sur Vercel ; ce dépôt GitHub en est la source. Les en-têtes de sécurité sont définis dans `vercel.json`.

## Données personnelles

- Quatre champs obligatoires (nom, prénom, téléphone, e-mail) : le portail prépare un message que le visiteur envoie lui-même par SMS, WhatsApp ou e-mail. La saisie ne quitte pas le navigateur.
- Aucun cookie, aucun appel à un site tiers au chargement (polices hébergées dans le dépôt).
- Mesure de fréquentation sans cookie (Vercel Web Analytics, `stats.js`) : seuls l’origine du lien et le bouton de contact utilisé sont transmis (`/origine/…`, `/contact/<canal>/…`), jamais la saisie.
- Une politique de sécurité (Content-Security-Policy) interdit à la page tout envoi de données vers un autre site.

Suivi de campagne : ajouter `?src=instagram&c=nom-campagne` au lien. L'origine apparaît en clair dans le message préparé.
