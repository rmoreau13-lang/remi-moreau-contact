// Carte des accès : données IGN (BD TOPO, Admin Express, cadastre), affichage MapLibre GL JS, tout est servi par le portail.
import { Map as Carte, Marker, setWorkerUrl, LngLatBounds } from "maplibre-gl";
const boite = document.getElementById("carte"), scene = document.getElementById("scene"), calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
const PT = { raguse: [5.405121, 43.318625], metro: [5.406899, 43.315645], ecole: [5.405744, 43.31977], l2: [5.421666, 43.325087], a7: [5.378288, 43.319718] };
const C = { mer: "#02181d", sol: "#0a323b", vert: "#0e4144", eau: "#0a5262", r5: "#175460", r4: "#226b78", r3: "#2c7f8c", r2: "#3a95a2", auto: "#ff7a66", clair: "#5cdbe8" };
const larg = (a, b, c) => ["interpolate", ["exponential", 1.6], ["zoom"], 11, a, 14.5, b, 17.5, c];
const grad = p => p >= 1 ? ["step", ["line-progress"], "#ffffff", 1, "#ffffff"] : ["step", ["line-progress"], "#ffffff", Math.max(.0001, p), "rgba(255,255,255,0)"];
const lueur = p => p >= 1 ? ["step", ["line-progress"], C.clair, 1, C.clair] : ["step", ["line-progress"], C.clair, Math.max(.0001, p), "rgba(92,219,232,0)"];
async function lancer() {
  setWorkerUrl(new URL("carte-worker.mjs?v=1", document.baseURI).href);
  const [d, arr] = await Promise.all(["carte.json?v=1", "arrondissements.json?v=1"].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })));
  const par = c => ({ type: "FeatureCollection", features: d.features.filter(f => f.properties.c === c || (Array.isArray(c) && c.includes(f.properties.c))) });
  const src = f => ({ type: "geojson", data: f }), T = {}; for (const f of par("t").features) T[f.properties.n] = f;
  const rue = (id, c, l, z) => ({ id, type: "line", source: "rues", filter: ["==", ["get", "c"], id], minzoom: z || 0, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c, "line-width": l } });
  const style = { version: 8, light: { anchor: "viewport", color: "#ffffff", intensity: .34, position: [1.3, 205, 38] },
    sources: { arr: src(arr), vert: src(par("v")), rues: src(par(["r5", "r4", "r3", "r2", "bret", "auto", "m", "f"])), bat: src(par("b")), rag: src(par("ra")), par: src(par("p")), noms: src(par("nom")) },
    layers: [{ id: "mer", type: "background", paint: { "background-color": C.mer } }, { id: "sol", type: "fill", source: "arr", paint: { "fill-color": C.sol } }, { id: "vert", type: "fill", source: "vert", paint: { "fill-color": C.vert, "fill-antialias": true } },
      { id: "choisi", type: "fill", source: "arr", paint: { "fill-color": "#0097a9", "fill-opacity": ["case", ["boolean", ["feature-state", "on"], false], .85, 0], "fill-opacity-transition": { duration: 300 } } }, { id: "limites", type: "line", source: "arr", paint: { "line-color": "#5cdbe8", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1, 13, 0], "line-opacity": ["interpolate", ["linear"], ["zoom"], 11.5, .75, 13, 0] } },
      rue("r5", C.r5, larg(.2, 1.5, 11), 12.6), rue("r4", C.r4, larg(.5, 2.4, 15)), rue("r3", C.r3, larg(.8, 3.2, 18)), rue("r2", C.r2, larg(1.1, 4, 22)), rue("bret", "#c26a60", larg(.6, 2, 12)),
      { id: "auto0", type: "line", source: "rues", filter: ["==", ["get", "c"], "auto"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.auto, "line-width": larg(6, 16, 60), "line-blur": larg(5, 12, 40), "line-opacity": .35 } }, rue("auto", C.auto, larg(1.8, 4.6, 24)),
      { id: "metro", type: "line", source: "rues", filter: ["==", ["get", "c"], "m"], paint: { "line-color": "#ffffff", "line-width": larg(1, 2, 5), "line-dasharray": [2, 1.6], "line-opacity": .55 } },
      { id: "parf", type: "fill", source: "par", paint: { "fill-color": C.clair, "fill-opacity": .3 } }, { id: "parg", type: "line", source: "par", paint: { "line-color": C.clair, "line-width": larg(1, 7, 26), "line-blur": larg(1, 6, 22), "line-opacity": .8 } }, { id: "parl", type: "line", source: "par", paint: { "line-color": "#fff", "line-width": larg(.6, 1.6, 4) } },
      { id: "bat", type: "fill-extrusion", source: "bat", minzoom: 14, paint: { "fill-extrusion-color": ["interpolate", ["linear"], ["get", "h"], 3, "#1c5f6c", 12, "#2f7f8c", 30, "#58a5b0", 60, "#8cc7cf"], "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 14, 0, 14.7, ["get", "h"]], "fill-extrusion-opacity": .93, "fill-extrusion-vertical-gradient": true } },
      { id: "rag", type: "fill-extrusion", source: "rag", paint: { "fill-extrusion-color": "#ffffff", "fill-extrusion-height": ["get", "h"], "fill-extrusion-opacity": 1, "fill-extrusion-vertical-gradient": true } }] };
  for (const n in T) { style.sources["t-" + n] = { type: "geojson", data: T[n], lineMetrics: true }; const j = { "line-cap": "round", "line-join": "round" }; style.layers.push({ id: "g-" + n, type: "line", source: "t-" + n, layout: j, paint: { "line-width": larg(9, 20, 46), "line-blur": larg(7, 15, 34), "line-opacity": .85, "line-gradient": lueur(0) } }, { id: "l-" + n, type: "line", source: "t-" + n, layout: j, paint: { "line-width": larg(2.6, 5, 11), "line-gradient": grad(0) } }); }
  if (par("nom").features.length) style.layers.push({ id: "noms", type: "symbol", source: "noms", minzoom: 14.6, layout: { "symbol-placement": "line", "text-field": ["get", "t"], "text-font": ["Lato"], "text-size": 12.5, "text-letter-spacing": .02 }, paint: { "text-color": "#d6eaed", "text-halo-color": "#0a323b", "text-halo-width": 1.4 } });
  const m = new Carte({ container: boite, style, center: PT.raguse, zoom: 15.2, pitch: 52, bearing: -24, interactive: true, attributionControl: false, dragRotate: true, scrollZoom: false, keyboard: false, maxPitch: 65, minZoom: 9.4, maxZoom: 18, canvasContextAttributes: { antialias: true, powerPreference: "high-performance" }, fadeDuration: 200, pixelRatio: Math.min(devicePixelRatio || 1, 2.5) });
  m.touchZoomRotate.enable(); boite.querySelector("canvas").tabIndex = -1;
  // Repères
  const rep = (n, h, cls) => { const e = document.createElement("div"), b = document.createElement("div"); e.className = "rep " + (cls || ""); b.innerHTML = h; e.appendChild(b); new Marker({ element: e, anchor: "bottom" }).setLngLat(PT[n]).addTo(m); return e; };
  const ico = { ecole: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round"><path d="M4 18L24 9l20 9-20 9z"/><path d="M12 23v10c6 6 18 6 24 0V23M44 18v11"/></svg>' };
  const REP = { raguse: rep("raguse", "<b>Raguse</b>", "ici"), metro: rep("metro", '<i>M</i><p><b>Métro Saint-Just</b>≈ 450 m à pied</p>'), ecole: rep("ecole", `<i>${ico.ecole}</i><p><b>École Lacordaire</b>≈ 400 m à pied</p>`), l2: rep("l2", '<i class="r">A507</i><p><b>Rocade L2</b>≈ 7 min en voiture</p>'), a7: rep("a7", '<i class="r">A7</i><p><b>Autoroute A7</b>≈ 7 min en voiture</p>') };
  const NUM = arr.features.map(f => { const e = document.createElement("div"); const t = document.createElement("b"); e.className = "num"; t.textContent = f.properties.n; e.appendChild(t); new Marker({ element: e }).setLngLat([f.properties.x, f.properties.y]).addTo(m); return e; });
  await new Promise(o => m.once("load", o));
  // Zone libre : entre l'en-tête et le panneau
  function marges(k = 1, l) { const p = document.getElementById("panneau").getBoundingClientRect(), W = boite.clientWidth, H = boite.clientHeight; if (W >= 900) return { top: 170, bottom: 70, left: l || 130, right: W - p.left + (l || 130) }; const nu = document.getElementById("panneau").classList.contains("nu"); const bas = Math.max(40, H - p.top - (nu ? 14 : 18)); return { top: Math.max(56, Math.min(60 + 50 * k, H - bas - 96)), bottom: bas, left: l || 84, right: l || 84 }; }
  const DUR = calme ? 0 : 2300; let tracer = {}, visibles = "";
  function trace(n, delai) { cancelAnimationFrame(tracer[n]); if (calme) { m.setPaintProperty("g-" + n, "line-gradient", lueur(1)); m.setPaintProperty("l-" + n, "line-gradient", grad(1)); return; } const t0 = performance.now() + delai, D = 1300; const f = t => { const x = Math.min(1, Math.max(0, (t - t0) / D)), p = 1 - Math.pow(1 - x, 3); m.setPaintProperty("g-" + n, "line-gradient", lueur(p)); m.setPaintProperty("l-" + n, "line-gradient", grad(p)); if (x < 1) tracer[n] = requestAnimationFrame(f); }; tracer[n] = requestAnimationFrame(f); }
  function efface(n) { cancelAnimationFrame(tracer[n]); m.setPaintProperty("g-" + n, "line-gradient", lueur(0)); m.setPaintProperty("l-" + n, "line-gradient", grad(0)); }
  function montrer(L, delai) { for (const n of ["metro", "ecole", "l2", "a7"]) { const on = L.includes(n); REP[n].classList.toggle("vu", on); if (!on) efface(n); else if (!visibles.includes("|" + n)) trace(n, delai); } visibles = L.map(n => "|" + n).join(""); }
  function vue(points, o) { const b = new LngLatBounds(); points.forEach(p => b.extend(p)); const cam = m.cameraForBounds(b, { padding: marges(o.k, o.l), bearing: o.b, maxZoom: o.z, pitch: o.p }) || {}; m.easeTo({ ...cam, pitch: o.p, bearing: o.b, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: o.d ?? DUR, easing: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }); }
  const coords = n => T[n].geometry.coordinates;
  const PLANS = {
    tous: () => { montrer(["l2", "a7"], 900); vue([PT.a7, PT.l2, PT.raguse], { p: 34, b: 0, z: 14, k: 1 }); },
    metro: () => { montrer(["metro"], 900); vue(coords("metro"), { p: 52, b: 62, z: 16.4 }); }, ecole: () => { montrer(["ecole"], 900); vue(coords("ecole"), { p: 52, b: 70, z: 16.8 }); },
    l2: () => { montrer(["l2"], 900); vue(coords("l2"), { p: 48, b: 20, z: 15.4 }); }, a7: () => { montrer(["a7"], 900); vue(coords("a7"), { p: 48, b: -14, z: 15 }); },
    quartier: () => { const z = marges(); if (boite.clientHeight - z.top - z.bottom < 150) return PLANS.metro(); montrer(["metro", "ecole"], 700); vue([...coords("metro"), ...coords("ecole")], { p: 48, b: 42, z: 16, k: 1 }); },
    marseille: () => { montrer([], 0); vue([[5.29, 43.21], [5.53, 43.39]], { p: 0, b: 0, z: 11.4, k: 0, l: 10 }); }
  };
  let plan = "", sel = "";
  function etat(d) {
    if (d.carte && d.carte !== plan) { plan = d.carte; boite.classList.toggle("loin", plan === "marseille"); PLANS[plan](); }
    const k = JSON.stringify(d.secteurs || []); if (k !== sel) { sel = k; const S = d.secteurs || [], t = S.includes("tout"); for (let i = 1; i <= 16; i++) { const on = t || S.includes(i); m.setFeatureState({ source: "arr", id: i }, { on }); NUM[arr.features.findIndex(f => f.id === i)].classList.toggle("on", on); } }
  }
  document.addEventListener("portail:etat", e => etat(e.detail)); m.on("click", "sol", e => { if (plan === "marseille") document.dispatchEvent(new CustomEvent("portail:secteur", { detail: e.features[0].id })); });
  let att; new ResizeObserver(() => { clearTimeout(att); att = setTimeout(() => { if (plan) PLANS[plan](); }, 250); }).observe(boite);
  boite.classList.add("prete"); scene.classList.add("carte-ok"); plan = ""; if (window.portailEtat) etat(window.portailEtat); document.dispatchEvent(new CustomEvent("carte:prete"));
  if (location.hostname === "127.0.0.1") window.essaiCarte = m;
}
const demarrer = () => lancer().catch(e => { console.error("carte", e && e.message); scene.classList.add("sans-carte"); });
if (document.createElement("canvas").getContext("webgl2")) { if (document.readyState === "complete") setTimeout(demarrer, 60); else addEventListener("load", () => setTimeout(demarrer, 60)); } else scene.classList.add("sans-carte");
