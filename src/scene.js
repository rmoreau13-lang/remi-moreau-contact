// Maquette 3D du portail investisseurs. Bâtiments, rues et arrondissements : IGN (BD TOPO, Admin Express), géométrie réelle simplifiée.
// La scène écoute l'état du parcours (événement « portail:change ») ; elle n'envoie rien et ne garde rien.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, PCFSoftShadowMap, SRGBColorSpace,
  BufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, MeshBasicMaterial, LineBasicMaterial, LineSegments, LineLoop,
  ShapeUtils, Vector2, Vector3, Group, CircleGeometry, Sprite, SpriteMaterial, CanvasTexture, Raycaster, DoubleSide, MathUtils
} from "three";

const stage = document.getElementById("scene");
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const FOND = new Color("#e4edef"), BLANC = new Color("#ffffff"), TURQ = new Color("#0097a9"), PALE = new Color("#8fd0d8"), TRAIT = new Color("#a9bcc0"), ANTH = new Color("#383636");

let renderer;
try { renderer = new WebGLRenderer({ antialias: true, powerPreference: "low-power" }); } catch (e) { renderer = null; }
if (renderer) demarrer().catch(() => stage.classList.add("fixe")); else { stage.classList.add("fixe"); if (window.portailRafraichir) window.portailRafraichir(); }

