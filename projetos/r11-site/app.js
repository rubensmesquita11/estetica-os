(() => {
  const WA = "https://wa.me/5511966771100";
  const $ = id => document.getElementById(id);
  const brl = n => "R$ " + n.toLocaleString("pt-BR");
  const openWA = text => {
    const a = document.createElement("a");
    a.href = WA + "?text=" + encodeURIComponent(text);
    a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  };

  // menu do celular
  const menu = $("menu"), nav = $("nav");
  menu?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", open);
    menu.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  });
  nav?.addEventListener("click", e => { if (e.target.closest("a")) { nav.classList.remove("open"); menu.setAttribute("aria-expanded", false); } });

  // borda do topo ao rolar
  const top = document.querySelector(".top");
  const onScroll = () => top?.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // entrada suave das seções
  const els = document.querySelectorAll(".head, .cat, .card, .rules li, .incl li, .how li, .band-copy");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("rv"); io.observe(el); } });
  }

  // ---------- reserva ----------
  const book = $("book");
  if (book) {
    const date = $("b-data"), hora = $("b-hora"), n = $("b-n"), kit = $("b-kit");
    const CATS = { adulto: ["Bateria adulto", "20 min"], infantil: ["Bateria infantil", "20 min"], mini: ["Mini kart", "7 min"] };
    const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    date.min = iso(new Date());
    const day = () => date.value ? new Date(date.value + "T12:00:00") : null;
    const cat = () => book.querySelector("input[name=cat]:checked").value;
    const unit = () => {
      if (cat() === "mini") return 70;
      const d = day(); if (!d) return null;
      return [0, 6].includes(d.getDay()) ? 110 : 95;
    };
    const fillHours = () => {
      const d = day(), last = d && d.getDay() === 0 ? 19 : 21, keep = hora.value;
      hora.innerHTML = "";
      for (let h = 14; h <= last; h++) hora.add(new Option(h + "h", h + "h"));
      if ([...hora.options].some(o => o.value === keep)) hora.value = keep;
    };
    const pilots = () => Math.min(35, Math.max(1, parseInt(n.value, 10) || 1));
    const update = () => {
      const u = unit(), p = pilots(), k = kit.checked ? 18 : 0;
      if (u == null) { $("b-total").textContent = "—"; $("b-note").textContent = "Escolha o dia para ver o total"; return; }
      $("b-total").textContent = brl((u + k) * p);
      const d = day();
      $("b-note").textContent = `${p} × ${brl(u)}${k ? " + kit" : ""}` + (d && cat() !== "mini" && u === 95 ? " · feriado sai R$110" : "");
    };
    book.querySelectorAll(".stepper button").forEach(b => b.addEventListener("click", () => { n.value = Math.min(35, Math.max(1, pilots() + +b.dataset.d)); update(); }));
    book.addEventListener("input", update); book.addEventListener("change", e => { if (e.target === date) fillHours(); update(); });
    fillHours(); update();
    book.addEventListener("submit", e => {
      e.preventDefault();
      const err = $("b-err");
      if (!date.value) { err.textContent = "Escolha o dia da bateria."; err.hidden = false; date.focus(); return; }
      if (date.value < date.min) { err.textContent = "Escolha uma data de hoje em diante."; err.hidden = false; date.focus(); return; }
      err.hidden = true;
      const [nome, dur] = CATS[cat()], d = day(), p = pilots(), u = unit();
      const dia = d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });
      const who = $("b-nome").value.trim();
      openWA([
        `Oi! Quero reservar uma bateria no R11${who ? ", aqui é " + who : ""}.`,
        `Categoria: ${nome} (${dur})`,
        `Dia: ${dia}`,
        `Horário preferido: ${hora.value}`,
        `Pilotos: ${p}`,
        `Kit luva e balaclava: ${kit.checked ? "sim, " + p : "não, vamos levar"}`,
        `Total estimado no site: ${brl((u + (kit.checked ? 18 : 0)) * p)}`,
      ].join("\n"));
    });
  }

  // ---------- orçamento de grupo ----------
  const calc = $("calc");
  if (calc) {
    const dia = $("g-dia"), n = $("g-n"), kit = $("g-kit");
    const update = () => {
      const fds = dia.value === "fds", u = fds ? 110 : 95, min = fds ? 12 : 10;
      const p = Math.max(1, parseInt(n.value, 10) || 0), k = kit.checked ? 18 : 0;
      $("g-total").textContent = brl((u + k) * p);
      $("g-note").textContent = p < min ? `Mínimo de ${min} pilotos nesse dia` : `${p} × ${brl(u)}${k ? " + kit" : ""}`;
      return { u, p, k, min, fds };
    };
    calc.addEventListener("input", update); calc.addEventListener("change", update); update();
    calc.addEventListener("submit", e => {
      e.preventDefault();
      const { u, p, k, fds } = update(), quem = $("g-quem").value.trim();
      openWA([
        `Oi! Quero uma proposta de ${calc.dataset.kind.toLowerCase()} no R11.`,
        quem ? (calc.dataset.kind === "Aniversário" ? `Aniversariante: ${quem}` : `Empresa: ${quem}`) : "",
        `Dia: ${fds ? "sábado, domingo ou feriado" : "segunda a sexta"}`,
        `Pilotos: ${p}`,
        `Kit luva e balaclava: ${k ? "sim" : "não"}`,
        `Estimativa no site: ${brl((u + k) * p)}`,
        "Qual data e horário vocês têm?",
      ].filter(Boolean).join("\n"));
    });
  }

  // ---------- abas do ranking ----------
  document.querySelectorAll(".board-tabs").forEach(t => t.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    t.querySelectorAll("button").forEach(x => x.setAttribute("aria-selected", x === b));
  }));
})();
