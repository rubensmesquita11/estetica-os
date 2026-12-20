/* Kart do R11 em 3D (three.js r147).
   Modelado a partir da foto do kart nº 2 da pista: para-choque preto envolvendo o kart inteiro,
   carenagens vermelhas com painel branco, painel frontal com número, banco concha, volante,
   motor do lado direito e para-lamas traseiros vermelhos. Medidas aproximadas em metros. */
{
  const box = document.getElementById("viewer");
  const fallback = () => box && box.classList.add("nogl");
  if (!box || !window.THREE) fallback();
  else start().catch(e => { console.error(e); fallback(); });

  async function start() {
    const T3 = THREE, RED = 0xD90F16;
    if (T3.ColorManagement) T3.ColorManagement.legacyMode = false;   // cores em sRGB, como na foto
    const renderer = new T3.WebGLRenderer({antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T3.sRGBEncoding;
    renderer.toneMapping = T3.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    const stage = box.querySelector(".stage3d");
    stage.appendChild(renderer.domElement);

    // estúdio: softboxes para reflexos de foto de produto
    const studio = new T3.Scene(); studio.background = new T3.Color(0x1d2026);
    const soft = (w, h, x, y, z, i) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({color: new T3.Color(i, i, i), side: T3.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
    soft(8, 3, 0, 7, 0, 2.8);       // teto de luz
    soft(6, 3, -5, 3, 4, 2.0);      // softbox frontal esquerda
    soft(1.5, 8, 6, 1, 1, 2.2);     // faixa de recorte à direita
    soft(1.5, 8, -6, 1, -3, 1.2);
    soft(8, 2, 0, 2, -7, 1.4);      // faixa atrás
    const pm = new T3.PMREMGenerator(renderer);
    const scene = new T3.Scene(); scene.environment = pm.fromScene(studio, 0.02).texture;
    const camera = new T3.PerspectiveCamera(28, 1, 0.1, 100);
    const key = new T3.DirectionalLight(0xffffff, 1.1); key.position.set(-3, 6, 4); scene.add(key);
    const rim = new T3.DirectionalLight(0xffffff, 0.7); rim.position.set(4, 3, -4); scene.add(rim);
    scene.add(new T3.AmbientLight(0xffffff, 0.15));

    // materiais
    const red = new T3.MeshPhysicalMaterial({color: RED, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.7});
    const black = new T3.MeshPhysicalMaterial({color: 0x101113, roughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.45, envMapIntensity: 0.6});
    const matte = new T3.MeshStandardMaterial({color: 0x17181b, roughness: 0.8});
    const rubber = new T3.MeshStandardMaterial({color: 0x141414, roughness: 0.92});
    const steel = new T3.MeshStandardMaterial({color: 0xd6d8dc, metalness: 1, roughness: 0.28});
    const alu = new T3.MeshStandardMaterial({color: 0xa9adb4, metalness: 0.9, roughness: 0.42});
    const rimMat = new T3.MeshStandardMaterial({color: 0x3a3d43, metalness: 0.85, roughness: 0.35});
    const white = new T3.MeshPhysicalMaterial({color: 0xf4f4f2, roughness: 0.35, clearcoat: 1});

    const kart = new T3.Group(); scene.add(kart);
    const add = (geo, mat, x = 0, y = 0, z = 0, parent = kart) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

    // ---------- ajudantes de forma ----------
    const rrect = (s, x0, y0, x1, y1, r) => {
      s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
      s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1);
      s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
      return s;
    };
    // caixa arredondada: w (x) × h (y) × d (z), raio r
    const rbox = (w, h, d, r) => {
      const c = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
      const s = rrect(new T3.Shape(), -w / 2 + c, -h / 2 + c, w / 2 - c, h / 2 - c, Math.min(c * 0.6, (w / 2 - c) * 0.9, (h / 2 - c) * 0.9) + 0.0001);
      const g = new T3.ExtrudeGeometry(s, {depth: Math.max(0.001, d - 2 * c), bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 5, curveSegments: 10});
      g.center(); return g;
    };
    // perfil lateral (pontos z,y) extrudado na largura (x), centrado em x
    const side = (pts, width, bevel = 0.02) => {
      const s = new T3.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
      const g = new T3.ExtrudeGeometry(s, {depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12});
      g.rotateY(-Math.PI / 2); g.translate((width - 2 * bevel) / 2, 0, 0); return g;
    };
    const smooth = (pts, n = 6) => {           // Catmull-Rom para perfis suaves
      const c = new T3.SplineCurve(pts.map(([a, b]) => new T3.Vector2(a, b)));
      return c.getPoints(pts.length * n).map(p => [p.x, p.y]);
    };

    // ---------- rodas ----------
    const wheel = (R, w, x, z) => {
      const rr = R * 0.56, h = w / 2, b = 0.028;
      const prof = [[rr, -h], [R - b, -h], [R - b * 0.3, -h + b * 0.25], [R, -h + b], [R, h - b], [R - b * 0.3, h - b * 0.25], [R - b, h], [rr, h]].map(([a, c]) => new T3.Vector2(a, c));
      const g = new T3.Group(); g.position.set(x, R, z); kart.add(g);
      const tire = new T3.Mesh(new T3.LatheGeometry(prof, 64), rubber); tire.rotation.z = Math.PI / 2; g.add(tire);
      const rimG = new T3.CylinderGeometry(rr, rr, w * 0.86, 40); rimG.rotateZ(Math.PI / 2); g.add(new T3.Mesh(rimG, rimMat));
      const capG = new T3.CylinderGeometry(rr * 0.42, rr * 0.5, 0.03, 24); capG.rotateZ(Math.PI / 2);
      const cap = new T3.Mesh(capG, steel); cap.position.x = Math.sign(x) * (w * 0.43 + 0.012); g.add(cap);
      for (let k = 0; k < 4; k++) {           // porcas
        const a = k * Math.PI / 2 + Math.PI / 4, nut = new T3.Mesh(new T3.CylinderGeometry(0.009, 0.009, 0.02, 6), steel);
        nut.rotation.z = Math.PI / 2; nut.position.set(Math.sign(x) * (w * 0.43 + 0.02), Math.sin(a) * rr * 0.62, Math.cos(a) * rr * 0.62); g.add(nut);
      }
      return g;
    };
    const FR = 0.13, RR = 0.14, FZ = 0.62, RZ = -0.6;
    wheel(FR, 0.13, 0.46, FZ); wheel(FR, 0.13, -0.46, FZ);
    wheel(RR, 0.2, 0.5, RZ); wheel(RR, 0.2, -0.5, RZ);

    // eixo traseiro, chassi e assoalho
    const axle = new T3.CylinderGeometry(0.022, 0.022, 1.0, 16); axle.rotateZ(Math.PI / 2); add(axle, steel, 0, RR, RZ);
    const disc = new T3.CylinderGeometry(0.09, 0.09, 0.012, 32); disc.rotateZ(Math.PI / 2); add(disc, steel, 0.2, RR, RZ);
    const tube = (pts, r = 0.016) => add(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => new T3.Vector3(...p))), 40, r, 10), steel);
    [-1, 1].forEach(s => {
      tube([[s * 0.24, 0.07, 0.88], [s * 0.28, 0.07, 0.3], [s * 0.32, 0.07, -0.2], [s * 0.34, 0.08, -0.66]]);
      tube([[s * 0.26, 0.07, FZ], [s * 0.4, FR, FZ]], 0.014);          // pontas de eixo dianteiras
    });
    add(rbox(0.52, 0.02, 1.5, 0.008), matte, 0, 0.055, 0.05);

    // ---------- para-choque envolvente ----------
    {
      const X = 0.7, ZF = 1.05, ZB = -0.97, T = 0.07;
      const ring = (x, zf, zb, rf, rb) => {
        const s = new T3.Shape();
        s.moveTo(-x + rf, -zf); s.lineTo(x - rf, -zf); s.quadraticCurveTo(x, -zf, x, -zf + rf);
        s.lineTo(x, -zb - rb); s.quadraticCurveTo(x, -zb, x - rb, -zb); s.lineTo(-x + rb, -zb);
        s.quadraticCurveTo(-x, -zb, -x, -zb - rb); s.lineTo(-x, -zf + rf); s.quadraticCurveTo(-x, -zf, -x + rf, -zf);
        return s;
      };
      const outer = ring(X, ZF, ZB, 0.36, 0.26);
      const inner = ring(X - T, ZF - T, ZB + T, 0.3, 0.2);
      outer.holes.push(new T3.Path(inner.getPoints(24).reverse()));
      const g = new T3.ExtrudeGeometry(outer, {depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 6, curveSegments: 28});
      g.rotateX(-Math.PI / 2);
      add(g, black, 0, 0.06, 0);
      // parafusos
      outer.getSpacedPoints(40).forEach(p => {
        const len = Math.hypot(p.x, p.y) || 1;
        const b = new T3.Mesh(new T3.SphereGeometry(0.011, 12, 8), steel);
        b.position.set(p.x + p.x / len * 0.026, 0.1, -p.y + -p.y / len * 0.026); kart.add(b);
      });
    }

    // ---------- carenagens laterais (pontões) ----------
    const decal = (w, h, draw) => {
      const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w);
      draw(c.getContext("2d"), c.width, c.height);
      const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return new T3.MeshPhysicalMaterial({map: t, transparent: true, roughness: 0.35, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -4});
    };
    await Promise.all(["800 100px Archivo", "700 100px Archivo"].map(f => document.fonts.load(f))).catch(() => {});
    const font = (w, px) => `${w} ${px}px Archivo, Arial, sans-serif`;
    const sideDecal = decal(0.62, 0.15, (g, W, H) => {
      g.fillStyle = "#f4f4f2"; g.beginPath(); g.moveTo(W * 0.06, H * 0.08); g.lineTo(W * 0.98, H * 0.08); g.lineTo(W * 0.92, H * 0.92); g.lineTo(0, H * 0.92); g.closePath(); g.fill();
      g.fillStyle = "#D90F16"; g.font = font(800, H * 0.62); g.textBaseline = "middle";
      g.save(); g.translate(W * 0.1, H * 0.53); g.transform(1, 0, -0.18, 1, 0, 0); g.fillText("R11", 0, 0); g.restore();
      g.fillStyle = "#121316"; g.font = font(700, H * 0.24);
      g.fillText("KART INDOOR", W * 0.47, H * 0.54);
    });
    [-1, 1].forEach(s => {
      const pod = side(smooth([[-0.16, 0.08], [-0.17, 0.2], [-0.05, 0.27], [0.25, 0.27], [0.4, 0.21], [0.44, 0.13], [0.42, 0.08]]).concat([[-0.16, 0.08]]), 0.2, 0.03);
      add(pod, red, s * 0.45, 0, 0);
      const d = new T3.Mesh(new T3.PlaneGeometry(0.56, 0.135), sideDecal);
      d.scale.setScalar(0.8); d.position.set(s * 0.553, 0.19, 0.13); d.rotation.y = s * Math.PI / 2; kart.add(d);
    });

    // para-lamas traseiros vermelhos
    [-1, 1].forEach(s => {
      const g = new T3.CylinderGeometry(RR + 0.05, RR + 0.05, 0.25, 40, 1, false, Math.PI * 0.42, Math.PI * 0.86);
      g.rotateZ(Math.PI / 2);
      add(g, red, s * 0.5, RR, RZ);
    });

    // ---------- bico dianteiro ----------
    add(side(smooth([[0.74, 0.08], [0.74, 0.22], [0.86, 0.21], [0.96, 0.17], [1.0, 0.12], [1.0, 0.08]]).concat([[0.74, 0.08]]), 0.6, 0.03), red, 0, 0, 0);
    add(side([[0.76, 0.07], [0.76, 0.13], [1.03, 0.12], [1.03, 0.07]], 0.4, 0.02), black, 0, 0, 0);  // tomada de ar preta
    const noseDecal = decal(0.5, 0.12, (g, W, H) => {
      g.fillStyle = "#f4f4f2"; g.beginPath(); g.moveTo(0, H * 0.25); g.lineTo(W, H * 0.25); g.lineTo(W * 0.9, H * 0.75); g.lineTo(W * 0.1, H * 0.75); g.closePath(); g.fill();
      g.fillStyle = "#121316"; g.font = font(800, H * 0.36); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("R11", W / 2, H * 0.52);
    });
    { const d = new T3.Mesh(new T3.PlaneGeometry(0.5, 0.12), noseDecal); d.scale.setScalar(0.85); d.position.set(0, 0.215, 0.88); d.rotation.x = -Math.PI / 2 + 0.38; kart.add(d); }

    // painel frontal com número (sobe até o volante)
    {
      const s = new T3.Shape();
      s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.bezierCurveTo(0.21, 0.18, 0.18, 0.34, 0.1, 0.4); s.lineTo(-0.1, 0.4); s.bezierCurveTo(-0.18, 0.34, -0.21, 0.18, -0.2, 0);
      const g = new T3.ExtrudeGeometry(s, {depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 4, curveSegments: 16});
      const p = new T3.Mesh(g, red); p.position.set(0, 0.2, 0.64); p.rotation.x = -0.55; kart.add(p);
      const num = decal(0.26, 0.2, (c, W, H) => {
        c.fillStyle = "#f4f4f2"; c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.46, H * 0.44, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#121316"; c.font = font(800, H * 0.8); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("2", W / 2, H * 0.55);
      });
      const n = new T3.Mesh(new T3.PlaneGeometry(0.2, 0.15), num); n.position.set(0, 0.22, 0.036); p.add(n);
      const blk = new T3.Mesh(rbox(0.14, 0.12, 0.03, 0.01), black); blk.position.set(0, 0.04, 0.045); p.add(blk);
    }

    // ---------- volante ----------
    {
      const sw = new T3.Group(); sw.position.set(0, 0.6, 0.3); sw.rotation.x = -0.95; kart.add(sw);
      sw.add(new T3.Mesh(new T3.TorusGeometry(0.15, 0.019, 14, 48), matte));
      sw.add(new T3.Mesh(new T3.CylinderGeometry(0.035, 0.035, 0.04, 20).rotateX(Math.PI / 2), alu));
      [0, 2.2, -2.2].forEach(a => { const sp = new T3.Mesh(new T3.BoxGeometry(0.13, 0.024, 0.012), alu); sp.position.set(Math.cos(a - Math.PI / 2) * 0.075, Math.sin(a - Math.PI / 2) * 0.075, 0); sp.rotation.z = a - Math.PI / 2; sw.add(sp); });
      tube([[0, 0.6, 0.3], [0, 0.42, 0.47], [0, 0.12, 0.72]], 0.014);
      // pedais
      [-0.08, 0.08].forEach(x => { const pd = add(rbox(0.07, 0.11, 0.015, 0.006), alu, x, 0.13, 0.78); pd.rotation.x = -0.5; });
    }

    // ---------- banco concha ----------
    {
      const seat = new T3.Group(); seat.position.set(0.03, 0.08, -0.16); kart.add(seat);
      const sm = new T3.MeshPhysicalMaterial({color: 0x101113, roughness: 0.4, clearcoat: 0.7, side: T3.DoubleSide, envMapIntensity: 0.6});
      // concha: perfil em L (assento + encosto) girado em meia volta, aberto para a frente
      const prof = smooth([[0.13, 0.0], [0.17, 0.02], [0.19, 0.08], [0.2, 0.2], [0.21, 0.32]], 4).map(([a, b]) => new T3.Vector2(a, b));
      prof.unshift(new T3.Vector2(0.001, 0));
      const prof2 = smooth([[0.13, 0.0], [0.18, 0.02], [0.2, 0.09], [0.21, 0.24], [0.23, 0.42]], 4).map(([a, b]) => new T3.Vector2(a, b));
      prof2.unshift(new T3.Vector2(0.001, 0));
      const g1 = new T3.LatheGeometry(prof2, 48, Math.PI * 0.42, Math.PI * 1.16);
      const shell = new T3.Group(); shell.rotation.x = -0.42; seat.add(shell);
      shell.add(new T3.Mesh(g1, sm));
      const outer = new T3.Mesh(g1, sm); outer.scale.set(1.08, 1, 1.08); outer.position.y = -0.01; shell.add(outer);
      const rimG = new T3.TorusGeometry(0.24, 0.012, 8, 48, Math.PI * 1.16); rimG.rotateX(Math.PI / 2);
      const rim2 = new T3.Mesh(rimG, sm); rim2.position.y = 0.415; rim2.rotation.y = Math.PI * 0.42 - Math.PI / 2; shell.add(rim2);
    }

    // ---------- motor (lado direito do piloto) ----------
    {
      const e = new T3.Group(); e.position.set(-0.32, 0.1, -0.32); kart.add(e);
      const block = new T3.Mesh(rbox(0.19, 0.2, 0.22, 0.02), alu); block.position.y = 0.1; e.add(block);
      for (let k = 0; k < 6; k++) { const f = new T3.Mesh(new T3.BoxGeometry(0.17, 0.008, 0.17), alu); f.position.set(0, 0.215 + k * 0.018, 0.02); e.add(f); }
      const head = new T3.Mesh(rbox(0.12, 0.04, 0.12, 0.012), alu); head.position.set(0, 0.33, 0.02); e.add(head);
      const air = new T3.Mesh(rbox(0.16, 0.13, 0.26, 0.03), black); air.position.set(0.02, 0.43, -0.04); e.add(air);
      const recoil = new T3.Mesh(new T3.CylinderGeometry(0.08, 0.08, 0.05, 32).rotateZ(Math.PI / 2), black); recoil.position.set(-0.11, 0.13, 0); e.add(recoil);
      const tank = new T3.Mesh(rbox(0.13, 0.11, 0.14, 0.03), red); tank.position.set(0.03, 0.3, 0.2); e.add(tank);
      const ex = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3([[0.04, 0.12, -0.08], [0.06, 0.1, -0.25], [0.02, 0.2, -0.42]].map(p => new T3.Vector3(...p))), 30, 0.022, 12), steel); e.add(ex);
      const muffler = new T3.Mesh(new T3.CylinderGeometry(0.045, 0.045, 0.2, 24), steel); muffler.rotation.x = Math.PI / 2 + 0.4; muffler.position.set(0.02, 0.22, -0.48); e.add(muffler);
    }

    // sombra de contato
    {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g = c.getContext("2d"), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, "rgba(14,15,17,.55)"); grd.addColorStop(0.55, "rgba(14,15,17,.2)"); grd.addColorStop(1, "rgba(14,15,17,0)");
      g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
      const sh = new T3.Mesh(new T3.PlaneGeometry(2.4, 2.9), new T3.MeshBasicMaterial({map: new T3.CanvasTexture(c), transparent: true, depthWrite: false}));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; kart.add(sh);
    }

    // ---------- câmera e controles ----------
    const controls = new T3.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.22, 0.02);
    const DIST = 4.2, START = 0.75, POLAR = 1.2;
    camera.position.set(Math.sin(START) * Math.sin(POLAR) * DIST, 0.22 + Math.cos(POLAR) * DIST, Math.cos(START) * Math.sin(POLAR) * DIST);
    controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;
    controls.minPolarAngle = Math.PI * 0.2; controls.maxPolarAngle = Math.PI * 0.47;
    renderer.domElement.style.touchAction = "pan-y";               // no celular o dedo ainda rola a página
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let spinOn = !reduce, turn = null, idle;
    controls.autoRotate = spinOn; controls.autoRotateSpeed = 1.6;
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

    const size = () => { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height;
      camera.position.setLength && fitDist(r.width / r.height); camera.updateProjectionMatrix(); };
    // em telas estreitas a câmera recua para o kart caber inteiro
    const fitDist = asp => { const d = asp < 1 ? DIST * Math.min(1.5, 1.05 / asp) : DIST; const v = camera.position.clone().sub(controls.target).setLength(d); camera.position.copy(controls.target).add(v); };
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
