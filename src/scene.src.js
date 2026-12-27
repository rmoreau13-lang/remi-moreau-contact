// Saint-Just en volume : relevé LiDAR HD, photo aérienne BD ORTHO (IGN) et parcelle cadastrale. Rendu three.js, dans le navigateur.
import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, Color, MeshLambertMaterial, BufferGeometry, BufferAttribute, Float32BufferAttribute, Mesh, ShaderMaterial, TextureLoader, CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, PCFSoftShadowMap, Vector2, Vector3, Vector4 } from "three";
const boite = document.getElementById("scene"), epingle = document.getElementById("epingle"), calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, mix = (a, b, x) => a + (b - a) * x, borne = (x, a, b) => Math.min(b, Math.max(a, x));
function secours() { boite.classList.add("fixe"); if (window.portailRafraichir) window.portailRafraichir(); }
async function relief(u, n) { // hauteurs codées par différences, en pas de 20 cm
  const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), N = n * n, h = new Float32Array(N); let g = 0;
  for (let j = 0; j < n; j++) { let v = 0; for (let i = 0; i < n; i++) { const k = j * n + i, d = (b[k] | b[N + k] << 8) << 16 >> 16; if (i === 0) { g += d; v = g; } else v += d; h[k] = v / 5; } } return h;
}
const img = u => new Promise((o, n) => new TextureLoader().load(u, t => { t.colorSpace = SRGBColorSpace; t.anisotropy = 4; t.minFilter = LinearMipmapLinearFilter; o(t); }, undefined, n));
async function lancer() {
  const R = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const [hP, hM, hL, tP, tM, tL, par] = await Promise.all([relief("pres.bin", 320), relief("milieu.bin", 500), relief("loin.bin", 167), img("pres.webp"), img("milieu.webp"), img("loin.webp"), fetch("parcelle.json").then(r => r.json())]);
  let dpr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(dpr); R.outputColorSpace = SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  boite.insertBefore(R.domElement, boite.firstChild);
  const S = new Scene(), cam = new PerspectiveCamera(36, 1, 2, 16000), hemi = new HemisphereLight("#ffffff", "#b9b2a6", 1.6), sun = new DirectionalLight("#ffe9c8", 2.4);
  sun.position.set(-520, 620, 300); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = 1.4; const o = sun.shadow.camera; o.left = o.bottom = -330; o.right = o.top = 330; o.near = 50; o.far = 1900; S.add(hemi, sun, sun.target);
  // Masque de la parcelle, lu par le shader : 160 m de côté
  const mc = document.createElement("canvas"); mc.width = mc.height = 512; const mx = mc.getContext("2d"); mx.fillStyle = "#000"; mx.fillRect(0, 0, 512, 512); mx.fillStyle = "#fff"; mx.beginPath(); for (let i = 0; i < par.length; i += 2) mx.lineTo((par[i] + 80) * 3.2, (80 - par[i + 1]) * 3.2); mx.fill(); const masque = new CanvasTexture(mc); masque.flipY = false;
  const U = { onde: { value: 20000 }, niveau: { value: 0 }, teinte: { value: 0 }, masque: { value: masque }, fond: { value: new Color("#dfe5e8") }, chaud: { value: new Color("#ead9c4") }, reel: { value: 1 } };
  function mat(tex) {
    const m = new MeshLambertMaterial({ map: tex, flatShading: true });
    m.onBeforeCompile = s => {
      for (const k in U) s.uniforms["u_" + k] = U[k];
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform float u_onde,u_niveau,u_teinte,u_reel;uniform sampler2D u_masque;uniform vec3 u_fond,u_chaud;")
        .replace("#include <map_fragment>", `
          vec3 nW=normalize(cross(dFdx(vW),dFdy(vW)));float mur=smoothstep(.55,.25,abs(nW.y));
          vec3 ph=texture2D(map,vMapUv).rgb;ph=mix(ph,vec3(.62,.53,.41),mur*.75);ph=pow(ph*1.22,vec3(.94))*vec3(1.07,1.,.9);
          float dO=length(vW.xz)+sin(vW.x*.05)*7.+sin(vW.z*.043)*7.;float av=smoothstep(u_onde,u_onde-40.,dO);
          float bord=smoothstep(u_onde-120.,u_onde-20.,dO)*(1.-smoothstep(u_onde-8.,u_onde+30.,dO))*step(dO,3200.);
          vec2 mu=(vW.xz+80.)/160.;float dedans=(mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.)?texture2D(u_masque,mu).r:0.;
          vec3 bl=mix(vec3(.9,.92,.93),vec3(.66,.72,.76),mur*.55);
          vec3 col=mix(bl,ph,max(av,dedans));col=mix(col,vec3(.0,.52,.62),bord*.8*(1.-dedans));
          float plein=dedans*u_teinte*(1.-smoothstep(u_niveau-.25,u_niveau+.05,vW.y));float ligne=dedans*u_teinte*(1.-smoothstep(.0,.35,abs(vW.y-u_niveau)));
          col=mix(col,vec3(.0,.5,.58),plein*.82)+vec3(.05,.6,.68)*ligne;diffuseColor.rgb=col;`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          float dc=length(vW-cameraPosition);float br=1.-exp(-pow(max(0.,dc-mix(430.,420.,u_reel))/mix(1500.,1900.,u_reel),1.15));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(u_fond,u_chaud,u_reel),br);`);
    }; return m;
  }
  const leger = (navigator.hardwareConcurrency || 8) <= 4 && (navigator.deviceMemory || 8) <= 4;
  function terrain(h, n, x0, pas, z0, demi, tex, trou, dy = 0) {
    const P = new Float32Array(n * n * 3), V = new Float32Array(n * n * 2), cx = x0 + pas * (n - 1) / 2, cz = z0 + pas * (n - 1) / 2; let k = 0, u = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * pas, z = z0 + j * pas; P[k++] = x; P[k++] = h[j * n + i] + dy; P[k++] = z; V[u++] = (x - cx) / (2 * demi) + .5; V[u++] = .5 - (z - cz) / (2 * demi); }
    const indices = s => { const I = []; for (let j = 0; j + s < n; j += s) for (let i = 0; i + s < n; i += s) { const x = x0 + (i + s / 2) * pas, z = z0 + (j + s / 2) * pas; if (trou && Math.abs(x) < trou && Math.abs(z) < trou) continue; const a = j * n + i, b = a + n * s; I.push(a, b, a + s, a + s, b, b + s); } return new BufferAttribute(new Uint32Array(I), 1); };
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("uv", new BufferAttribute(V, 2)); g.setIndex(indices(leger && n === 500 ? 2 : 1)); g.setAttribute("normal", new BufferAttribute(new Float32Array(n * n * 3), 3)); const M = new Mesh(g, mat(tex)); M.alleger = () => g.setIndex(indices(2)); return M;
  }
  const mP = terrain(hP, 320, -79.75, .5, -79.75, 80, tP), mM = terrain(hM, 500, -648.7, 2.6, -648.7, 650, tM, 77.5), mL = terrain(hL, 167, -7984, 96, -11484, 8016, tL, 560, -6);
  mP.castShadow = mP.receiveShadow = mM.castShadow = mM.receiveShadow = true; S.add(mP, mM, mL); R.shadowMap.needsUpdate = true;
  // Rideau de lumière sur les limites de la parcelle
  const SOL = -1.7, rP = [], rU = [], N = par.length / 2; for (let i = 0; i < N; i++) { const a = [par[2 * i], -par[2 * i + 1]], b = [par[2 * ((i + 1) % N)], -par[2 * ((i + 1) % N) + 1]]; for (const [p, v] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { rP.push(p[0], v, p[1]); rU.push(0, v); } }
  const rg = new BufferGeometry(); rg.setAttribute("position", new Float32BufferAttribute(rP, 3)); rg.setAttribute("uv", new Float32BufferAttribute(rU, 2));
  const rideau = new Mesh(rg, new ShaderMaterial({ transparent: true, side: 2, depthWrite: false, uniforms: { o: { value: 0 } }, vertexShader: "varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float v;uniform float o;void main(){float a=pow(1.-v,1.6)*.75+smoothstep(.05,.0,v)*.6;gl_FragColor=vec4(.05,.78,.88,a*o);}" })); rideau.position.y = SOL - 1; S.add(rideau);

  /* Prises de vue : a cap, h hauteur, d distance, onde rayon de la photo réelle, t teinte du niveau, r rideau */
  const VUES = {
    depart: { a: 4, h: 16, d: 520, x: 0, y: 14, z: 0, o: 4.2, t: 0, r: 0, e: 0 },
    accueil: { a: -168, h: 40, d: 150, x: 1, y: 1, z: 0, o: 4.2, t: 0, r: 1, e: 1 },
    profil: { a: -196, h: 30, d: 250, x: 0, y: 3, z: 0, o: 1.0, t: 0, r: 1, e: 1 },
    projet: { a: -152, h: 50, d: 205, x: 1, y: 0, z: 0, o: 1.0, t: 0, r: .8, e: 0 },
    simulateur: { a: -176, h: 50, d: 225, x: 0, y: 0, z: 0, o: 1.0, t: 1, r: .25, e: 0 },
    avancement: { a: -232, h: 27, d: 300, x: 0, y: 5, z: 0, o: 1.0, t: 1, r: .5, e: 0 },
    ailleurs: { a: -300, h: 19, d: 540, x: 0, y: 12, z: 0, o: 4.2, t: 0, r: 1, e: 1 },
    resultat: { a: -345, h: 44, d: 225, x: 0, y: 2, z: 0, o: 4.2, t: 0, r: 1, e: 0 }
  };
  const CHAUD = new Color('#ffe9c8'); let de = { ...VUES.depart }, vers = { ...VUES.depart }, c = { ...VUES.depart }, t0 = 0, duree = 1, niv = 0, nivC = 0, ox = 0, oh = 0, vx = 0, dormir = 0, arrete = false, W = 0, H = 0, decX = 0, decY = 0, dX = 0, dY = 0, prises = [], reglages = 0;
  function aller(nom, ms) { const v = VUES[nom] || VUES.accueil; de = { ...c, a: c.a + ox, h: c.h + oh }; ox = oh = vx = 0; de.a = de.a - 360 * Math.round((de.a - v.a) / 360 * .999); if (nom === "accueil" && ms > 3000) de.a = VUES.depart.a; vers = { ...v }; t0 = performance.now(); duree = calme ? 1 : ms; dormir = t0 + ms + 14000; reveiller(); }
  function cadrer() { // le sujet reste au centre de la zone que le panneau laisse libre
    const p = document.getElementById("panneau").getBoundingClientRect(); if (W >= 900) { dX = (W - p.left) / 2; dY = 0; } else { dX = 0; const haut = 56, bas = Math.min(H, document.getElementById("panneau").classList.contains("nu") ? p.top + 70 : p.top); dY = H / 2 - (haut + Math.max(haut + 120, bas)) / 2; } }
  function taille() { W = boite.clientWidth; H = boite.clientHeight; R.setSize(W, H, false); cadrer(); reveiller(); }
  let enCours = false; function reveiller() { if (!enCours && !arrete && !document.hidden) { enCours = true; prec = performance.now(); requestAnimationFrame(image); } }
  let prec = 0; const v3 = new Vector3();
  function pose() {
    const a = (c.a + ox) * Math.PI / 180, h = borne(c.h + oh, 10, 78) * Math.PI / 180, large = W >= 900 ? .86 : 1.12, d = c.d * large;
    cam.fov = 36; cam.aspect = W / H; cam.setViewOffset(W, H, decX, decY, W, H); cam.position.set(c.x + Math.sin(a) * Math.cos(h) * d, c.y + Math.sin(h) * d, c.z + Math.cos(a) * Math.cos(h) * d); cam.lookAt(c.x, c.y, c.z); cam.updateProjectionMatrix();
    U.onde.value = Math.pow(10, c.o); U.reel.value = borne((c.o - 1) / 2.4, 0, 1); U.teinte.value = c.t; U.niveau.value = SOL + nivC * 9.6; rideau.material.uniforms.o.value = c.r; rideau.scale.y = Math.max(.01, c.r * 15); hemi.intensity = mix(1.75, 1.55, U.reel.value); sun.intensity = mix(1.85, 2.4, U.reel.value); sun.color.set('#f4f8ff').lerp(CHAUD, U.reel.value);
  }
  function image(t) {
    const dt = Math.min(60, t - prec); prec = t; const x = borne((t - t0) / duree, 0, 1), e = io(x);
    for (const k in vers) c[k] = k === "r" ? mix(de.r, vers.r, borne((x - .7) / .3, 0, 1)) : k === "o" ? mix(de.o, vers.o, vers.o > de.o ? borne(x * 1.1, 0, 1) : borne(x * 1.4, 0, 1)) : mix(de[k], vers[k], e);
    const s = calme ? 1 : 1 - Math.pow(.004, dt / 1000); nivC += (niv - nivC) * s; decX += (dX - decX) * s; decY += (dY - decY) * s;
    if (!calme && x === 1 && !tenu) ox += dt * .0016 * (t < dormir ? 1 : 0); if (!tenu) { ox += vx; vx *= .94; }
    pose(); R.render(S, cam);
    if (epingle) { v3.set(0, 13, 0).project(cam); const on = c.e > .9 && x > .92; epingle.classList.toggle("vu", on); if (on) epingle.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px,${((1 - v3.y) / 2 * H).toFixed(1)}px)`; }
    if (prises.length < 40) { prises.push(dt); if (prises.length === 40) { const m = prises.slice(8).sort((a, b) => a - b)[16]; if (m > 28) { if (dpr > 1.25) { dpr = m > 48 ? 1 : 1.25; R.setPixelRatio(dpr); R.setSize(W, H, false); if (reglages++ < 2) prises = []; } else if (reglages < 9) { reglages = 9; mM.alleger(); } } } }
    const bouge = x < 1 || Math.abs(niv - nivC) > .002 || Math.abs(dX - decX) > .4 || Math.abs(dY - decY) > .4 || tenu || Math.abs(vx) > .02 || (!calme && t < dormir);
    if (bouge && !arrete && !document.hidden) requestAnimationFrame(image); else enCours = false;
  }
  let tenu = null; const cv = R.domElement; cv.addEventListener("pointerdown", e => { tenu = [e.clientX, e.clientY]; vx = 0; cv.setPointerCapture(e.pointerId); reveiller(); }); cv.addEventListener("pointermove", e => { if (!tenu) return; vx = -(e.clientX - tenu[0]) * .28; ox += vx; oh = borne(oh + (e.clientY - tenu[1]) * .16, 12 - c.h, 74 - c.h); tenu = [e.clientX, e.clientY]; dormir = performance.now() + 14000; });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { tenu = null; });
  function etat(d) { arrete = !!d.pause; if (d.vue !== vue) { const premier = vue === null; vue = d.vue; aller(vue, premier ? (vue === "accueil" ? 5200 : 10) : 1700); } niv = d.niveau || 0; cadrer(); reveiller(); }
  let vue = null; new ResizeObserver(taille).observe(boite); new ResizeObserver(() => { cadrer(); reveiller(); }).observe(document.getElementById("panneau")); addEventListener("visibilitychange", reveiller);
  document.addEventListener("portail:etat", e => etat(e.detail));
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); arrete = true; cv.remove(); secours(); });
  taille(); decX = dX; decY = dY; pose(); R.render(S, cam); boite.classList.add("prete"); if (window.portailEtat) etat(window.portailEtat);
  if (location.hostname === "127.0.0.1") window.essai3d = { fige(n, g) { arrete = true; c = { ...VUES[n] }; ox = oh = 0; decX = g ?? dX; decY = dY; pose(); R.render(S, cam); } };
}
try { const t = document.createElement("canvas"); if (!t.getContext("webgl2") || typeof DecompressionStream === "undefined") throw 0; lancer().catch(e => { console.error(e); secours(); }); } catch (e) { secours(); }
