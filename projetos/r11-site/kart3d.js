/* Kart do R11 em 3D (three.js r147).
   Modelado a partir da foto do kart nº 2 da pista. Para parecer real:
   piso escuro e brilhante da pista com reflexo, luz de garagem (fluorescentes no teto),
   sombras projetadas, para-choque moldado com sulco, pintura com adesivos e mecânica visível.
   Medidas aproximadas em metros; a frente do kart aponta para +z. */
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
    lamp(3, 4, -8, 3.5, 0, 0.7, [0, 1, 0], [0.62, 0.45, 1]); // luz roxa lateral, como na pista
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
    const purple = new T3.DirectionalLight(0x8f63ff, 0.3); purple.position.set(-4, 3.5, -2.5); scene.add(purple);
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

    // ---------- adesivos (pintura) ----------
    await Promise.all(["800 100px Archivo", "700 100px Archivo"].map(f => document.fonts.load(f))).catch(() => {});
    const font = (w, px) => `${w} ${px}px Archivo, Arial, sans-serif`;
    // textura mapeada pelas coordenadas do perfil (z, y) em metros
    const livery = (z0, z1, y0, y1, draw, flip) => {
      const W = 1024, H = Math.round(W * (y1 - y0) / (z1 - z0)), [c, g] = canvas(W, H);
      draw(g, W, H);
      const t = tex(c, true); t.wrapS = t.wrapT = T3.ClampToEdgeWrapping;
      const w = z1 - z0, h = y1 - y0;
      if (flip) { t.repeat.set(-1 / w, 1 / h); t.offset.set(1 + z0 / w, -y0 / h); }
      else { t.repeat.set(1 / w, 1 / h); t.offset.set(-z0 / w, -y0 / h); }
      return paint({color: 0xffffff, map: t});
    };
    const podArt = (g, W, H) => {                          // vermelho, faixa branca inclinada com marca, friso preto
      g.fillStyle = "#C90A12"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#0f1012"; g.beginPath(); g.moveTo(0, H * 0.78); g.lineTo(W, H * 0.66); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.fillStyle = "#f2f2f0"; g.beginPath(); g.moveTo(W * 0.1, H * 0.7); g.lineTo(W * 0.86, H * 0.6); g.lineTo(W * 0.9, H * 0.3); g.lineTo(W * 0.18, H * 0.38); g.closePath(); g.fill();
      g.save(); g.translate(W * 0.22, H * 0.6); g.rotate(-0.1); g.transform(1, 0, -0.2, 1, 0, 0);
      g.fillStyle = "#C90A12"; g.font = font(800, H * 0.26); g.textBaseline = "alphabetic"; g.fillText("R11", 0, 0);
      g.fillStyle = "#0f1012"; g.font = font(700, H * 0.1); g.fillText("KART INDOOR", W * 0.29, -H * 0.02);
      g.restore();
      g.strokeStyle = "#f2f2f0"; g.lineWidth = H * 0.02; g.beginPath(); g.moveTo(0, H * 0.82); g.lineTo(W, H * 0.7); g.stroke();
    };
    const noseArt = (g, W, H) => {
      g.fillStyle = "#C90A12"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#f2f2f0"; g.beginPath(); g.moveTo(W * 0.15, H * 0.2); g.lineTo(W, H * 0.55); g.lineTo(W, H * 0.75); g.lineTo(W * 0.1, H * 0.4); g.fill();
      g.fillStyle = "#0f1012"; g.fillRect(0, H * 0.82, W, H * 0.18);
    };

    // ---------- rodas ----------
    const wheel = (R, w, x, z) => {
      const rr = R * 0.6, h = w / 2, b = 0.03;
      const prof = smooth([[rr, -h + 0.004], [R - b, -h], [R - 0.006, -h + 0.01], [R, -h + b], [R, h - b], [R - 0.006, h - 0.01], [R - b, h], [rr, h - 0.004]], 5).map(([a, c]) => V2(a, c));
      const g = new T3.Group(); g.position.set(x, R, z); kart.add(g);
      const tire = new T3.Mesh(new T3.LatheGeometry(prof, 72), rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = tire.receiveShadow = true; g.add(tire);
      const out = Math.sign(x);
      const lip = new T3.Mesh(new T3.TorusGeometry(rr - 0.004, 0.006, 8, 48), rimMat); lip.rotation.y = Math.PI / 2; lip.position.x = out * (h - 0.012); g.add(lip);
      const barrel = new T3.Mesh(new T3.CylinderGeometry(rr - 0.004, rr - 0.004, w * 0.9, 48, 1, true).rotateZ(Math.PI / 2), new T3.MeshStandardMaterial({color: 0x1f2125, metalness: 0.8, roughness: 0.45, side: T3.DoubleSide})); g.add(barrel);
      const face = new T3.Group(); face.position.x = out * (h - 0.03); g.add(face);
      for (let k = 0; k < 5; k++) {                        // aro de 5 raios
        const a = k * Math.PI * 2 / 5, sp = new T3.Mesh(rbox(0.012, rr * 0.82, 0.026, 0.005), rimMat);
        sp.position.set(0, Math.sin(a) * rr * 0.45, Math.cos(a) * rr * 0.45); sp.rotation.x = -a; face.add(sp);
      }
      face.add(new T3.Mesh(new T3.CylinderGeometry(rr * 0.3, rr * 0.34, 0.05, 24).rotateZ(Math.PI / 2), alu));
      const nut = new T3.Mesh(new T3.CylinderGeometry(0.014, 0.014, 0.03, 6).rotateZ(Math.PI / 2), chrome); nut.position.x = out * 0.03; face.add(nut);
      return g;
    };
    const FR = 0.13, RR = 0.14, FZ = 0.62, RZ = -0.6, FX = 0.46, RX = 0.5;
    wheel(FR, 0.13, FX, FZ); wheel(FR, 0.13, -FX, FZ);
    wheel(RR, 0.2, RX, RZ); wheel(RR, 0.2, -RX, RZ);

    // ---------- chassi, eixo, freio, transmissão ----------
    add(new T3.CylinderGeometry(0.024, 0.024, 1.0, 20).rotateZ(Math.PI / 2), steel, 0, RR, RZ);
    [-0.36, 0.36].forEach(x => add(rbox(0.05, 0.08, 0.08, 0.01), castAlu, x, RR, RZ));   // mancais
    add(new T3.CylinderGeometry(0.095, 0.095, 0.01, 40).rotateZ(Math.PI / 2), steel, 0.16, RR, RZ);   // disco
    add(rbox(0.04, 0.07, 0.06, 0.01), new T3.MeshStandardMaterial({color: 0xb0121a, roughness: 0.4, metalness: 0.3}), 0.16, RR + 0.075, RZ + 0.03);   // pinça
    add(new T3.CylinderGeometry(0.08, 0.08, 0.008, 36).rotateZ(Math.PI / 2), goldMat, -0.3, RR, RZ);   // coroa
    tube([[-0.3, RR + 0.08, RZ], [-0.3, 0.215, -0.34], [-0.3, 0.17, -0.32], [-0.3, RR - 0.08, RZ]], 0.006, matte);   // corrente
    [-1, 1].forEach(s => {
      tube([[s * 0.24, 0.075, 0.9], [s * 0.27, 0.075, 0.4], [s * 0.3, 0.075, -0.1], [s * 0.33, 0.085, -0.7]], 0.016);
      tube([[s * 0.24, 0.075, FZ], [s * (FX - 0.07), FR, FZ]], 0.014);
      const king = add(new T3.CylinderGeometry(0.014, 0.014, 0.1, 12), alu, s * (FX - 0.09), FR, FZ); king.rotation.z = s * 0.15;
      tube([[0, 0.17, 0.58], [s * 0.2, 0.16, 0.56], [s * (FX - 0.1), FR + 0.03, FZ - 0.06]], 0.007);   // barras de direção
    });
    tube([[-0.33, 0.085, -0.7], [0, 0.09, -0.74], [0.33, 0.085, -0.7]], 0.016);
    tube([[-0.24, 0.075, 0.9], [0, 0.075, 0.93], [0.24, 0.075, 0.9]], 0.016);
    const floor = add(rbox(0.5, 0.012, 1.5, 0.006), matte, 0, 0.06, 0.08); floor.receiveShadow = true;

    // ---------- para-choque moldado envolvente ----------
    {
      const X = 0.635, ZF = 0.98, ZB = -0.9;
      const s = new T3.Shape(), rf = 0.3, rb = 0.2;
      s.moveTo(-X + rf, ZF); s.lineTo(X - rf, ZF); s.quadraticCurveTo(X, ZF, X, ZF - rf);
      s.lineTo(X, ZB + rb); s.quadraticCurveTo(X, ZB, X - rb, ZB); s.lineTo(-X + rb, ZB);
      s.quadraticCurveTo(-X, ZB, -X, ZB + rb); s.lineTo(-X, ZF - rf); s.quadraticCurveTo(-X, ZF, -X + rf, ZF);
      const path = s.getSpacedPoints(220).slice(0, -1).map(p => [p.x, p.y]);
      // perfil: base, barriga, sulco no meio, topo arredondado
      const prof = smooth([[0, 0.05], [0.04, 0.045], [0.075, 0.055], [0.09, 0.085], [0.088, 0.115], [0.074, 0.128], [0.074, 0.138], [0.09, 0.15], [0.094, 0.175], [0.082, 0.2], [0.05, 0.214], [0.01, 0.208], [-0.01, 0.16], [-0.01, 0.08]], 4, true);
      const bm = add(sweep(path, prof), bumperMat); bm.receiveShadow = true;
      for (let i = 0; i < path.length; i += 11) {          // parafusos no sulco
        const [x, z] = path[i], [ax, az] = path[(i + path.length - 1) % path.length], [bx, bz] = path[(i + 1) % path.length];
        let nx = bz - az, nz = -(bx - ax); const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; }
        const bolt = new T3.Mesh(new T3.CylinderGeometry(0.009, 0.009, 0.008, 12).rotateX(Math.PI / 2), chrome);
        bolt.position.set(x + nx * 0.077, 0.133, z + nz * 0.077); bolt.lookAt(x + nx * 2, 0.133, z + nz * 2); kart.add(bolt);
      }
      [[0.24, 0.92], [-0.24, 0.92], [0.33, -0.72], [-0.33, -0.72]].forEach(([x, z]) => tube([[x, 0.08, z], [x * 1.1, 0.1, z + Math.sign(z) * 0.08]], 0.012, alu));
      [-1, 1].forEach(sg => tube([[sg * 0.3, 0.08, 0.1], [sg * 0.62, 0.1, 0.1]], 0.012, alu));
    }

    // ---------- carenagens laterais ----------
    const PODZ = [-0.17, 0.46], PODY = [0.075, 0.285];
    [-1, 1].forEach(sg => {
      const g = side(smooth([[-0.16, 0.08], [-0.17, 0.2], [-0.06, 0.27], [0.25, 0.275], [0.4, 0.22], [0.45, 0.14], [0.43, 0.08]]).concat([[-0.16, 0.08]]), 0.2, 0.035);
      const pod = new T3.Mesh(g, [livery(PODZ[0], PODZ[1], PODY[0], PODY[1], podArt, sg > 0), red]);
      pod.position.x = sg * 0.42; kart.add(pod);
      const inner = new T3.Mesh(side(smooth([[-0.15, 0.085], [-0.16, 0.2], [-0.06, 0.262], [0.25, 0.266], [0.39, 0.215], [0.44, 0.14], [0.42, 0.085]]).concat([[-0.15, 0.085]]), 0.008, 0.003), red);
      inner.position.x = sg * (0.42 - 0.1 - 0.002); kart.add(inner);
    });

    // para-lamas traseiros
    [-1, 1].forEach(sg => {
      const g = new T3.CylinderGeometry(RR + 0.05, RR + 0.05, 0.24, 48, 1, false, Math.PI * 0.42, Math.PI * 0.86).rotateZ(Math.PI / 2);
      add(g, red, sg * RX, RR, RZ);
      const cap = new T3.Mesh(new T3.CircleGeometry(0.035, 24), black); cap.position.set(sg * (RX + 0.122), RR, RZ); cap.rotation.y = sg * Math.PI / 2; kart.add(cap);
    });

    // ---------- bico dianteiro ----------
    {
      const NZ = [0.72, 1.01], NY = [0.075, 0.235];
      const g = side(smooth([[0.74, 0.08], [0.74, 0.22], [0.86, 0.212], [0.96, 0.17], [1.0, 0.12], [1.0, 0.08]]).concat([[0.74, 0.08]]), 0.6, 0.04);
      kart.add(new T3.Mesh(g, [livery(NZ[0], NZ[1], NY[0], NY[1], noseArt), red]));
      add(side([[0.76, 0.07], [0.76, 0.12], [1.03, 0.11], [1.03, 0.07]], 0.4, 0.02), black, 0, 0, 0);
      const [c, x] = canvas(512, 128);
      x.fillStyle = "#f2f2f0"; x.beginPath(); x.moveTo(20, 10); x.lineTo(492, 10); x.lineTo(470, 118); x.lineTo(42, 118); x.fill();
      x.fillStyle = "#0f1012"; x.font = font(800, 76); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("R11", 256, 68);
      const plate = new T3.Mesh(new T3.PlaneGeometry(0.36, 0.09), new T3.MeshPhysicalMaterial({map: tex(c, true), transparent: true, roughness: 0.3, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -4}));
      plate.position.set(0, 0.214, 0.88); plate.rotation.x = -Math.PI / 2 + 0.36; kart.add(plate);
    }

    // painel frontal com número
    {
      const s = new T3.Shape();
      s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.bezierCurveTo(0.21, 0.18, 0.18, 0.34, 0.1, 0.4); s.lineTo(-0.1, 0.4); s.bezierCurveTo(-0.18, 0.34, -0.21, 0.18, -0.2, 0);
      const g = new T3.ExtrudeGeometry(s, {depth: 0.02, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 6, curveSegments: 20});
      const p = new T3.Mesh(g, red); p.position.set(0, 0.2, 0.64); p.rotation.x = -0.55; kart.add(p);
      const [c, x] = canvas(512, 400);
      x.fillStyle = "#f2f2f0"; x.beginPath(); x.ellipse(256, 200, 236, 176, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#0f1012"; x.font = font(800, 330); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("2", 256, 222);
      const num = new T3.Mesh(new T3.PlaneGeometry(0.2, 0.156), new T3.MeshPhysicalMaterial({map: tex(c, true), transparent: true, roughness: 0.3, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -4}));
      num.position.set(0, 0.22, 0.039); p.add(num);
      const vent = new T3.Mesh(rbox(0.15, 0.1, 0.03, 0.012), black); vent.position.set(0, 0.06, 0.045); p.add(vent);
      for (let k = 0; k < 4; k++) { const sl = new T3.Mesh(new T3.BoxGeometry(0.12, 0.006, 0.004), matte); sl.position.set(0, 0.03 + k * 0.02, 0.062); p.add(sl); }
    }

    // ---------- volante, coluna, pedais ----------
    {
      const sw = new T3.Group(); sw.position.set(0, 0.6, 0.3); sw.rotation.x = -0.95; kart.add(sw);
      sw.add(new T3.Mesh(new T3.TorusGeometry(0.15, 0.02, 16, 64), new T3.MeshStandardMaterial({color: 0x111214, roughness: 0.7, bumpMap: grain, bumpScale: 0.002})));
      sw.add(new T3.Mesh(new T3.CylinderGeometry(0.04, 0.04, 0.045, 24).rotateX(Math.PI / 2), alu));
      [0, 2.3, -2.3].forEach(a => { const sp = new T3.Mesh(rbox(0.13, 0.03, 0.01, 0.004), alu); sp.position.set(Math.cos(a - Math.PI / 2) * 0.078, Math.sin(a - Math.PI / 2) * 0.078, 0); sp.rotation.z = a - Math.PI / 2; sw.add(sp); });
      tube([[0, 0.6, 0.3], [0, 0.42, 0.47], [0, 0.17, 0.62]], 0.014);
      [-0.09, 0.09].forEach(x => { const pd = add(rbox(0.07, 0.12, 0.012, 0.006), alu, x, 0.15, 0.78); pd.rotation.x = -0.6; });
    }

    // ---------- banco concha ----------
    {
      const seat = new T3.Group(); seat.position.set(0.03, 0.08, -0.16); kart.add(seat);
      const sm = new T3.MeshPhysicalMaterial({color: 0x0f1012, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: T3.DoubleSide, bumpMap: grain, bumpScale: 0.0006});
      const prof = smooth([[0.13, 0.0], [0.18, 0.02], [0.2, 0.09], [0.21, 0.24], [0.23, 0.42]], 4).map(([a, b]) => V2(a, b));
      prof.unshift(V2(0.001, 0));
      const g1 = new T3.LatheGeometry(prof, 56, Math.PI * 0.42, Math.PI * 1.16);
      const shell = new T3.Group(); shell.rotation.x = -0.42; seat.add(shell);
      shell.add(new T3.Mesh(g1, sm));
      const o = new T3.Mesh(g1, sm); o.scale.set(1.07, 1, 1.07); o.position.y = -0.01; shell.add(o);
      const lip = new T3.Mesh(new T3.TorusGeometry(0.236, 0.013, 10, 56, Math.PI * 1.16).rotateX(Math.PI / 2), sm);
      lip.position.y = 0.415; lip.rotation.y = Math.PI * 0.42 - Math.PI / 2; shell.add(lip);
      [-1, 1].forEach(s => tube([[0.03 + s * 0.2, 0.36, -0.34], [s * 0.34, 0.12, -0.5]], 0.01));   // escoras do banco
    }

    // ---------- motor (à direita do piloto) ----------
    {
      const e = new T3.Group(); e.position.set(-0.3, 0.09, -0.32); kart.add(e);
      const part = (geo, mat, x, y, z) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); e.add(m); return m; };
      part(rbox(0.19, 0.2, 0.22, 0.025), castAlu, 0, 0.1, 0);
      for (let k = 0; k < 7; k++) part(rbox(0.17 - k * 0.006, 0.007, 0.17 - k * 0.006, 0.003), castAlu, 0, 0.212 + k * 0.016, 0.02);
      part(rbox(0.11, 0.04, 0.11, 0.012), castAlu, 0, 0.33, 0.02);
      part(new T3.CylinderGeometry(0.012, 0.012, 0.04, 12), chrome, 0.03, 0.37, 0.02);
      part(new T3.CylinderGeometry(0.016, 0.012, 0.05, 12), black, 0.03, 0.41, 0.02);         // cachimbo da vela
      part(new T3.CylinderGeometry(0.085, 0.085, 0.05, 36).rotateZ(Math.PI / 2), black, -0.12, 0.12, 0);   // partida retrátil
      part(new T3.TorusGeometry(0.02, 0.008, 8, 20), black, -0.15, 0.12, 0).rotation.y = Math.PI / 2;
      part(rbox(0.16, 0.14, 0.27, 0.035), black, 0.02, 0.45, -0.06);                         // caixa de ar
      part(rbox(0.13, 0.11, 0.15, 0.035), red, 0.03, 0.3, 0.2);                               // tanque
      part(new T3.CylinderGeometry(0.018, 0.018, 0.03, 16), black, 0.03, 0.37, 0.2);
      tube([[-0.26, 0.21, -0.32], [-0.26, 0.17, -0.5], [-0.3, 0.28, -0.7]], 0.022);          // escapamento
      const mf = add(new T3.CylinderGeometry(0.05, 0.05, 0.22, 28), steel, -0.31, 0.3, -0.78); mf.rotation.x = Math.PI / 2 + 0.45;
      add(new T3.CylinderGeometry(0.028, 0.028, 0.02, 20), matte, -0.31, 0.35, -0.88).rotation.x = Math.PI / 2 + 0.45;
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