async function demarrer() {
  const [q, m] = await Promise.all(["quartier.json", "marseille.json"].map(f => fetch(f + "?v=2").then(r => { if (!r.ok) throw 0; return r.json(); })));
  try { await document.fonts.load('900 48px Lato'); } catch (e) {}

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  stage.appendChild(renderer.domElement);
  const scene = new Scene(); scene.background = FOND;
  const cam = new PerspectiveCamera(32, 1, 5, 4000);

  scene.add(new HemisphereLight("#ffffff", "#c9d6d9", 2.1));
  const sun = new DirectionalLight("#fff4e4", 2.3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  function ombre(r) { const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 2400; c.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true; }

  // Uniformes partagés : bord fondu, niveau du budget, part d'apport, mise à nu (travaux)
  const U = { niveau: { value: 0 }, apport: { value: 0 }, force: { value: 0 }, nu: { value: 0 }, fond: { value: FOND }, t1: { value: TURQ }, t2: { value: PALE } };
  function matiere(opts, volume) {
    const mat = new MeshLambertMaterial(opts);
    mat.onBeforeCompile = s => {
      for (const k in U) s.uniforms["u_" + k] = U[k];
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform float u_niveau,u_apport,u_force,u_nu;uniform vec3 u_fond,u_t1,u_t2;")
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + (volume ? "float sous=step(vW.y,u_niveau)*u_force;diffuseColor.rgb=mix(diffuseColor.rgb,mix(u_t2,u_t1,step(vW.y,u_niveau*u_apport)),sous*.92);diffuseColor.rgb=mix(diffuseColor.rgb,u_fond,u_nu*.8);" : ""))
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,u_fond,smoothstep(300.,455.,length(vW.xz)));");
    };
    return mat;
  }

  /* --- Quartier --- */
  const ville = new Group(); scene.add(ville);
  const pts = (a, o = 0) => { const r = []; for (let i = o; i < a.length; i += 2) r.push(new Vector2(a[i] / 10, a[i + 1] / 10)); return r; };
  function volumes(liste) {
    const P = [], C = [], L = [];
    const v = (x, y, z, c) => { P.push(x, y, z); C.push(c, c, c); };
    for (const b of liste) {
      const h = b[1] / 10, ctr = pts(b[2]), trous = b.slice(3).map(a => pts(a));
      if (ctr.length < 3) continue;
      const bas = .8;
      for (const r of [ctr, ...trous]) for (let i = 0; i < r.length; i++) {
        const a = r[i], d = r[(i + 1) % r.length];
        v(a.x, 0, -a.y, bas); v(d.x, 0, -d.y, bas); v(d.x, h, -d.y, .97);
        v(a.x, 0, -a.y, bas); v(d.x, h, -d.y, .97); v(a.x, h, -a.y, .97);
        L.push(a.x, h + .05, -a.y, d.x, h + .05, -d.y, a.x, 0, -a.y, a.x, h + .05, -a.y);
      }
      const tout = [ctr, ...trous].flat();
      for (const f of ShapeUtils.triangulateShape(ctr, trous)) for (const i of f) v(tout[i].x, h, -tout[i].y, 1);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("color", new Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const l = new BufferGeometry(); l.setAttribute("position", new Float32BufferAttribute(L, 3));
    return [g, l];
  }
  const groupes = {}, traits = [];
  for (const k of ["m", "i", "a", "c", "o", "r"]) {
    const [g, l] = volumes(q.b.filter(b => b[0] === k));
    const mat = matiere({ color: "#ffffff", vertexColors: true, side: DoubleSide }, true);
    const mesh = new Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true;
    const lm = new LineBasicMaterial({ color: TRAIT, transparent: true, opacity: .55 }); traits.push(lm);
    lm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=length(position.xz);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vR;").replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.a*=1.-smoothstep(260.,430.,vR);"); };
    const line = new LineSegments(l, lm);
    ville.add(mesh, line);
    groupes[k] = { mat, but: BLANC.clone(), lm };
  }
  const sol = new Mesh(new CircleGeometry(470, 96), matiere({ color: "#dde8ea" })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; ville.add(sol);
  function aplat(polys, coul, y) {
    const P = []; for (const p of polys) for (const f of ShapeUtils.triangulateShape(p, [])) for (const i of f) P.push(p[i].x, y, -p[i].y);
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const me = new Mesh(g, matiere({ color: coul, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -y * 20, polygonOffsetUnits: -4 })); me.receiveShadow = true; ville.add(me); return me;
  }
  aplat(q.v.map(a => pts(a)), "#d3e4dd", .06);
  const rubans = [];
  for (const r of q.r) { const w = r[0] / 20 + .6, p = pts(r, 1); for (let i = 0; i < p.length - 1; i++) { const d = p[i + 1].clone().sub(p[i]).normalize(), n = new Vector2(-d.y, d.x).multiplyScalar(w), e = d.clone().multiplyScalar(w * .5), a = p[i].clone().sub(e), b = p[i + 1].clone().add(e); rubans.push([a.clone().sub(n), b.clone().sub(n), b.clone().add(n), a.clone().add(n)]); } }
  aplat(rubans, "#ffffff", .14);
  const parc = pts(q.p), parcelle = aplat([parc], "#9fd8df", .22); parcelle.visible = false;
  const contour = new LineLoop(new BufferGeometry().setFromPoints(parc.map(p => new Vector3(p.x, .5, -p.y))), new LineBasicMaterial({ color: "#007a89" })); contour.visible = false; ville.add(contour);
  const eauM = new MeshBasicMaterial({ color: TURQ, transparent: true, opacity: 0, depthWrite: false });
  eauM.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=length(position.xy);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vR;").replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.a*=1.-smoothstep(120.,330.,vR);"); };
  const eau = new Mesh(new CircleGeometry(340, 96), eauM); eau.rotation.x = -Math.PI / 2; ville.add(eau);

  /* --- Arrondissements --- */
  const carte = new Group(); carte.scale.set(.36, .36, .36); scene.add(carte);
  const arr = {}, cibles = [];
  for (const a of m) {
    const g = new BufferGeometry(), P = [], C = [], L = [];
    for (const r of a.slice(2)) {
      const p = []; for (let i = 0; i < r.length; i += 2) p.push(new Vector2(r[i], r[i + 1]));
      for (let i = 0; i < p.length; i++) { const s = p[i], d = p[(i + 1) % p.length]; for (const t of [[s, 0], [d, 0], [d, 1], [s, 0], [d, 1], [s, 1]]) { P.push(t[0].x, t[1], -t[0].y); C.push(.82, .82, .82); } L.push(s.x, 1, -s.y, d.x, 1, -d.y); }
      for (const f of ShapeUtils.triangulateShape(p, [])) for (const i of f) { P.push(p[i].x, 1, -p[i].y); C.push(1, 1, 1); }
    }
    g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("color", new Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), me = new Mesh(g, mat);
    me.castShadow = me.receiveShadow = true; me.userData.n = a[0]; me.scale.y = 26;
    const lg = new BufferGeometry(); lg.setAttribute("position", new Float32BufferAttribute(L, 3));
    me.add(new LineSegments(lg, new LineBasicMaterial({ color: "#9db3b8" })));
    const et = etiquette(a[0]); et.position.set(a[1][0], 60, -a[1][1]);
    carte.add(me, et); cibles.push(me);
    arr[a[0]] = { me, mat, et, on: false, but: BLANC.clone(), h: 26 };
  }
  function etiquette(n) {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
    x.font = "900 62px Lato, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText(n, 64, 68);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    const s = new Sprite(new SpriteMaterial({ map: t, color: ANTH.clone(), depthTest: false, transparent: true })); s.scale.set(190, 190, 1); s.renderOrder = 5; return s;
  }

  /* --- Vues : [distance, azimut, hauteur (degrés), cible y] --- */
  const VUES = [[430, 28, 38, 0], [330, 62, 33, 4], [600, 96, 50, 0], [1330, 0, 58, -30], [360, 140, 21, 8], [380, 176, 23, 8], [330, 214, 27, 8], [250, 250, 24, 6], [520, 286, 33, 6], [150, 330, 47, 2]];
  const cur = { d: 900, a: 10, h: 40, y: 6, ville: 0, carte: 0, sa: 135, sh: 42, glisse: 0 }, but = { ...cur };
  let etat = { etape: 0, s: {} }, derive = true, vis = true, actif = false, dernier = 0, large = true;

  function appliquer() {
    const s = etat.s, e = etat.etape, v = VUES[Math.min(e, 9)];
    [but.d, but.a, but.h, but.y] = v; but.d *= large ? 1 : (e === 3 ? .98 : .92);
    but.carte = e === 3 ? 1 : 0; but.ville = e === 3 ? 0 : 1; but.glisse = 0;
    const T = new Set(e === 2 ? s.types || [] : []), on = k => T.has(k);
    const vif = { a: on("activite") || on("mixte"), c: on("bureaux") || on("commerce") || on("activite") || on("mixte"), i: on("immeuble") || on("mixte"), m: false, o: false, r: e < 2 || e === 9 || T.size > 0 && (on("activite") || on("bureaux") || on("mixte")) };
    for (const k in groupes) groupes[k].but.copy(vif[k] ? TURQ : BLANC);
    but.force = e === 4 || e === 5 ? 1 : 0;
    but.niveau = 2 + 20 * Math.pow(s.budgetPart || 0, 1.5); but.apport = e === 5 ? (s.apport == null ? 0 : s.apport / 100) : 1;
    but.nu = e === 7 ? [0, .3, .65, 1][s.travaux == null ? 0 : s.travaux] : 0;
    but.sa = 135 + (e === 8 ? [0, 45, 100, 165][s.delai || 0] : 0); but.sh = e === 8 ? [46, 40, 32, 24][s.delai || 0] : 42;
    parcelle.visible = contour.visible = e === 9;
    const A = new Set(s.secteurs || []);
    for (const n in arr) { const o = arr[n]; o.on = A.has("tout") || A.has(+n); o.but.copy(o.on ? TURQ : BLANC); o.h = o.on ? 90 : 26; o.et.material.color.copy(o.on ? BLANC : ANTH); }
    derive = !calm && (e === 0 || e === 9);
    reveiller();
  }
  Object.assign(cur, { force: 0, niveau: 3, apport: 1, nu: 0 }); Object.assign(but, { force: 0, niveau: 3, apport: 1, nu: 0 });

  function image(t) {
    actif = false; if (!vis) return;
    const dt = Math.min(.05, (t - dernier) / 1000 || .016); dernier = t;
    let bouge = 0, ombres = false;
    for (const k in cur) {
      let e = but[k] - cur[k]; if (k === "a") e = ((e + 540) % 360) - 180;
      const seuil = k === "d" ? .3 : k === "a" || k === "h" || k[0] === "s" ? .05 : .002;
      if (Math.abs(e) < seuil) { if (e) { cur[k] = but[k]; if ("ville carte sa sh".includes(k)) ombres = true; } continue; }
      cur[k] += calm ? e : e * (1 - Math.exp(-dt * (k === "ville" || k === "carte" ? 5 : 3.2))); bouge = 1;
      if ("ville carte sa sh".includes(k)) ombres = true;
    }
    for (const k in groupes) { const o = groupes[k]; if (diff(o.mat.color, o.but) > .004) { o.mat.color.lerp(o.but, calm ? 1 : 1 - Math.exp(-dt * 6)); bouge = 1; } }
    if (cur.carte > .01) for (const n in arr) { const o = arr[n]; if (diff(o.mat.color, o.but) > .004) { o.mat.color.lerp(o.but, calm ? 1 : 1 - Math.exp(-dt * 9)); bouge = 1; } const e = o.h - o.me.scale.y; if (Math.abs(e) > .2) { o.me.scale.y += calm ? e : e * (1 - Math.exp(-dt * 9)); bouge = 1; ombres = true; } o.et.position.y = o.me.scale.y + 40; }
    U.niveau.value = cur.niveau; U.apport.value = cur.apport; U.force.value = cur.force; U.nu.value = cur.nu;
    eau.position.y = cur.niveau; eau.material.opacity = .16 * cur.force; eau.visible = cur.force > .01;
    for (const lm of traits) { lm.opacity = .55 + .45 * cur.nu; lm.color.copy(TRAIT).lerp(TURQ, cur.nu); }
    ville.visible = cur.ville > .01; ville.scale.y = Math.max(.001, cur.ville); carte.visible = cur.carte > .01; carte.scale.y = Math.max(.001, .36 * cur.carte);
    for (const n in arr) arr[n].et.material.opacity = MathUtils.clamp(cur.carte * 3 - 2, 0, 1);
    if (derive) but.a = (but.a + dt * 2.2) % 360;
    const a = MathUtils.degToRad(cur.a + cur.glisse), h = MathUtils.degToRad(cur.h);
    cam.position.set(Math.sin(a) * Math.cos(h) * cur.d, Math.sin(h) * cur.d + cur.y, Math.cos(a) * Math.cos(h) * cur.d); cam.lookAt(0, cur.y, 0);
    const sa = MathUtils.degToRad(cur.sa), sh = MathUtils.degToRad(cur.sh); sun.position.set(Math.sin(sa) * Math.cos(sh) * 1100, Math.sin(sh) * 1100, Math.cos(sa) * Math.cos(sh) * 1100);
    const r = etat.etape === 3 ? 560 : etat.etape === 9 ? 170 : 440; if (r !== image.r) { image.r = r; ombre(r); }
    if (ombres) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, cam);
    if (!stage.classList.contains("prete")) stage.classList.add("prete");
    if (bouge || derive) reveiller();
  }
  const diff = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
  function reveiller() { if (!actif && vis) { actif = true; requestAnimationFrame(image); } }
  function taille() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; large = w > h * .9; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 40 : 32; cam.updateProjectionMatrix(); appliquer(); }
  new ResizeObserver(taille).observe(stage);
  const vu = new IntersectionObserver(l => { vis = l[0].isIntersecting && !document.hidden; reveiller(); }); vu.observe(stage);
  document.addEventListener("visibilitychange", () => { vis = !document.hidden; dernier = performance.now(); reveiller(); });
  addEventListener("scroll", reveiller, { passive: true });
  document.addEventListener("portail:change", e => { etat = e.detail; appliquer(); });

  // Glisser pour tourner ; toucher un arrondissement pour le choisir
  let x0 = null, bougeP = 0;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", e => { x0 = e.clientX; bougeP = 0; });
  cv.addEventListener("pointermove", e => { if (x0 === null) return; const d = e.clientX - x0; x0 = e.clientX; bougeP += Math.abs(d); if (bougeP > 6) { but.glisse -= d * .35; cur.glisse = but.glisse; reveiller(); } });
  addEventListener("pointerup", e => {
    if (x0 !== null && bougeP <= 6 && etat.etape === 3 && e.target === cv) {
      const b = cv.getBoundingClientRect(), r = new Raycaster(); r.setFromCamera(new Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
      const t = r.intersectObjects(cibles, false)[0]; if (t) document.dispatchEvent(new CustomEvent("portail:secteur", { detail: t.object.userData.n }));
    }
    x0 = null;
  });
  addEventListener("pointercancel", () => { x0 = null; });
  if (window.portailEtat) etat = window.portailEtat;
  taille();
}
