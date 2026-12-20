/* Volta no kart com fotos reais: arraste para os lados e as fotos de frente, lado e traseira
   se fundem enquanto o kart "gira". Funciona com qualquer número de fotos (data-frames);
   com 24 a 36 fotos tiradas em volta do kart, o giro fica contínuo. */
{
  const box = document.getElementById("viewer");
  if (box) {
    const stage = box.querySelector(".stage3d");
    const frames = box.dataset.frames.split(",");
    const n = frames.length;
    const labels = (box.dataset.labels || "").split(",");
    const imgs = frames.map((src, i) => {
      const im = new Image(); im.src = src; im.alt = ""; im.className = "spin-frame"; im.decoding = "async"; im.draggable = false;
      im.style.opacity = i ? 0 : 1; stage.appendChild(im); return im;
    });
    const live = document.createElement("p"); live.className = "sr"; live.setAttribute("aria-live", "polite"); box.appendChild(live);
    box.classList.add("ready");

    let pos = 0, target = null, auto = !matchMedia("(prefers-reduced-motion: reduce)").matches, hold = 0, last = performance.now(), shown = -1;
    const wrap = p => ((p % n) + n) % n;
    const draw = () => {
      const p = wrap(pos), i = Math.floor(p), t = p - i, j = (i + 1) % n;
      const e = t * t * (3 - 2 * t);                   // transição suave entre as fotos
      imgs.forEach((im, k) => { im.style.opacity = k === i ? 1 : k === j ? e : 0; im.style.zIndex = k === j ? 2 : k === i ? 1 : 0; });
      const near = Math.round(p) % n;
      if (near !== shown) { shown = near; live.textContent = labels[near] ? "Vista: " + labels[near] : ""; }
    };

    // arrastar
    let dragX = null, startPos = 0;
    stage.addEventListener("pointerdown", e => { dragX = e.clientX; startPos = pos; target = null; auto = false; stage.setPointerCapture(e.pointerId); box.classList.add("dragging"); });
    stage.addEventListener("pointermove", e => { if (dragX === null) return; pos = startPos - (e.clientX - dragX) / (stage.clientWidth * 0.45); draw(); });
    const end = () => { if (dragX === null) return; dragX = null; target = Math.round(pos); box.classList.remove("dragging"); };
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);

    // botões e teclado
    const btnSpin = document.getElementById("v-spin");
    const setSpin = on => { auto = on; if (btnSpin) { btnSpin.setAttribute("aria-pressed", on); btnSpin.textContent = on ? "Pausar giro" : "Girar sozinho"; } };
    setSpin(auto);
    const goTo = k => { setSpin(false); const p = wrap(pos); let d = k - p; if (d > n / 2) d -= n; if (d < -n / 2) d += n; target = pos + d; };
    btnSpin?.addEventListener("click", () => setSpin(!auto));
    [["v-front", 0], ["v-side", 1], ["v-back", 2]].forEach(([id, k]) => document.getElementById(id)?.addEventListener("click", () => goTo(k)));
    box.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      setSpin(false); target = Math.round(target ?? pos) + (e.key === "ArrowRight" ? 1 : -1); e.preventDefault();
    });

    // giro automático: para em cada ângulo e passa para o próximo
    let visible = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (visible) {
        if (target !== null) { pos += (target - pos) * Math.min(1, dt * 9); if (Math.abs(target - pos) < 0.002) { pos = target; target = null; } draw(); }
        else if (auto && dragX === null) {
          const frac = wrap(pos) % 1;
          if (frac < 0.001 || frac > 0.999) { hold += dt; if (hold > 1.8) { hold = 0; pos += 0.002; } }
          else { pos += dt / 0.9; if (wrap(pos) % 1 < dt / 0.9) pos = Math.round(pos); }
          draw();
        }
      }
      requestAnimationFrame(loop);
    };
    draw(); requestAnimationFrame(loop);
  }
}
