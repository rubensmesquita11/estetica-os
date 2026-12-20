const WORDMARK = "data:image/svg+xml;charset=utf-8,%3C%3Fxml%20version%3D%221.0%22%20encoding%3D%22UTF-8%22%3F%3E%0A%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20640%20103.28%22%20width%3D%22640%22%20height%3D%22103.28%22%3E%3Ctitle%3ENOHANG%20wordmark%3C/title%3E%3Cg%20transform%3D%22translate%288.971%2083.282%29%20scale%280.09040%20-0.09040%29%22%20fill%3D%22%23FFFFFF%22%3E%3Cpath%20transform%3D%22translate%280.00%200%29%22%20d%3D%22M122%200V700H165L641%2092V700H692V0H650L173%20608V0Z%22/%3E%3Cpath%20transform%3D%22translate%281234.00%200%29%22%20d%3D%22M419%20-5Q341%20-5%20274.5%2021.5Q208%2048%20158.5%2096.5Q109%20145%2082.0%20209.5Q55%20274%2055%20350Q55%20426%2082.0%20490.5Q109%20555%20158.5%20603.5Q208%20652%20274.5%20678.5Q341%20705%20419%20705Q497%20705%20563.5%20678.5Q630%20652%20679.0%20604.0Q728%20556%20755.5%20491.5Q783%20427%20783%20350Q783%20273%20755.5%20208.5Q728%20144%20679.0%2096.0Q630%2048%20563.5%2021.5Q497%20-5%20419%20-5ZM419%2042Q486%2042%20543.0%2065.0Q600%2088%20642.0%20130.0Q684%20172%20707.5%20228.0Q731%20284%20731%20350Q731%20417%20707.5%20472.5Q684%20528%20642.0%20570.0Q600%20612%20543.0%20635.0Q486%20658%20419%20658Q352%20658%20295.0%20635.0Q238%20612%20195.5%20570.0Q153%20528%20129.5%20472.5Q106%20417%20106%20350Q106%20284%20129.5%20228.0Q153%20172%20195.5%20130.0Q238%2088%20295.0%2065.0Q352%2042%20419%2042Z%22/%3E%3Cpath%20transform%3D%22translate%282492.00%200%29%22%20d%3D%22M641%200V333H173V0H122V700H173V378H641V700H692V0Z%22/%3E%3Cpath%20transform%3D%22translate%283726.00%200%29%22%20d%3D%22M732.38%200.00%20L667.62%200.00%20L352.50%20634.78%20L37.38%200.00%20L-27.38%200.00%20L320.12%20700.00%20L352.50%20700.00%20L384.88%20700.00Z%22/%3E%3Cpath%20transform%3D%22translate%284851.00%200%29%22%20d%3D%22M122%200V700H165L641%2092V700H692V0H650L173%20608V0Z%22/%3E%3Cpath%20transform%3D%22translate%286085.00%200%29%22%20d%3D%22M421%20-5Q342%20-5%20275.0%2021.5Q208%2048%20158.5%2096.0Q109%20144%2082.0%20208.5Q55%20273%2055.0%20350.0Q55%20427%2082.0%20491.5Q109%20556%20159.0%20604.0Q209%20652%20275.5%20678.5Q342%20705%20422%20705Q498%20705%20563.0%20681.0Q628%20657%20674%20609L642%20575Q596%20620%20541.5%20639.0Q487%20658%20423%20658Q355%20658%20297.0%20635.0Q239%20612%20196.0%20570.0Q153%20528%20129.5%20472.0Q106%20416%20106.0%20350.0Q106%20284%20129.5%20228.0Q153%20172%20196.0%20130.0Q239%2088%20297.0%2065.0Q355%2042%20423%2042Q485%2042%20541%2061Q584%2076%20622%20106V347H671V85Q624%2040%20558.5%2017.5Q493%20-5%20421%20-5Z%22/%3E%3C/g%3E%3C/svg%3E";
/* Pouch Nohang em 3D (three.js r147).
   Silhueta medida do mockup oficial; corpo estufado com costura achatada, vincos no alumínio,
   rótulo impresso acompanhando a curva, bico com tampa rosqueada e gotas de água. */
{
  const box = document.getElementById("viewer");
  const fallback = () => box && box.classList.add("nogl");

  // meia-largura do corpo (unidades), de cima para baixo, medida do mockup a cada 6 px
  const PROF = [0.805,0.856,0.878,0.908,0.929,0.946,0.958,0.972,0.981,0.988,0.993,0.998,1.0,1.0,1.0,1.0,0.998,0.996,0.996,0.995,0.993,0.991,0.991,0.99,0.988,0.986,0.984,0.984,0.981,0.979,0.979,0.976,0.976,0.972,0.97,0.967,0.967,0.964,0.962,0.96,0.958,0.956,0.955,0.953,0.951,0.95,0.948,0.946,0.944,0.943,0.939,0.937,0.936,0.934,0.934,0.934,0.936,0.936,0.936,0.929,0.924,0.922,0.92,0.92,0.918,0.918,0.915,0.915,0.913,0.913,0.911,0.91,0.91,0.91,0.908,0.908,0.908,0.908,0.908,0.908,0.908,0.91,0.911,0.911,0.911,0.915,0.915,0.916,0.916,0.92,0.922,0.922,0.924,0.925,0.927,0.929,0.929,0.932,0.932,0.934,0.937,0.937,0.939,0.941,0.941,0.941,0.944,0.944,0.946,0.948,0.948,0.95,0.951,0.951,0.951,0.951,0.95,0.946,0.943,0.936,0.924,0.911,0.894,0.868];
  const STEP = 0.02087, HB = STEP * (PROF.length - 1), YT = HB / 2, YB = -HB / 2;
  // laterais mais retas: suaviza o perfil e reduz a "cintura" da foto, que num pouch cheio parece amassado
  {
    const src = PROF.slice(), n = src.length, mid = 0.955;
    for (let i = 12; i < n - 6; i++) {
      let sum = 0, c = 0;
      for (let j = Math.max(0, i - 12); j <= Math.min(n - 1, i + 12); j++) { sum += src[j]; c++; }
      const sm = sum / c, w = Math.min(1, (i - 12) / 6, (n - 6 - i) / 6);
      PROF[i] = src[i] * (1 - w) + (mid + (sm - mid) * 0.3) * w;
    }
  }

  // contorno fechado
  const OUT = [];
  OUT.push([-0.62, YT + 0.018], [0, YT + 0.024], [0.62, YT + 0.018]);
  PROF.forEach((hw, i) => OUT.push([hw, YT - i * STEP]));
  OUT.push([0.78, YB - 0.022], [0, YB - 0.026], [-0.78, YB - 0.022]);
  for (let i = PROF.length - 1; i >= 0; i--) OUT.push([-PROF[i], YT - i * STEP]);
  const CY = 0.02;                                         // centro do mapeamento radial

  // distância do centro até a borda numa direção
  function edge(th) {
    const dx = Math.cos(th), dy = Math.sin(th); let best = 9;
    for (let i = 0; i < OUT.length; i++) {
      const [ax, ay] = OUT[i], [bx, by] = OUT[(i + 1) % OUT.length];
      const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const qx = ax, qy = ay - CY;
      const t = (qx * ey - qy * ex) / den, u = (qx * dy - qy * dx) / den;
      if (t > 0 && u >= 0 && u <= 1 && t < best) best = t;
    }
    return best;
  }

  // ruído suave para vincos
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1;

  const SEAM = 0.075, TH = 0.25, L = 0.42;
  // altura (z) da face num ponto, dada a distância até a borda (e)
  function height(x, y, e) {
    const yn = (y - YB) / HB;
    // filme abraçando a base do bico (a peça plástica soldada na costura de cima)
    // a base do bico é uma peça em forma de canoa, tão grossa quanto o gargalo; o filme a envolve
    const ax = Math.abs(x) / 0.52, near = Math.min(1, Math.max(0, (yn - 0.885) / 0.115));
    const hug = ax < 1 ? 0.215 * (1 - ax ** 1.7) ** 0.75 * near * near * (3 - 2 * near) : 0;
    if (e < SEAM) return Math.max(0.004 + 0.0015 * Math.sin(x * 160 + y * 160), hug);
    const k = Math.min(1, (e - SEAM) / L);
    // cheio no corpo; no ombro de cima o filme afina até a costura, como num pouch de verdade
    const sh = Math.max(0, (yn - 0.8) / 0.2);
    const fill = 1 - 0.62 * sh ** 1.4;
    let z = Math.max(0.004 + TH * fill * Math.sin(k * Math.PI / 2) ** 0.5, hug);
    return z;
  }

  if (!box || !window.THREE) fallback();
  else start().catch(e => { console.error(e); fallback(); });

  async function start() {
    const T3 = THREE, NAVY = "#0F2340";
    const renderer = new T3.WebGLRenderer({antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T3.sRGBEncoding;
    renderer.toneMapping = T3.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    box.querySelector(".stage3d").appendChild(renderer.domElement);

    // estúdio fotográfico: fundo escuro e softboxes, para reflexos de foto de produto
    const studio = new T3.Scene(); studio.background = new T3.Color(0x23272f);
    const soft = (w, h, x, y, z, i) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({color: new T3.Color(i, i, i), side: T3.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
    soft(7, 4, -3, 6, 4, 2.6);     // softbox grande, alto à esquerda
    soft(1.2, 9, 6.5, 0, 1.5, 2.4); // faixa de recorte à direita
    soft(1.2, 9, -6.5, 0, 1.5, 1.2); // faixa fraca à esquerda
    soft(1.2, 9, 0, 0, -7, 1.6);   // faixa atrás, para o verso
    soft(10, 2, 0, -6, 2, 0.3);    // rebatedor de baixo
    const pm = new T3.PMREMGenerator(renderer);
    const scene = new T3.Scene(); scene.environment = pm.fromScene(studio, 0.02).texture;
    const camera = new T3.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0.22, 7.1);
    const key = new T3.DirectionalLight(0xffffff, 1.0); key.position.set(-3, 5, 5); scene.add(key);
    const rimL = new T3.DirectionalLight(0xdfe8ff, 1.0); rimL.position.set(5, 1, -3); scene.add(rimL);
    scene.add(new T3.AmbientLight(0xffffff, 0.12));

    const pouch = new T3.Group(); pouch.position.y = -0.16; scene.add(pouch);

    // rótulos em canvas (cobrem o corpo inteiro e acompanham a curva)
    await Promise.all(["700", "300", "400"].map(w => document.fonts.load(`${w} 64px Montserrat`))).catch(() => {});
    const wordmark = await img(WORDMARK);
    const BW = 2.0, BH = HB + 0.06, BY0 = YB - 0.03, PX = 560;
    const texFrom = draw => {
      const c = document.createElement("canvas"); c.width = BW * PX; c.height = BH * PX;
      const g = c.getContext("2d"); g.fillStyle = NAVY; g.fillRect(0, 0, c.width, c.height);
      const gr = g.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, "rgba(255,255,255,.03)"); gr.addColorStop(1, "rgba(0,0,0,.08)");
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#eef1f6"; g.strokeStyle = "#eef1f6"; draw(g, c.width, c.height);
      // escurece de leve a costura e a borda, como na foto (sombra de contato do filme)
      g.save(); g.beginPath();
      OUT.forEach(([x, y], i) => { const px = (x + BW / 2) / BW * c.width, py = (1 - (y - BY0) / BH) * c.height; i ? g.lineTo(px, py) : g.moveTo(px, py); });
      g.closePath(); g.lineWidth = c.width * 0.09; g.strokeStyle = "rgba(4,10,22,.55)"; g.filter = `blur(${c.width * 0.02}px)`; g.stroke(); g.restore();
      const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
    };
    // proporções medidas no mockup (fração da altura do corpo a partir do topo)
    const front = texFrom((g, cw, ch) => {
      const ww = cw * 0.72, wh = ww * 103.28 / 640;
      g.drawImage(wordmark, (cw - ww) / 2, ch * 0.165, ww, wh);
      sun(g, cw / 2, ch * 0.49, cw * 0.6 / 310);
      g.fillRect(cw * 0.17, ch * 0.668, cw * 0.66, ch * 0.0045);
      g.textAlign = "center"; fit(g, "AFTER PARTY SHOT", 700, cw * 0.59); g.fillText("AFTER PARTY SHOT", cw / 2, ch * 0.735);
      const pw = cw * 0.28, ph = ch * 0.062, px = (cw - pw) / 2, py = ch * 0.79;
      g.lineWidth = ch * 0.0042; rr(g, px, py, pw, ph, ph / 2); g.stroke();
      g.font = `700 ${ph * 0.5}px Montserrat`; g.fillText("40 ML", cw / 2, py + ph * 0.68);
    });
    const back = texFrom((g, cw, ch) => {
      const x0 = cw * 0.16, x1 = cw * 0.84;
      sun(g, cw / 2, ch * 0.15, cw * 0.22 / 310);
      g.textAlign = "center"; g.font = `300 ${cw * 0.05}px Montserrat`; spaced(g, "CHEGOU EM CASA?", cw / 2, ch * 0.225, 0.18);
      g.font = `400 ${cw * 0.038}px Montserrat`; g.fillText("Nohang + um copo de água.", cw / 2, ch * 0.27);
      g.fillRect(x0, ch * 0.305, x1 - x0, 2);
      g.textAlign = "left"; g.font = `700 ${cw * 0.03}px Montserrat`; g.fillText("INGREDIENTES", x0, ch * 0.355);
      g.textAlign = "right"; g.fillText("LOTE 001", x1, ch * 0.355); g.textAlign = "left";
      g.font = `400 ${cw * 0.033}px Montserrat`;
      ["Extrato de cravo", "Vitaminas B1, B6 e B12", "Zinco e magnésio", "Vitamina C"].forEach((t, i) => g.fillText(t, x0, ch * (0.4 + i * 0.04)));
      g.font = `700 ${cw * 0.029}px Montserrat`;
      g.fillText("ZERO AÇÚCAR · SEM ÁLCOOL", x0, ch * 0.59); g.fillText("SEM CORANTE · SEM GÁS", x0, ch * 0.625);
      g.fillRect(x0, ch * 0.66, x1 - x0, 2);
      g.font = `400 ${cw * 0.026}px Montserrat`; g.globalAlpha = 0.85;
      ["Suplemento alimentar líquido · 40 ml.", "Este produto não é um medicamento.", "Não exceder a recomendação diária", "de consumo indicada na embalagem.", "Proibido para menores de 18 anos."].forEach((t, i) => g.fillText(t, x0, ch * (0.7 + i * 0.034)));
      g.globalAlpha = 1;
    });

    // malha das duas faces (anéis do centro até a borda)
    const NA = 420, NR = 150, edgeR = [];
    for (let a = 0; a < NA; a++) edgeR.push(edge(a / NA * Math.PI * 2));
    const nmap = crinkle(T3);
    const face = (sign, tex) => {
      const pos = [], uv = [], idx = [];
      pos.push(0, CY, sign * height(0, CY, 9)); uv.push(0.5, (CY - BY0) / BH);
      for (let r = 1; r <= NR; r++) {
        const t = r / NR, tt = 1 - (1 - t) ** 1.6;
        for (let a = 0; a < NA; a++) {
          const th = a / NA * Math.PI * 2, R = edgeR[a], x = Math.cos(th) * R * tt, y = CY + Math.sin(th) * R * tt;
          pos.push(x, y, sign * height(x, y, R * (1 - tt)));
          const u = (x + BW / 2) / BW; uv.push(sign > 0 ? u : 1 - u, (y - BY0) / BH);
        }
      }
      for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; sign > 0 ? idx.push(0, 1 + a, 1 + b) : idx.push(0, 1 + b, 1 + a); }
      for (let r = 1; r < NR; r++) for (let a = 0; a < NA; a++) {
        const b = (a + 1) % NA, i0 = 1 + (r - 1) * NA + a, i1 = 1 + (r - 1) * NA + b, i2 = 1 + r * NA + a, i3 = 1 + r * NA + b;
        sign > 0 ? idx.push(i0, i2, i3, i0, i3, i1) : idx.push(i0, i3, i2, i0, i1, i3);
      }
      const g = new T3.BufferGeometry();
      g.setAttribute("position", new T3.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new T3.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new T3.MeshPhysicalMaterial({map: tex, roughness: 0.42, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.75, normalMap: nmap, normalScale: new T3.Vector2(0.03, 0.03)});
      pouch.add(new T3.Mesh(g, m));
    };
    face(1, front); face(-1, back);
    // borda da costura fechando a lateral
    const curve = new T3.CatmullRomCurve3(OUT.slice(2).map(([x, y]) => new T3.Vector3(x, y, 0)), false);   // sem o trecho do topo, onde entra o bico
    pouch.add(new T3.Mesh(new T3.TubeGeometry(curve, 500, 0.0055, 6, false), new T3.MeshPhysicalMaterial({color: NAVY, roughness: 0.4, clearcoat: 1})));

    // bico: base presa na costura, gargalo com flanges, anel de lacre e tampa rosqueada
    const black = new T3.MeshPhysicalMaterial({color: 0x0c0c0e, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.7});
    const ribbed = new T3.MeshPhysicalMaterial({color: 0x0e0e10, roughness: 0.6, clearcoat: 0.3, envMapIntensity: 0.6});
    const top = YT + 0.02;
    const add = (geo, mat, y) => { const m = new T3.Mesh(geo, mat); m.position.y = y; pouch.add(m); return m; };
    const boat = add(new T3.SphereGeometry(1, 64, 32), black, top - 0.04); boat.scale.set(0.5, 0.1, 0.205);
    add(new T3.CylinderGeometry(0.17, 0.205, 0.12, 48), black, top + 0.04);
    add(new T3.CylinderGeometry(0.235, 0.235, 0.03, 64), black, top + 0.1);
    add(new T3.CylinderGeometry(0.16, 0.16, 0.06, 48), black, top + 0.145);
    add(new T3.CylinderGeometry(0.235, 0.235, 0.03, 64), black, top + 0.18);
    add(new T3.CylinderGeometry(0.245, 0.25, 0.06, 64), black, top + 0.225);
    const capG = new T3.CylinderGeometry(0.235, 0.245, 0.4, 120, 8);
    const p = capG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      if (Math.hypot(x, z) < 0.1 || Math.abs(y) > 0.18) continue;
      const k = 1 + 0.03 * Math.max(0, Math.cos(Math.atan2(z, x) * 30)) ** 2;
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    capG.computeVertexNormals();
    add(capG, ribbed, top + 0.465);
    add(new T3.CylinderGeometry(0.215, 0.235, 0.025, 64), black, top + 0.675);


    // sombra de contato
    const sc = document.createElement("canvas"); sc.width = sc.height = 256;
    const sg = sc.getContext("2d"), grd = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, "rgba(15,35,64,.42)"); grd.addColorStop(0.5, "rgba(15,35,64,.12)"); grd.addColorStop(1, "rgba(15,35,64,0)");
    sg.fillStyle = grd; sg.fillRect(0, 0, 256, 256);
    const shadow = new T3.Mesh(new T3.PlaneGeometry(3.2, 0.9), new T3.MeshBasicMaterial({map: new T3.CanvasTexture(sc), transparent: true, depthWrite: false}));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = YB - 0.48; scene.add(shadow);

    // controles
    const controls = new T3.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.25, 0);
    controls.enableDamping = true; controls.enablePan = false;
    controls.minDistance = 4; controls.maxDistance = 10;
    controls.minPolarAngle = Math.PI * 0.3; controls.maxPolarAngle = Math.PI * 0.6;
    const hero = box.dataset.mode === "hero";
    if (hero) {                    // no topo da página: só gira para os lados, sem zoom, e o dedo ainda rola a página
      controls.enableZoom = false;
      controls.minPolarAngle = controls.maxPolarAngle = Math.atan2(Math.hypot(camera.position.z, camera.position.x), camera.position.y - controls.target.y);
      renderer.domElement.style.touchAction = "pan-y";
    }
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
    document.getElementById("v-back")?.addEventListener("click", () => goTo(Math.PI));
    box.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const a = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
      goTo(a + (e.key === "ArrowLeft" ? -0.4 : 0.4)); e.preventDefault();
    });

    const stage = box.querySelector(".stage3d");
    const size = () => { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(size); ro.observe(stage); size();
    box.classList.add("ready");

    const v = new T3.Vector3();
    let visible = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);   // não desenha fora da tela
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

  // textura de amassado fino do alumínio
  function crinkle(T3) {
    const n = 512, c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"), id = g.createImageData(n, n), hgt = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) hgt[y * n + x] = fbm(x / 22, y / 22) + 0.35 * fbm(x / 6, y / 6);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = hgt[y * n + (x + 1) % n] - hgt[y * n + (x - 1 + n) % n], dy = hgt[((y + 1) % n) * n + x] - hgt[((y - 1 + n) % n) * n + x];
      const i = (y * n + x) * 4; id.data[i] = 128 - dx * 300; id.data[i + 1] = 128 - dy * 300; id.data[i + 2] = 255; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(2, 2.6);
    return t;
  }
  function img(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fit(g, t, w, target) { g.font = `${w} 100px Montserrat`; const s = 100 * target / g.measureText(t).width; g.font = `${w} ${s}px Montserrat`; }
  function spaced(g, t, x, y, ls) { const em = parseFloat(g.font.split(" ")[1]); const ws = [...t].map(c => g.measureText(c).width + em * ls); const tot = ws.reduce((a, b) => a + b, 0) - em * ls; let cx = x - tot / 2; const al = g.textAlign; g.textAlign = "left"; [...t].forEach((c, i) => { g.fillText(c, cx, y); cx += ws[i]; }); g.textAlign = al; }
  // sol do manual (paths do icone-sol.svg); (cx, cy) = centro da linha do horizonte; k = escala
  function sun(g, cx, cy, k) {
    g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-200, -152);
    ["M140 140A60 60 0 0 1 260 140Z", "M319.67 129.24L318 117.36L278.39 122.92L280.06 134.81Z", "M298.26 70.85L290.87 61.39L259.35 86.02L266.73 95.48Z", "M258 34.77L247.21 29.51L229.68 65.47L240.46 70.73Z", "M206 20L194 20L194 60L206 60Z", "M152.79 29.51L142 34.77L159.54 70.73L170.32 65.47Z", "M109.13 61.39L101.74 70.85L133.27 95.48L140.65 86.02Z", "M82 117.36L80.33 129.24L119.94 134.81L121.61 122.92Z"].forEach(d => g.fill(new Path2D(d)));
    g.fillRect(45, 146, 310, 12); g.restore();
  }
}
