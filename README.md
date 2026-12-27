# Portail investisseurs — Rémi Moreau

Parcours de qualification d'acquéreurs, distinct du portail contact et sans lien avec lui. Projet Vercel : remi-moreau-investisseurs.
Cette branche ne se fusionne pas avec `main`.

- `index.html`, `portail.css`, `parcours.js` : les neuf questions, la fiche acquéreur, la comparaison avec l'ensemble de Saint-Just, le message préparé.
- `src/scene.js` : la maquette 3D (three.js 0.170). `scene.js` en est la version assemblée : `npx esbuild src/scene.js --bundle --minify --format=esm --outfile=scene.js --legal-comments=eof`.
- `quartier.json`, `marseille.json` : géométrie IGN simplifiée (BD TOPO, Admin Express, Parcellaire Express), relevée le 27/12/2026.
- `stats.js` : visites et appuis sur les boutons de contact, jamais les réponses.

Lien à diffuser : `?src=linkedin&c=raguse`. La page n'est pas indexée (`noindex`).
