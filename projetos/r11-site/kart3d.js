/* Kart do R11 em 3D (three.js r147).
   Modelado a partir das fotos do kart real da pista (frente, trás e as duas laterais), com o número 11:
   carroceria preta com grafismo vermelho e branco, traseira fechada com entradas de ar,
   para-choque de faixa lisa com parafusos, torre frontal com placa amarela, tanque translúcido.
   Cena: piso escuro brilhante com reflexo, luz de garagem e sombras. A frente aponta para +z. */
{
  const box = document.getElementById("viewer");
  const fallback = () => box && box.classList.add("nogl");
  if (!box || !window.THREE) fallback();
  else start().catch(e => { console.error(e); fallback(); });

  async function start() {
    const T3 = THREE;
    if (T3.ColorManagement) T3.ColorManagement.legacyMode = false;   // cores em sRGB, como na foto
    const BG = 0x0e0f11;
    const renderer = new T3.WebGLRenderer({antialias: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T3.sRGBEncoding;
    renderer.toneMapping = T3.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T3.PCFSoftShadowMap;
    renderer.setClearColor(BG);
    const stage = box.querySelector(".stage3d");
    stage.appendChild(renderer.domElement);
    const ANISO = renderer.capabilities.getMaxAnisotropy();

    // ---------- garagem: fileiras de fluorescentes no teto (os riscos de luz da foto) ----------
    const garage = new T3.Scene(); garage.background = new T3.Color(0x08090b);
    const lamp = (w, h, x, y, z, i, look = [0, 0, 0], col = [1, 1, 1]) => {
      const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({color: new T3.Color(col[0] * i, col[1] * i, col[2] * i), side: T3.DoubleSide}));
      m.position.set(x, y, z); m.lookAt(...look); garage.add(m);
    };
    for (let r = -3; r <= 3; r++) for (let c = -2; c <= 2; c++) lamp(0.25, 2.2, c * 2.2, 5, r * 2.6, 6, [c * 2.2, 0, r * 2.6]);
    lamp(10, 3, 0, 1.5, 8, 0.5);                           // parede clara à frente
    lamp(3, 4, -8, 3.5, 0, 0.35, [0, 1, 0]); // luz lateral fraca
    lamp(3, 6, 8, 2, -2, 1.0);
    lamp(16, 16, 0, -1, 0, 0.12, [0, 0, 0]);               // chão escuro rebatendo pouco
    const pm = new T3.PMREMGenerator(renderer);
    const scene = new T3.Scene();
    scene.environment = pm.fromScene(garage, 0.03).texture;
    scene.background = new T3.Color(BG);
    scene.fog = new T3.Fog(BG, 4.2, 9);

    const camera = new T3.PerspectiveCamera(30, 1, 0.1, 60);
    const key = new T3.DirectionalLight(0xffffff, 2.4);
    key.position.set(-1.6, 5, 2.2); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    Object.assign(key.shadow.camera, {left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 1, far: 10});
    scene.add(key);
    const fill = new T3.DirectionalLight(0xffffff, 0.35); fill.position.set(3, 2, 4); scene.add(fill);
    const purple = new T3.DirectionalLight(0xc9d2ff, 0.12); purple.position.set(-4, 3.5, -2.5); scene.add(purple);
    scene.add(new T3.HemisphereLight(0xdde3ff, 0x101012, 0.25));

    // ---------- texturas procedurais ----------
    const canvas = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
    const tex = (c, srgb) => { const t = new T3.CanvasTexture(c); if (srgb) t.encoding = T3.sRGBEncoding; t.anisotropy = ANISO; t.wrapS = t.wrapT = T3.RepeatWrapping; return t; };
    const noise = (size, dots, alpha, base = 128) => {      // granulado para relevo e rugosidade
      const [c, g] = canvas(size); g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, size, size);
      for (let i = 0; i < dots; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${alpha})`; g.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2); }
      return c;
    };
    const scuffs = (size, n) => {                          // arranhões e marcas de uso
      const c = noise(size, size * 30, 0.18, 150), g = c.getContext("2d");
      g.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const x = Math.random() * size, y = Math.random() * size, a = (Math.random() - 0.5) * 0.6, l = 10 + Math.random() * 60, v = Math.random() < 0.5 ? 230 : 40;
        g.strokeStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.25})`;
        g.lineWidth = 0.6 + Math.random() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      return c;
    };
    const plasticRough = tex(scuffs(512, 160)); plasticRough.repeat.set(3, 3);
    const grain = tex(noise(256, 9000, 0.35)); grain.repeat.set(6, 6);
    const peel = tex(noise(256, 6000, 0.12)); peel.repeat.set(8, 8);   // "casca de laranja" da pintura

    // ---------- materiais ----------
    const RED = 0xC90A12;
    const paint = extra => new T3.MeshPhysicalMaterial(Object.assign({color: RED, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, bumpMap: peel, bumpScale: 0.0006, envMapIntensity: 0.9}, extra));
    const red = paint();
    const bumperMat = new T3.MeshStandardMaterial({color: 0x121314, roughness: 0.72, roughnessMap: plasticRough, bumpMap: grain, bumpScale: 0.0012, envMapIntensity: 0.7});
    const black = new T3.MeshPhysicalMaterial({color: 0x0f1012, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.8});
    const matte = new T3.MeshStandardMaterial({color: 0x151618, roughness: 0.8, bumpMap: grain, bumpScale: 0.0008});
    const rubber = new T3.MeshStandardMaterial({color: 0x161616, roughness: 0.88, roughnessMap: plasticRough, bumpMap: grain, bumpScale: 0.002, envMapIntensity: 0.5});
    const steel = new T3.MeshStandardMaterial({color: 0xcfd2d6, metalness: 1, roughness: 0.22});
    const chrome = new T3.MeshStandardMaterial({color: 0xe8eaee, metalness: 1, roughness: 0.12});
    const alu = new T3.MeshStandardMaterial({color: 0xb3b7bd, metalness: 0.9, roughness: 0.38, bumpMap: grain, bumpScale: 0.0008});
    const castAlu = new T3.MeshStandardMaterial({color: 0x8d9198, metalness: 0.8, roughness: 0.55, bumpMap: grain, bumpScale: 0.0015});
    const rimMat = new T3.MeshStandardMaterial({color: 0x2c2f34, metalness: 0.85, roughness: 0.32});
    const goldMat = new T3.MeshStandardMaterial({color: 0xc9a24a, metalness: 1, roughness: 0.35});

    const kart = new T3.Group(); scene.add(kart);
    const add = (geo, mat, x = 0, y = 0, z = 0, parent = kart) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

    // ---------- ajudantes de forma ----------
    const V2 = (a, b) => new T3.Vector2(a, b), V3 = (a, b, c) => new T3.Vector3(a, b, c);
    const rrect = (s, x0, y0, x1, y1, r) => {
      s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
      s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1);
      s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
      return s;
    };
    const rbox = (w, h, d, r) => {
      const c = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
      const s = rrect(new T3.Shape(), -w / 2 + c, -h / 2 + c, w / 2 - c, h / 2 - c, Math.min(c * 0.6, (w / 2 - c) * 0.9, (h / 2 - c) * 0.9) + 0.0001);
      const g = new T3.ExtrudeGeometry(s, {depth: Math.max(0.001, d - 2 * c), bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 5, curveSegments: 10});
      g.center(); return g;
    };
    const smooth = (pts, n = 6, closed = false) => {
      const c = new T3.CatmullRomCurve3(pts.map(([a, b]) => V3(a, b, 0)), closed, "centripetal");
      return c.getPoints(pts.length * n).map(p => [p.x, p.y]);
    };
    // perfil lateral (z,y) extrudado na largura (x); grupos: 0 = laterais (adesivo), 1 = contorno
    const side = (pts, width, bevel = 0.02) => {
      const s = new T3.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
      const g = new T3.ExtrudeGeometry(s, {depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 12});
      g.rotateY(-Math.PI / 2); g.translate((width - 2 * bevel) / 2, 0, 0); return g;
    };
    // varre um perfil (deslocamento para fora, altura) ao longo de um caminho fechado no chão
    const sweep = (path, prof) => {
      const n = path.length, m = prof.length, pos = [], idx = [];
      let cx = 0, cz = 0; path.forEach(([x, z]) => { cx += x / n; cz += z / n; });
      for (let i = 0; i < n; i++) {
        const [x, z] = path[i], [ax, az] = path[(i - 1 + n) % n], [bx, bz] = path[(i + 1) % n];
        let tx = bx - ax, tz = bz - az; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
        let nx = tz, nz = -tx; if (nx * (x - cx) + nz * (z - cz) < 0) { nx = -nx; nz = -nz; }
        prof.forEach(([o, y]) => pos.push(x + nx * o, y, z + nz * o));
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const a = i * m + j, b = ((i + 1) % n) * m + j, c = ((i + 1) % n) * m + (j + 1) % m, d = i * m + (j + 1) % m;
        idx.push(a, b, d, b, c, d);
      }
      const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      // confere se as normais apontam para fora; se não, inverte a ordem dos triângulos
      const p = g.attributes.position, nr = g.attributes.normal; let jo = 0, best = -9;
      prof.forEach(([o], j) => { if (o > best) { best = o; jo = j; } });
      const [x0, z0] = path[0];
      if (nr.getX(jo) * (p.getX(jo) - x0) + nr.getZ(jo) * (p.getZ(jo) - z0) < 0) { for (let q = 0; q < idx.length; q += 3) [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
      return g;
    };
    const tube = (pts, r = 0.016, mat = steel) => add(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => V3(...p))), 48, r, 12), mat);

    // ---------- adesivos (fotos do kart real: preto com grafismo vermelho e branco) ----------
    await Promise.all(["800 100px Archivo", "700 100px Archivo", "800 100px Manrope"].map(f => document.fonts.load(f))).catch(() => {});
    const font = (w, px, fam = "Archivo") => `${w} ${px}px ${fam}, Arial, sans-serif`;
    const decalMat = c => new T3.MeshPhysicalMaterial({map: tex(c, true), transparent: true, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2, polygonOffset: true, polygonOffsetFactor: -4, envMapIntensity: 0.8});
    const decal = (w, h, draw, mat = decalMat) => { const W = 1024, H = Math.round(W * h / w), [c, g] = canvas(W, H); draw(g, W, H); return new T3.Mesh(new T3.PlaneGeometry(w, h), mat(c)); };
    // textura mapeada pelas coordenadas do perfil (z, y) em metros, para as laterais
    const livery = (z0, z1, y0, y1, draw, flip, base) => {
      const W = 1024, H = Math.round(W * (y1 - y0) / (z1 - z0)), [c, g] = canvas(W, H);
      draw(g, W, H);
      const t = tex(c, true); t.wrapS = t.wrapT = T3.ClampToEdgeWrapping;
      const w = z1 - z0, h = y1 - y0;
      if (flip) { t.repeat.set(-1 / w, 1 / h); t.offset.set(1 + z0 / w, -y0 / h); }
      else { t.repeat.set(1 / w, 1 / h); t.offset.set(-z0 / w, -y0 / h); }
      const m = base.clone(); m.color = new T3.Color(0xffffff); m.map = t; return m;
    };
    const RED_S = "#d7141c", WHITE_S = "#f1f1ef", BLACK_S = "#0d0e10";
    const brand = (g, x, y, px, col = BLACK_S) => { g.save(); g.translate(x, y); g.transform(1, 0, -0.22, 1, 0, 0); g.fillStyle = col; g.font = font(800, px, "Manrope"); g.textBaseline = "middle"; g.fillText("r11kartindoor", 0, 0); g.restore(); };
    const stripes = (g, W, H) => {                         // faixas vermelhas inclinadas e respingos, como no adesivo real
      g.fillStyle = WHITE_S; g.fillRect(0, 0, W, H);
      g.fillStyle = RED_S;
      for (let k = 0; k < 5; k++) { const x = W * (0.48 + k * 0.1); g.beginPath(); g.moveTo(x, H); g.lineTo(x + W * 0.06, H); g.lineTo(x + W * 0.2, 0); g.lineTo(x + W * 0.14, 0); g.fill(); }
      g.fillStyle = "rgba(13,14,16,.85)"; g.beginPath(); g.moveTo(W * 0.42, H); g.lineTo(W * 0.47, H); g.lineTo(W * 0.62, 0); g.lineTo(W * 0.57, 0); g.fill();
    };
    const brandDecal = (w, h) => decal(w, h, (g, W, H) => { stripes(g, W, H); brand(g, W * 0.05, H * 0.5, H * 0.42, BLACK_S); });
    const plate = (w, h) => decal(w, h, (g, W, H) => {     // placa amarela do número, como na foto
      const r = H * 0.22; g.fillStyle = BLACK_S; g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, r) : g.rect(0, 0, W, H); g.fill();
      g.fillStyle = "#f2cf1d"; g.beginPath(); g.roundRect ? g.roundRect(W * 0.05, H * 0.07, W * 0.9, H * 0.86, r * 0.8) : g.rect(W * 0.05, H * 0.07, W * 0.9, H * 0.86); g.fill();
      g.fillStyle = BLACK_S; g.font = font(800, H * 0.78); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("11", W / 2, H * 0.55);
    });
    const checker = (w, h) => decal(w, h, (g, W, H) => {
      g.fillStyle = WHITE_S; g.fillRect(0, 0, W, H);
      const s = H / 5; g.fillStyle = BLACK_S;
      for (let i = 0; i < W / s; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 && (i * s < W * 0.3 || i * s > W * 0.7)) g.fillRect(i * s, j * s, s, s);
      g.fillStyle = RED_S; g.beginPath(); g.moveTo(W * 0.3, H); g.lineTo(W * 0.42, 0); g.lineTo(W * 0.46, 0); g.lineTo(W * 0.34, H); g.fill();
      g.beginPath(); g.moveTo(W * 0.7, H); g.lineTo(W * 0.58, 0); g.lineTo(W * 0.54, 0); g.lineTo(W * 0.66, H); g.fill();
      brand(g, W * 0.36, H * 0.75, H * 0.16, BLACK_S);
    });
    const podArt = (g, W, H) => {                          // lateral preta; grafismo vermelho e branco no alto, perto do banco
      g.fillStyle = BLACK_S; g.fillRect(0, 0, W, H);
      g.fillStyle = WHITE_S; g.beginPath(); g.moveTo(W * 0.12, H * 0.2); g.lineTo(W * 0.74, H * 0.3); g.lineTo(W * 0.78, H * 0.36); g.lineTo(W * 0.2, H * 0.34); g.fill();
      g.fillStyle = RED_S; g.beginPath(); g.moveTo(W * 0.18, H * 0.36); g.lineTo(W * 0.8, H * 0.38); g.lineTo(W * 0.62, H * 0.45); g.lineTo(W * 0.3, H * 0.44); g.fill();
      for (let k = 0; k < 4; k++) { g.beginPath(); const x = W * (0.3 + k * 0.08); g.moveTo(x, H * 0.18); g.lineTo(x + W * 0.025, H * 0.18); g.lineTo(x + W * 0.06, H * 0.3); g.lineTo(x + W * 0.035, H * 0.3); g.fill(); }
      brand(g, W * 0.28, H * 0.27, H * 0.05, BLACK_S);
    };

    // ---------- materiais da carroceria ----------
    const body = new T3.MeshPhysicalMaterial({color: 0x0c0d0f, roughness: 0.42, roughnessMap: plasticRough, clearcoat: 0.6, clearcoatRoughness: 0.3, bumpMap: grain, bumpScale: 0.0005, envMapIntensity: 1.0});
    const hole = new T3.MeshStandardMaterial({color: 0x040405, roughness: 0.9});
    const plateAlu = new T3.MeshStandardMaterial({color: 0xbfc3c8, metalness: 0.9, roughness: 0.35, bumpMap: (() => { const [c, g] = canvas(256); g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#d0d0d0";
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.save(); g.translate(i * 16 + (j % 2) * 8, j * 16); g.rotate((i + j) % 2 ? 0.6 : -0.6); g.fillRect(-5, -1.5, 10, 3); g.restore(); }
      const t = tex(c); t.repeat.set(4, 6); return t; })(), bumpScale: 0.002});   // assoalho xadrez de alumínio
    const tankMat = new T3.MeshPhysicalMaterial({color: 0xf3eee8, roughness: 0.4, transparent: true, opacity: 0.7, clearcoat: 0.3, side: T3.DoubleSide});
    const fuelMat = new T3.MeshStandardMaterial({color: 0xe27b72, roughness: 0.3, transparent: true, opacity: 0.6});

    // ---------- rodas ----------
    const wheel = (R, w, x, z) => {
      const rr = R * 0.58, h = w / 2, b = 0.03;
      const prof = smooth([[rr, -h + 0.004], [R - b, -h], [R - 0.006, -h + 0.01], [R, -h + b], [R, h - b], [R - 0.006, h - 0.01], [R - b, h], [rr, h - 0.004]], 5).map(([a, c]) => V2(a, c));
      const g = new T3.Group(); g.position.set(x, R, z); kart.add(g);
      g.add(new T3.Mesh(new T3.LatheGeometry(prof, 72), rubber).rotateZ(Math.PI / 2));
      const out = Math.sign(x), rim = new T3.MeshStandardMaterial({color: 0x17181b, metalness: 0.6, roughness: 0.45});
      g.add(new T3.Mesh(new T3.CylinderGeometry(rr - 0.004, rr - 0.004, w * 0.9, 48, 1, true).rotateZ(Math.PI / 2), new T3.MeshStandardMaterial({color: 0x17181b, metalness: 0.6, roughness: 0.5, side: T3.DoubleSide})));
      const face = new T3.Mesh(new T3.CylinderGeometry(rr - 0.006, rr - 0.006, 0.01, 40).rotateZ(Math.PI / 2), rim); face.position.x = out * (h - 0.03); g.add(face);
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, ho = new T3.Mesh(new T3.CircleGeometry(0.011, 16), hole); ho.position.set(out * (h - 0.024), Math.sin(a) * rr * 0.55, Math.cos(a) * rr * 0.55); ho.rotation.y = out * Math.PI / 2; g.add(ho); }
      const hub = new T3.Mesh(new T3.CylinderGeometry(rr * 0.3, rr * 0.34, 0.04, 24).rotateZ(Math.PI / 2), rim); hub.position.x = out * (h - 0.02); g.add(hub);
      const nut = new T3.Mesh(new T3.CylinderGeometry(0.013, 0.013, 0.03, 6).rotateZ(Math.PI / 2), chrome); nut.position.x = out * h; g.add(nut);
      return g;
    };
    const FR = 0.13, RR = 0.14, FZ = 0.56, RZ = -0.62, FX = 0.47, RX = 0.5;
    wheel(FR, 0.13, FX, FZ); wheel(FR, 0.13, -FX, FZ);
    wheel(RR, 0.2, RX, RZ); wheel(RR, 0.2, -RX, RZ);

    // ---------- chassi e assoalho ----------
    [-1, 1].forEach(s => {
      tube([[s * 0.25, 0.075, 0.92], [s * 0.27, 0.075, 0.4], [s * 0.29, 0.075, -0.1], [s * 0.32, 0.085, -0.8]], 0.015);
      tube([[s * 0.25, 0.075, FZ], [s * (FX - 0.07), FR, FZ]], 0.014);
      add(new T3.CylinderGeometry(0.014, 0.014, 0.1, 12), alu, s * (FX - 0.09), FR, FZ).rotation.z = s * 0.15;
      tube([[0, 0.15, 0.62], [s * 0.2, 0.14, 0.6], [s * (FX - 0.1), FR + 0.03, FZ - 0.06]], 0.007);
    });
    add(new T3.CylinderGeometry(0.024, 0.024, 1.0, 20).rotateZ(Math.PI / 2), steel, 0, RR, RZ);
    add(rbox(0.54, 0.01, 0.85, 0.004), plateAlu, 0, 0.07, 0.36);

    // ---------- para-choque: faixa lisa e fina em volta do kart, presa com parafusos ----------
    {
      const X = 0.72, ZF = 1.07, ZB = -1.07, rf = 0.5, rb = 0.42;
      const s = new T3.Shape();
      s.moveTo(-X + rf, ZF); s.lineTo(X - rf, ZF); s.quadraticCurveTo(X, ZF, X, ZF - rf);
      s.lineTo(X, ZB + rb); s.quadraticCurveTo(X, ZB, X - rb, ZB); s.lineTo(-X + rb, ZB);
      s.quadraticCurveTo(-X, ZB, -X, ZB + rb); s.lineTo(-X, ZF - rf); s.quadraticCurveTo(-X, ZF, -X + rf, ZF);
      const path = s.getSpacedPoints(260).slice(0, -1).map(p => [p.x, p.y]);
      const prof = smooth([[0, 0.055], [0.014, 0.056], [0.022, 0.07], [0.024, 0.2], [0.03, 0.222], [0.018, 0.232], [0.004, 0.228], [-0.004, 0.2], [-0.004, 0.07]], 4, true);
      add(sweep(path, prof), bumperMat);
      // pares de parafusos e emendas
      const at = (i, o, y) => { const [x, z] = path[i], [ax, az] = path[(i + path.length - 1) % path.length], [bx, bz] = path[(i + 1) % path.length];
        let nx = bz - az, nz = -(bx - ax); const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; } return [x + nx * o, y, z + nz * o, nx, nz]; };
      for (let i = 4; i < path.length; i += 26) {
        [0.11, 0.17].forEach(y => { const [x, yy, z, nx, nz] = at(i, 0.025, y); const b = new T3.Mesh(new T3.CylinderGeometry(0.008, 0.008, 0.006, 12).rotateX(Math.PI / 2), chrome); b.position.set(x, yy, z); b.lookAt(x + nx, yy, z + nz); kart.add(b); });
        const [x, , z, nx, nz] = at(i + 3, 0.025, 0); const seam = new T3.Mesh(new T3.BoxGeometry(0.004, 0.15, 0.004), hole); seam.position.set(x, 0.14, z); seam.lookAt(x + nx, 0.14, z + nz); kart.add(seam);
      }
      [[0.25, 0.96], [-0.25, 0.96], [0.32, -0.9], [-0.32, -0.9]].forEach(([x, z]) => tube([[x, 0.08, z], [x * 1.15, 0.12, z + Math.sign(z) * 0.07]], 0.012, alu));
    }

    // ---------- bico largo na frente das rodas dianteiras ----------
    {
      // dois ombros arredondados sobre as rodas da frente e um centro mais baixo, como na foto de frente
      const top = m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.y; };
      const sh = side(smooth([[0.66, 0.075], [0.66, 0.2], [0.74, 0.25], [0.86, 0.245], [0.95, 0.19], [0.97, 0.1], [0.95, 0.075]]).concat([[0.66, 0.075]]), 0.38, 0.07);
      let shTop = 0;
      [-1, 1].forEach(sg => { const m = add(sh, body, sg * 0.42, 0, 0); shTop = top(m); });
      const ctr = add(side(smooth([[0.7, 0.075], [0.7, 0.14], [0.8, 0.165], [0.92, 0.15], [0.97, 0.1], [0.95, 0.075]]).concat([[0.7, 0.075]]), 0.56, 0.05), body);
      const ctrTop = top(ctr);
      for (let k = -2; k <= 2; k++) { const ho = new T3.Mesh(new T3.CircleGeometry(0.022, 20), hole); ho.position.set(k * 0.13, 0.13, 1.025); kart.add(ho); }   // furos do bico
      const ck = checker(0.4, 0.14); ck.position.set(0, ctrTop + 0.002, 0.82); ck.rotation.x = -Math.PI / 2 + 0.06; kart.add(ck);
      [-1, 1].forEach(sg => { const d = brandDecal(0.24, 0.08); d.position.set(sg * 0.42, shTop + 0.002, 0.8); d.rotation.set(-Math.PI / 2, 0, sg * -0.5); kart.add(d); });
    }

    // ---------- torre frontal com a placa do número ----------
    {
      const curve = new T3.CatmullRomCurve3([V3(0, 0.15, 0.84), V3(0, 0.36, 0.8), V3(0, 0.52, 0.7), V3(0, 0.64, 0.62)]);
      const sh = rrect(new T3.Shape(), -0.014, -0.055, 0.014, 0.055, 0.012);
      const stem = add(new T3.ExtrudeGeometry(sh, {steps: 60, extrudePath: curve, bevelEnabled: false}), body);
      const stripe = new T3.CatmullRomCurve3(curve.points.map(p => V3(p.x, p.y + 0.006, p.z + 0.02)));
      add(new T3.TubeGeometry(stripe, 40, 0.006, 8), new T3.MeshPhysicalMaterial({color: 0xd7141c, roughness: 0.35, clearcoat: 1}));
      const head = new T3.Group(); head.position.set(0, 0.66, 0.6); head.rotation.x = -0.32; kart.add(head);
      const hs = new T3.Shape(); hs.moveTo(-0.13, 0.1); hs.lineTo(0.13, 0.1); hs.quadraticCurveTo(0.14, -0.02, 0.05, -0.1); hs.lineTo(-0.05, -0.1); hs.quadraticCurveTo(-0.14, -0.02, -0.13, 0.1);
      const hg = new T3.ExtrudeGeometry(hs, {depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 5, curveSegments: 16}); hg.translate(0, 0, -0.03);
      head.add(new T3.Mesh(hg, body));
      const pl = plate(0.17, 0.11); pl.position.set(0, 0.025, 0.017); head.add(pl);
    }

    // ---------- volante e coluna ----------
    {
      const sw = new T3.Group(); sw.position.set(0, 0.58, 0.36); sw.rotation.x = -1.0; kart.add(sw);
      sw.add(new T3.Mesh(new T3.TorusGeometry(0.15, 0.02, 16, 64), new T3.MeshStandardMaterial({color: 0x111214, roughness: 0.65, bumpMap: grain, bumpScale: 0.002})));
      sw.add(new T3.Mesh(new T3.CylinderGeometry(0.04, 0.04, 0.045, 24).rotateX(Math.PI / 2), matte));
      [0, 2.2, -2.2].forEach(a => { const sp = new T3.Mesh(rbox(0.13, 0.03, 0.012, 0.004), matte); sp.position.set(Math.cos(a - Math.PI / 2) * 0.078, Math.sin(a - Math.PI / 2) * 0.078, 0); sp.rotation.z = a - Math.PI / 2; sw.add(sp); });
      tube([[0, 0.58, 0.36], [0, 0.4, 0.5], [0, 0.12, 0.68]], 0.016, new T3.MeshStandardMaterial({color: 0xdcdcd8, roughness: 0.35, metalness: 0.2}));
    }

    // ---------- tanque de combustível translúcido ----------
    {
      const t = add(rbox(0.17, 0.2, 0.13, 0.04), tankMat, 0, 0.18, 0.26);
      add(rbox(0.15, 0.1, 0.11, 0.03), fuelMat, 0, 0.13, 0.26);
      add(new T3.CylinderGeometry(0.025, 0.025, 0.03, 20), new T3.MeshStandardMaterial({color: 0xc21a1a, roughness: 0.5}), 0.03, 0.295, 0.26);
      t.renderOrder = 2;
    }

    // ---------- carroceria traseira fechada (cobre motor e rodas de trás) ----------
    const PZ = [-1.0, 0.25], PY = [0.04, 0.66];
    const podProf = smooth([[0.18, 0.1], [0.19, 0.27], [0.12, 0.36], [-0.12, 0.39], [-0.42, 0.42], [-0.66, 0.5], [-0.86, 0.55], [-0.93, 0.5], [-0.94, 0.3], [-0.92, 0.1]]).concat([[0.18, 0.1]]);
    [-1, 1].forEach(sg => {
      const pod = new T3.Mesh(side(podProf, 0.34, 0.06), [livery(PZ[0], PZ[1], PY[0], PY[1], podArt, sg > 0, body), body]);
      pod.position.x = sg * 0.47; kart.add(pod);
      const cover = new T3.Mesh(side(podProf, 0.01, 0.004), body); cover.position.x = sg * (0.47 - 0.17 - 0.002); cover.scale.y = 1.06; kart.add(cover);
      for (let k = 0; k < 3; k++) {                        // entradas de ar inclinadas
        const v = new T3.Mesh(rbox(0.02, 0.15, 0.035, 0.009), hole);
        v.position.set(sg * 0.643, 0.25, -0.2 - k * 0.1); v.rotation.x = 0.55; kart.add(v);
      }
    });
    add(side(smooth([[-0.44, 0.1], [-0.44, 0.42], [-0.52, 0.54], [-0.7, 0.58], [-0.88, 0.57], [-0.94, 0.5], [-0.94, 0.1]]).concat([[-0.44, 0.1]]), 0.74, 0.05), body);
    { // aerofólio na borda de cima
      const sp = add(rbox(1.22, 0.025, 0.1, 0.01), body, 0, 0.615, -0.94); sp.rotation.x = 0.1;
      const back = -0.999;
      const pl = plate(0.14, 0.095); pl.position.set(0, 0.49, back - 0.003); pl.rotation.y = Math.PI; kart.add(pl);
      [-1, 1].forEach(s => { const d = brandDecal(0.3, 0.085); d.position.set(s * 0.24, 0.49, back - 0.003); d.rotation.y = Math.PI; kart.add(d); });
      [[0.5, 0.48, 0.05], [0.4, 0.37, 0.045], [-0.5, 0.48, 0.05], [-0.4, 0.37, 0.045], [0.22, 0.27, 0.032], [0, 0.27, 0.032], [-0.22, 0.27, 0.032]].forEach(([x, y, r]) => {
        const z = Math.abs(x) > 0.3 ? -1.005 : back - 0.004;
        const ho = new T3.Mesh(new T3.CircleGeometry(r, 28), hole); ho.position.set(x, y, z); ho.rotation.y = Math.PI; kart.add(ho);
        const ring = new T3.Mesh(new T3.TorusGeometry(r, 0.008, 8, 28), body); ring.position.set(x, y, z); kart.add(ring);
      });
    }

    // ---------- banco concha ----------
    {
      const seat = new T3.Group(); seat.position.set(0, 0.08, -0.18); kart.add(seat);
      const sm = new T3.MeshPhysicalMaterial({color: 0x0f1012, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: T3.DoubleSide, bumpMap: grain, bumpScale: 0.0006});
      const prof = smooth([[0.13, 0.0], [0.18, 0.02], [0.2, 0.09], [0.21, 0.24], [0.23, 0.46]], 4).map(([a, b]) => V2(a, b));
      prof.unshift(V2(0.001, 0));
      const g1 = new T3.LatheGeometry(prof, 56, Math.PI * 0.42, Math.PI * 1.16);
      const shell = new T3.Group(); shell.rotation.x = -0.4; seat.add(shell);
      shell.add(new T3.Mesh(g1, sm));
      const o = new T3.Mesh(g1, sm); o.scale.set(1.07, 1, 1.07); o.position.y = -0.01; shell.add(o);
      const lip = new T3.Mesh(new T3.TorusGeometry(0.236, 0.013, 10, 56, Math.PI * 1.16).rotateX(Math.PI / 2), sm);
      lip.position.y = 0.455; lip.rotation.y = Math.PI * 0.42 - Math.PI / 2; shell.add(lip);
    }

    // todas as peças projetam e recebem sombra
    kart.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

    // ---------- pista: piso escuro brilhante com reflexo ----------
    {
      const refl = kart.clone(); refl.scale.y = -1; refl.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(refl);
      const [c, g] = canvas(1024); g.fillStyle = "#1d1e22"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { const v = 22 + Math.random() * 22 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},.3)`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
      for (let i = 0; i < 60; i++) {                       // marcas de pneu
        g.strokeStyle = `rgba(6,6,8,${0.05 + Math.random() * 0.08})`; g.lineWidth = 4 + Math.random() * 6;
        g.beginPath(); const y = Math.random() * 1024; g.moveTo(-50, y); g.bezierCurveTo(300, y + (Math.random() - 0.5) * 300, 700, y + (Math.random() - 0.5) * 300, 1100, y + (Math.random() - 0.5) * 200); g.stroke();
      }
      const ft = tex(c, true); ft.repeat.set(7, 7);
      const fr = tex(noise(512, 30000, 0.25, 120)); fr.repeat.set(9, 9);
      const ground = new T3.Mesh(new T3.CircleGeometry(14, 64), new T3.MeshStandardMaterial({map: ft, roughness: 0.5, roughnessMap: fr, metalness: 0, transparent: true, opacity: 0.84, envMapIntensity: 0.35}));
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
      const sh = new T3.Mesh(new T3.PlaneGeometry(8, 8), new T3.ShadowMaterial({opacity: 0.6})); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.001; sh.receiveShadow = true; scene.add(sh);
      const [cc, cg] = canvas(256), grd = cg.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, "rgba(0,0,0,.7)"); grd.addColorStop(0.6, "rgba(0,0,0,.25)"); grd.addColorStop(1, "rgba(0,0,0,0)");
      cg.fillStyle = grd; cg.fillRect(0, 0, 256, 256);
      const ao = new T3.Mesh(new T3.PlaneGeometry(1.7, 2.4), new T3.MeshBasicMaterial({map: new T3.CanvasTexture(cc), transparent: true, depthWrite: false}));
      ao.rotation.x = -Math.PI / 2; ao.position.y = 0.002; scene.add(ao);
    }

    // ---------- câmera e controles ----------
    const controls = new T3.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.24, 0.02);
    const DIST = 4.1, START = 0.75, POLAR = 1.24;
    camera.position.set(Math.sin(START) * Math.sin(POLAR) * DIST, 0.24 + Math.cos(POLAR) * DIST, Math.cos(START) * Math.sin(POLAR) * DIST);
    controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;
    controls.minPolarAngle = Math.PI * 0.22; controls.maxPolarAngle = Math.PI * 0.46;
    renderer.domElement.style.touchAction = "pan-y";               // no celular o dedo ainda rola a página
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let spinOn = !reduce, turn = null, idle;
    controls.autoRotate = spinOn; controls.autoRotateSpeed = 1.4;
    const btnSpin = document.getElementById("v-spin");
    const setSpin = on => { if (!btnSpin) return; btnSpin.setAttribute("aria-pressed", on); btnSpin.textContent = on ? "Pausar giro" : "Girar sozinho"; };
    setSpin(spinOn);
    controls.addEventListener("start", () => { controls.autoRotate = false; turn = null; clearTimeout(idle); });
    controls.addEventListener("end", () => { if (spinOn) idle = setTimeout(() => controls.autoRotate = true, 3500); });
    btnSpin?.addEventListener("click", () => { spinOn = !spinOn; controls.autoRotate = spinOn; setSpin(spinOn); });
    const goTo = a => { controls.autoRotate = false; spinOn = false; setSpin(false); turn = a; };
    document.getElementById("v-front")?.addEventListener("click", () => goTo(0));
    document.getElementById("v-side")?.addEventListener("click", () => goTo(-Math.PI / 2));
    document.getElementById("v-back")?.addEventListener("click", () => goTo(Math.PI - 0.5));
    box.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const a = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
      goTo(a + (e.key === "ArrowLeft" ? -0.4 : 0.4)); e.preventDefault();
    });

    // em telas estreitas a câmera recua para o kart caber inteiro
    const fitDist = asp => { const d = asp < 1.1 ? DIST * Math.min(1.5, 1.12 / asp) : DIST; const v = camera.position.clone().sub(controls.target).setLength(d); camera.position.copy(controls.target).add(v); };
    const size = () => { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; fitDist(camera.aspect); camera.updateProjectionMatrix(); };
    new ResizeObserver(size).observe(stage); size();
    box.classList.add("ready");

    const v = new T3.Vector3();
    let visible = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
    renderer.setAnimationLoop(() => {
      if (!visible) return;
      if (turn !== null) {
        v.copy(camera.position).sub(controls.target);
        const rad = Math.hypot(v.x, v.z), cur = Math.atan2(v.x, v.z);
        const d = ((turn - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const nxt = Math.abs(d) < 0.01 ? turn : cur + d * 0.12;
        if (Math.abs(d) < 0.01) turn = null;
        camera.position.x = controls.target.x + Math.sin(nxt) * rad; camera.position.z = controls.target.z + Math.cos(nxt) * rad;
      }
      controls.update(); renderer.render(scene, camera);
    });
  }
}
