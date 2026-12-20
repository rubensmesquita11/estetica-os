{
  // Para a versão no ar: endpoints que gravam a fila e os contatos de parceiros (ex.: Supabase).
  const WAITLIST_ENDPOINT = "";
  const PARTNER_ENDPOINT = "";

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const post = async (url, data) => { try { return (await fetch(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(data)})).ok; } catch { return false; } };

  // menu no celular
  const menu = $("menu"), nav = $("nav");
  if (menu) menu.addEventListener("click", () => { const open = nav.classList.toggle("open"); menu.setAttribute("aria-expanded", open); });

  // conteúdo compartilhado
  const ingr = [
    ["Extrato de cravo", "Rico em polifenóis, ingrediente estudado em pesquisas recentes."],
    ["B1, B6 e B12", "Vitaminas do complexo B, que auxiliam no metabolismo energético."],
    ["Zinco", "Auxilia no funcionamento normal do sistema imune."],
    ["Magnésio", "Auxilia no funcionamento muscular."],
    ["Vitamina C", "Antioxidante: auxilia na proteção contra os radicais livres."]
  ];
  const faq = [
    ["Nohang cura ressaca?", "Não. Nenhum suplemento cura ou previne ressaca, e quem promete isso está mentindo. A Nohang é um shot funcional com vitaminas do complexo B, zinco e cravo para fechar a noite cuidando de você. A água continua sendo parte do ritual."],
    ["É remédio?", "Não. É um suplemento alimentar líquido em dose única de 40 ml, num pouch com bico. Sem açúcar, sem álcool, sem corante e sem gás."],
    ["Posso beber mais porque tomei Nohang?", "Não, e a gente nunca vai dizer isso. A Nohang existe para quem curte a noite e quer cuidar de si quando chega em casa, não para liberar exagero."],
    ["Como eu tomo?", "Chegou em casa, abre o bico e toma o pouch inteiro, de uma vez. Depois, um copo de água. Uma dose por noite: não exceda a recomendação da embalagem."],
    ["Quando chega e quanto custa?", "O lançamento é na Quarta-feira de Cinzas, 10 de fevereiro de 2027. Preço e pré-venda do Kit Carnaval saem primeiro para quem está na fila, assim que a fábrica confirmar a data de entrega."],
    ["Onde vai ter?", "Começa em São Paulo, com venda online, atléticas, bares e camarotes parceiros. Quem está na fila recebe a lista de pontos."],
    ["Por que pedem idade?", "A Nohang é feita para adultos. Só aceitamos maiores de 18 na fila e nas ações da marca."],
    ["Tenho um bar, camarote ou atlética. Como vendo Nohang?", "Fale com a gente pela página de parceiros. Estamos fechando os primeiros pontos de venda para o Carnaval de 2027."],
    ["O que vocês fazem com meus dados?", "Usamos seu nome, e-mail e WhatsApp só para avisar sobre o lançamento e novidades da Nohang. Você pode sair quando quiser. Os detalhes estão na política de privacidade."]
  ];
  if ($("ingr")) $("ingr").innerHTML = ingr.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join("");
  if ($("faq")) {
    const n = +($("faq").dataset.n || faq.length);
    $("faq").innerHTML = faq.slice(0, n).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  }

  // contagem até o lançamento (horário de Brasília)
  const count = $("count");
  if (count) {
    const launch = new Date("2027-02-10T00:00:00-03:00").getTime();
    const tick = () => { const d = Math.max(0, launch - Date.now()); count.innerHTML = [[Math.floor(d / 864e5), "dias"], [Math.floor(d / 36e5) % 24, "horas"], [Math.floor(d / 6e4) % 60, "min"], [Math.floor(d / 1e3) % 60, "seg"]].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join(""); };
    tick(); setInterval(tick, 1000);
  }

  // fila em 3 passos
  const form = $("wl");
  if (form) {
    const pill = $("pill"), msg = $("msg"), dots = [...pill.querySelectorAll(".dots i")];
    const fields = [$("nome"), $("email"), $("whats")], labels = ["nome", "e-mail", "WhatsApp"];
    const ref = new URLSearchParams(location.search).get("ref") || "";
    let step = 0;
    const show = n => {
      step = n;
      fields.forEach((f, i) => f.hidden = i !== n);
      dots.forEach((d, i) => d.classList.toggle("on", i <= n));
      pill.classList.toggle("s3", n === 2);
      $("step").textContent = `Passo ${n + 1} de 3: ${labels[n]}`;
      fields[n].focus();
    };
    const check = () => {
      const v = fields[step].value.trim();
      if (step === 0 && v.length < 2) return "Escreva seu nome para começar.";
      if (step === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Digite um e-mail válido, tipo voce@email.com.";
      if (step === 2) {
        if (v.replace(/\D/g, "").length < 10) return "Digite o WhatsApp com DDD, tipo (11) 91234-5678.";
        if (!$("ok").checked) return "Marque a caixa para confirmar os 18 anos e o aviso por WhatsApp.";
      }
      return "";
    };
    const code = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36).slice(0, 6); };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const err = check(); msg.textContent = err;
      if (err) { fields[step].focus(); return; }
      if (step < 2) { show(step + 1); return; }
      if ($("empresa").value) return; // robô
      const data = {nome: fields[0].value.trim(), email: fields[1].value.trim().toLowerCase(), whatsapp: fields[2].value.replace(/\D/g, ""), ref};
      data.code = code(data.email);
      let saved = false;
      if (WAITLIST_ENDPOINT) {
        saved = await post(WAITLIST_ENDPOINT, data);
        if (!saved) { msg.textContent = "Não conseguimos salvar agora. Tente de novo em alguns segundos."; return; }
      }
      const link = location.origin + location.pathname + "?ref=" + data.code;
      const first = esc(data.nome.split(" ")[0]);
      form.hidden = true; pill.classList.remove("s3");
      const under = document.querySelector(".under"); if (under) under.hidden = true;
      const done = $("done");
      done.innerHTML = `<h3>${saved ? `${first}, você está na fila.` : "Prévia: a fila ainda não está conectada."}</h3>
        <p>${saved ? "Mande seu link para os amigos. Cada pessoa que entrar por ele faz você subir." : "Na versão no ar, seus dados são salvos aqui e você recebe este link de indicação."}</p>
        <div class="ref"><input id="reflink" type="text" readonly value="${esc(link)}" aria-label="Seu link de indicação"><button class="btn" type="button" id="copy">Copiar</button></div>
        <p id="copied" aria-live="polite" style="font-size:13px;margin-top:6px"></p>`;
      done.style.display = "block"; done.focus();
      $("copy").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(link); $("copied").textContent = "Link copiado."; }
        catch { $("reflink").select(); $("copied").textContent = "Link selecionado: é só copiar."; }
      });
    });
  }

  // formulário de parceiros
  const pf = $("pf");
  if (pf) {
    pf.addEventListener("submit", async e => {
      e.preventDefault();
      const m = $("pmsg"), get = id => $(id).value.trim();
      m.textContent = "";
      if (get("p-nome").length < 2) { m.textContent = "Escreva seu nome."; $("p-nome").focus(); return; }
      if (get("p-negocio").length < 2) { m.textContent = "Escreva o nome do bar, camarote ou atlética."; $("p-negocio").focus(); return; }
      if (!$("p-tipo").value) { m.textContent = "Escolha o tipo de parceria."; $("p-tipo").focus(); return; }
      if (get("p-whats").replace(/\D/g, "").length < 10) { m.textContent = "Digite o WhatsApp com DDD."; $("p-whats").focus(); return; }
      if (!$("p-ok").checked) { m.textContent = "Marque a caixa para autorizar o contato."; $("p-ok").focus(); return; }
      if ($("p-hp").value) return; // robô
      const data = {nome: get("p-nome"), negocio: get("p-negocio"), tipo: $("p-tipo").value, cidade: get("p-cidade"), whatsapp: get("p-whats").replace(/\D/g, ""), mensagem: get("p-msg")};
      let saved = false;
      if (PARTNER_ENDPOINT) {
        saved = await post(PARTNER_ENDPOINT, data);
        if (!saved) { m.textContent = "Não conseguimos enviar agora. Tente de novo em alguns segundos."; return; }
      }
      pf.innerHTML = `<h3 style="text-transform:none;letter-spacing:0;font-size:20px">${saved ? "Recebemos. A gente chama você no WhatsApp." : "Prévia: o formulário ainda não está conectado."}</h3>
        <p style="color:var(--medio)">${saved ? "Obrigado pelo interesse na Nohang." : "Na versão no ar, este pedido chega direto para a equipe da Nohang."}</p>`;
    });
  }
}
