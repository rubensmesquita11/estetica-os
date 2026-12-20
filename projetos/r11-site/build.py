"""Gera as páginas do site do R11 Kart Indoor com cabeçalho e rodapé comuns.
Rode: python3 build.py"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
WA = "https://wa.me/5511966771100"
MAPS = "https://goo.gl/maps/qQtHDXP4fTDiUhxX7"
REVIEW = "https://g.page/r/Ca0bx4KBZxDBEBE/review"
IG = "https://www.instagram.com/r11kartindoor/"
FB = "https://www.facebook.com/R11speedwaykartindoor/"
EXT = 'target="_blank" rel="noopener"'

def wa(msg):
    from urllib.parse import quote
    return f"{WA}?text={quote(msg)}"

NAV = [("index.html#precos", "Preços"), ("aniversarios.html", "Aniversários"), ("empresas.html", "Empresas"),
       ("ranking.html", "Ranking"), ("duvidas.html", "Dúvidas")]

ICON = {
 "wa": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3Z"/></svg>',
 "arrow": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 "helmet": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 19a12 12 0 0 1 24-2v5H13l-3 4H6a2 2 0 0 1-2-2Z M28 17H16l-2-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 "clock": '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="18" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 12v6l4 3M13 4h6M16 4v4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 "car": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 21h26M7 21l2-6h9l3 3h6v3M8 25a2.5 2.5 0 1 0 0-.1M24 25a2.5 2.5 0 1 0 0-.1M13 15l1-4h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 "pin": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29s9-8.5 9-15a9 9 0 0 0-18 0c0 6.5 9 15 9 15Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="14" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
 "shoe": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 22V10h7l2 5 9 2a6 6 0 0 1 6 5v2H4Z M4 26h24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 "ruler": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 3h10v26H11Z M11 8h5M11 13h3M11 18h5M11 23h3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
 "glove": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 28V14l-3-4a2 2 0 0 1 3-2l3 3V5a2 2 0 0 1 4 0v8V4a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v13a8 8 0 0 1-3 6v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 "talk": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 6h22v15H14l-6 5v-5H5Z M10 12h12M10 16h8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 "flag": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 29V4" stroke="currentColor" stroke-width="1.6"/><path d="M7 5h20v13H7Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 5h5v4.3H7Zm10 0h5v4.3h-5Zm-5 4.3h5v4.4h-5Zm10 0h5v4.4h-5ZM7 13.7h5V18H7Zm10 0h5V18h-5Z" fill="currentColor"/></svg>',
 "cake": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 28h22V17H5Z M5 21c2 2 4 2 5.5 0s3.5-2 5.5 0 3.5 2 5.5 0 3.5-2 5.5 0 M11 17v-4M16 17v-4M21 17v-4 M11 9v1M16 9v1M21 9v1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 "team": '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="11" cy="11" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="22" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 26a8 8 0 0 1 16 0M18 20a6.5 6.5 0 0 1 11 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 "trophy": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 4h12v8a6 6 0 0 1-12 0Z M10 7H5v2a5 5 0 0 0 5 5M22 7h5v2a5 5 0 0 1-5 5M16 18v5M11 28h10l-1-5h-8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 "gift": '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h22v5H5Z M7 17h18v11H7Z M16 12v16 M16 12c-3 0-7-1-7-4s4-2 7 4c3-6 7-7 7-4s-4 4-7 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 "park": '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="5" width="22" height="22" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13 23V10h4.5a3.5 3.5 0 0 1 0 7H13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
}

def i(name): return f'<span class="ico">{ICON[name]}</span>'

HEAD = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="Site do R11 Kart Indoor, pista de kart no 3º subsolo do Shopping Marketplace em São Paulo. Tem preços e horários, categorias mini kart, infantil e adulto, montador de reserva que abre o WhatsApp com a mensagem pronta, páginas de aniversário e empresas com calculadora de orçamento, ranking do mês e dúvidas. Visual claro e esportivo, off-white, grafite e vermelho.">
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="og.jpg">
<meta name="theme-color" content="#F4F2EE">
<link rel="icon" href="favicon.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<p class="announce">Pista aberta todos os dias a partir das 14h. Agendamento obrigatório pelo WhatsApp.</p>
<header class="top">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="R11 Kart Indoor, início"><b>R11</b><span>Kart Indoor</span></a>
    <nav id="nav" aria-label="Principal"><ul>{nav}</ul></nav>
    <a class="btn red sm" href="index.html#reservar">Reservar</a>
    <button class="menu" id="menu" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="nav"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  </div>
</header>
<main id="conteudo">
"""

FOOT = """</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-cta">
      <h2 class="display">Bora pra pista?</h2>
      <p>Mande o dia, o horário e quantos pilotos. A gente confirma a sua bateria pelo WhatsApp.</p>
      <a class="btn red" href="index.html#reservar">Montar minha reserva {arrow}</a>
    </div>
    <div class="foot-grid">
      <div>
        <a class="logo inv" href="index.html" aria-label="R11 Kart Indoor, início"><b>R11</b><span>Kart Indoor</span></a>
        <p>Shopping Marketplace, 3º subsolo<br>Av. Chucri Zaidan, 902, Vila Cordeiro, São Paulo, SP</p>
      </div>
      <div>
        <h3>Site</h3>
        <ul><li><a href="index.html#precos">Preços e horários</a></li><li><a href="aniversarios.html">Aniversários</a></li><li><a href="empresas.html">Empresas</a></li><li><a href="ranking.html">Ranking do mês</a></li><li><a href="duvidas.html">Dúvidas</a></li></ul>
      </div>
      <div>
        <h3>Contato</h3>
        <ul><li><a href="{wa}" {ext}>WhatsApp (11) 96677-1100</a></li><li><a href="{ig}" {ext}>Instagram @r11kartindoor</a></li><li><a href="{fb}" {ext}>Facebook</a></li><li><a href="{maps}" {ext}>Abrir no Google Maps</a></li><li><a href="{review}" {ext}>Avaliar no Google</a></li></ul>
      </div>
    </div>
    <p class="legal">© 2026 R11 Kart Indoor. Preços e horários sujeitos a confirmação no agendamento.</p>
  </div>
</footer>
<a class="wa-float" href="{wa}" {ext} aria-label="Falar com o R11 no WhatsApp">{waicon}</a>
{three}<script src="app.js"></script>
{hot}
</body>
</html>
"""

HOT = """<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>"""

ARROW = ICON["arrow"]
THREE = """<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>
<script src="kart3d.js"></script>
"""

# ---------- blocos reutilizados ----------
def faq(items):
    out = ['<div class="faq">']
    for q, a in items:
        out.append(f'<details><summary>{q}<span class="pm" aria-hidden="true"></span></summary><div><p>{a}</p></div></details>')
    out.append('</div>')
    return "\n".join(out)

RULES = f"""
<ul class="rules">
  <li>{i('talk')}<b>Agende antes</b><span>Sem agendamento não tem bateria. É pelo WhatsApp e leva um minuto.</span></li>
  <li>{i('shoe')}<b>Roupa certa</b><span>Calça comprida, camiseta de manga comprida e tênis fechado. Sandália e chinelo não entram.</span></li>
  <li>{i('ruler')}<b>Altura mínima</b><span>1,25 m no mini kart. 1,40 m nas baterias infantil e adulto.</span></li>
  <li>{i('glove')}<b>Kit obrigatório</b><span>Luva e balaclava por R$18, ou traga as suas. O capacete é por nossa conta.</span></li>
  <li>{i('flag')}<b>Briefing</b><span>Todo mundo passa por uma aula rápida de segurança antes de entrar na pista.</span></li>
</ul>"""

def calc(kind):
    """Calculadora de grupo: pilotos x dia -> estimativa -> WhatsApp."""
    minimo = "10 pilotos de segunda a sexta, 12 no fim de semana"
    label = "Aniversário" if kind == "aniv" else "Evento de empresa"
    extra = ('<label class="f"><span>Nome do aniversariante</span><input id="g-quem" name="quem" type="text" autocomplete="off" placeholder="Ex.: Lara, 10 anos"></label>'
             if kind == "aniv" else
             '<label class="f"><span>Empresa</span><input id="g-quem" name="empresa" type="text" autocomplete="organization" placeholder="Nome da empresa"></label>')
    return f"""
<form class="calc card" id="calc" data-kind="{label}" novalidate>
  <h3>Monte o orçamento</h3>
  <div class="row2">
    <label class="f"><span>Quando</span>
      <select id="g-dia" name="dia"><option value="semana">Seg a sex · R$95</option><option value="fds">Fim de semana ou feriado · R$110</option></select></label>
    <label class="f"><span>Quantos pilotos</span><input id="g-n" name="pilotos" type="number" inputmode="numeric" min="1" max="80" value="12"></label>
  </div>
  {extra}
  <label class="check"><input id="g-kit" name="kit" type="checkbox" checked> Incluir kit luva e balaclava (R$18 por piloto)</label>
  <div class="total" aria-live="polite"><span>Estimativa</span><strong id="g-total">R$ 0</strong><small id="g-note"></small></div>
  <button class="btn red full" type="submit">{ICON['wa']} Pedir proposta no WhatsApp</button>
  <p class="fine">Grupos a partir de {minimo}. O valor final é confirmado pela equipe.</p>
</form>"""

# ---------- páginas ----------
PAGES = {}

PAGES["index.html"] = ("R11 Kart Indoor | Kart no Shopping Marketplace, São Paulo",
 "Kart indoor no 3º subsolo do Shopping Marketplace, em São Paulo. Mini kart, bateria infantil e adulto com cronometragem em todas as voltas. A partir de R$70.",
f"""
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">Shopping Marketplace · São Paulo</p>
      <h1 class="display">Acelera.<br>Respira.<br><em>Repete.</em></h1>
      <p class="lead">Kart indoor no 3º subsolo do Marketplace. Do primeiro mini kart da criança à bateria de 20 minutos do adulto, com tempo cronometrado em todas as voltas.</p>
      <div class="ctas">
        <a class="btn red" href="#reservar">Reservar bateria {ARROW}</a>
        <a class="btn ghost" href="#precos">Ver preços</a>
      </div>
      <p class="from">A partir de <b>R$70</b> por piloto</p>
    </div>
    <figure class="hero-img">
      <img src="pista.webp" srcset="pista-600.webp 600w, pista.webp 1178w" sizes="(max-width: 860px) 92vw, 46vw" alt="Pilotos de capacete vermelho e branco fazendo curva na pista do R11 Kart Indoor" width="1178" height="1335" fetchpriority="high">
      <figcaption class="chip c1">{i('clock')} Cronometragem em todas as voltas</figcaption>
      <figcaption class="chip c2">{i('car')} 35 karts na frota</figcaption>
    </figure>
  </div>
</section>

<section class="facts" aria-label="Destaques">
  <div class="wrap">
    <p>{i('helmet')} Capacete incluso</p>
    <p>{i('clock')} Tempo de cada volta</p>
    <p>{i('team')} Pai ou mãe correm junto na bateria infantil</p>
    <p>{i('park')} Estacionamento coberto do shopping</p>
  </div>
</section>

<section class="sec" id="categorias">
  <div class="wrap">
    <div class="head"><p class="eyebrow">Para cada altura</p><h2 class="display">Escolha sua bateria</h2>
    <p>A categoria é definida pela altura e pela idade. Na dúvida, a equipe mede na hora.</p></div>
    <div class="cats">
      <article class="cat">
        <div class="meter" aria-hidden="true"><i style="--h:.42"></i></div>
        <p class="tag">1,25 m a 1,39 m</p>
        <h3>Mini Kart</h3>
        <p>Kart menor e velocidade controlada para os pilotos pequenos estrearem com segurança.</p>
        <dl><div><dt>Duração</dt><dd>7 min</dd></div><div><dt>Todos os dias</dt><dd>R$70</dd></div></dl>
      </article>
      <article class="cat">
        <div class="meter" aria-hidden="true"><i style="--h:.66"></i></div>
        <p class="tag">A partir de 1,40 m · até 12 anos</p>
        <h3>Bateria Infantil</h3>
        <p>Vinte minutos de pista com cronometragem. Pai ou mãe podem entrar junto, pagando o valor normal.</p>
        <dl><div><dt>Duração</dt><dd>20 min</dd></div><div><dt>Seg a sex</dt><dd>R$95</dd></div><div><dt>Fim de semana</dt><dd>R$110</dd></div></dl>
      </article>
      <article class="cat dark">
        <div class="meter" aria-hidden="true"><i style="--h:.9"></i></div>
        <p class="tag">13 anos ou mais</p>
        <h3>Bateria Adulto</h3>
        <p>Karts mais fortes, tomada de tempo e ranking da bateria no final. É aqui que a disputa acontece.</p>
        <dl><div><dt>Duração</dt><dd>20 min</dd></div><div><dt>Seg a sex</dt><dd>R$95</dd></div><div><dt>Fim de semana</dt><dd>R$110</dd></div></dl>
      </article>
    </div>
  </div>
</section>

<section class="sec k3" id="kart">
  <div class="wrap k3-grid">
    <div class="head">
      <p class="eyebrow">O kart em 3D</p>
      <h2 class="display">Gire o kart</h2>
      <p>Arraste para ver de todos os lados. Este é o kart da bateria adulto, modelado a partir das fotos dos karts da pista.</p>
      <ul class="k3-list">
        <li><b>Para-choque em volta</b><span>Envolve o kart inteiro, e as rodas ficam por dentro dele.</span></li>
        <li><b>Banco concha</b><span>Segura o corpo nas curvas.</span></li>
        <li><b>Motor coberto</b><span>Fica fechado dentro da carenagem traseira, junto com as rodas de trás.</span></li>
      </ul>
    </div>
    <div class="viewer" id="viewer" tabindex="0" aria-label="Kart do R11 em 3D. Arraste ou use as setas do teclado para girar.">
      <div class="stage3d"><img class="v-fallback" src="piloto.webp" alt="Kart vermelho número 2 do R11 em curva na pista" width="725" height="1152" loading="lazy"><p class="v-hint" aria-hidden="true">Arraste para girar</p></div>
      <div class="v-ctrl">
        <button class="vb" type="button" id="v-front">Frente</button><button class="vb" type="button" id="v-side">Lado</button><button class="vb" type="button" id="v-back">Traseira</button><button class="vb on" type="button" id="v-spin" aria-pressed="true">Pausar giro</button>
      </div>
    </div>
  </div>
</section>

<section class="sec alt" id="precos">
  <div class="wrap price-grid">
    <div class="head"><p class="eyebrow">Sem surpresa</p><h2 class="display">Preços e horários</h2>
      <p>Valor por piloto. Capacete incluso em todas as baterias. O kit de luva e balaclava custa R$18, ou você traz o seu.</p>
      <p class="note">{i('talk')} Agendamento obrigatório pelo WhatsApp.</p>
    </div>
    <div class="table card">
      <table>
        <caption class="sr">Preços e horários do R11 Kart Indoor</caption>
        <thead><tr><th scope="col">Dia</th><th scope="col">Horário</th><th scope="col">Infantil e adulto<br><small>20 min</small></th><th scope="col">Mini kart<br><small>7 min</small></th></tr></thead>
        <tbody>
          <tr><th scope="row">Segunda a sexta</th><td>14h às 22h</td><td><b>R$95</b></td><td>R$70</td></tr>
          <tr><th scope="row">Sábado</th><td>14h às 22h</td><td><b>R$110</b></td><td>R$70</td></tr>
          <tr><th scope="row">Domingo</th><td>14h às 20h</td><td><b>R$110</b></td><td>R$70</td></tr>
          <tr><th scope="row">Feriados e emendas</th><td>14h às 20h</td><td><b>R$110</b></td><td>R$70</td></tr>
        </tbody>
      </table>
      <p class="tip">{i('clock')} Dica: de segunda a sexta a pista costuma estar mais tranquila e a bateria sai R$15 mais barata.</p>
    </div>
  </div>
</section>

<section class="sec" id="reservar">
  <div class="wrap book-grid">
    <div class="head">
      <p class="eyebrow">Reserva em 1 minuto</p>
      <h2 class="display">Monte sua bateria</h2>
      <p>Escolha a categoria, o dia e quantos pilotos. Você vê o total na hora e envia tudo pronto pelo WhatsApp. A equipe confirma o horário.</p>
      <ol class="steps">
        <li><b>Monte</b> a reserva aqui.</li>
        <li><b>Envie</b> pelo WhatsApp com um toque.</li>
        <li><b>Chegue</b> com antecedência para o briefing de segurança.</li>
        <li><b>Corra</b> e saia com o tempo de cada volta.</li>
      </ol>
    </div>
    <form class="book card" id="book" novalidate>
      <fieldset class="seg">
        <legend>Categoria</legend>
        <label><input type="radio" name="cat" id="b-cat-adulto" value="adulto" checked><span>Adulto<small>13+ · 20 min</small></span></label>
        <label><input type="radio" name="cat" id="b-cat-infantil" value="infantil"><span>Infantil<small>1,40 m+ · 20 min</small></span></label>
        <label><input type="radio" name="cat" id="b-cat-mini" value="mini"><span>Mini kart<small>1,25 m+ · 7 min</small></span></label>
      </fieldset>
      <div class="row2">
        <label class="f"><span>Dia</span><input id="b-data" name="data" type="date" required></label>
        <label class="f"><span>Horário preferido</span><select id="b-hora" name="hora"></select></label>
      </div>
      <div class="row2">
        <label class="f"><span>Pilotos</span>
          <span class="stepper"><button type="button" data-d="-1" aria-label="Menos um piloto">−</button><input id="b-n" name="pilotos" type="number" inputmode="numeric" min="1" max="35" value="2"><button type="button" data-d="1" aria-label="Mais um piloto">+</button></span></label>
        <label class="f"><span>Seu nome</span><input id="b-nome" name="nome" type="text" autocomplete="given-name" placeholder="Como te chamamos"></label>
      </div>
      <label class="check"><input id="b-kit" name="kit" type="checkbox" checked> Preciso do kit luva e balaclava (R$18 por piloto)</label>
      <div class="total" aria-live="polite"><span>Total estimado</span><strong id="b-total">R$ 0</strong><small id="b-note">Escolha o dia</small></div>
      <p class="err" id="b-err" role="alert" hidden></p>
      <button class="btn red full" type="submit">{ICON['wa']} Enviar pelo WhatsApp</button>
      <p class="fine">O WhatsApp abre com a mensagem pronta. Nada é cobrado aqui.</p>
    </form>
  </div>
</section>

<section class="band">
  <img src="piloto.webp" alt="Piloto de capacete branco e vermelho no kart número 2 fazendo curva" width="725" height="1152" loading="lazy">
  <div class="band-copy">
    <p class="eyebrow">Ranking do mês</p>
    <h2 class="display">Seu tempo<br>vira placar.</h2>
    <p>Toda bateria é cronometrada. A melhor volta de cada piloto entra no ranking do mês, por categoria. Volte para bater o seu tempo e o dos amigos.</p>
    <a class="btn light" href="ranking.html">Como funciona o ranking {ARROW}</a>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="head"><p class="eyebrow">Venha em grupo</p><h2 class="display">Festa e time na pista</h2></div>
    <div class="groups">
      <a class="group card" href="aniversarios.html">
        {i('cake')}
        <h3>Aniversários</h3>
        <p>A turma corre junta, recebe os tempos de todo mundo e o aniversariante tem a sua bateria. Do mini kart ao adulto.</p>
        <span class="more">Montar orçamento {ARROW}</span>
      </a>
      <a class="group card" href="empresas.html">
        {i('team')}
        <h3>Empresas</h3>
        <p>Happy hour e integração de time com tomada de tempo e ranking completo no final. Estacionamento coberto e fácil de chegar.</p>
        <span class="more">Montar orçamento {ARROW}</span>
      </a>
      <a class="group card" href="{wa('Oi! Quero dar uma bateria de presente. Como funciona?')}" {EXT}>
        {i('gift')}
        <h3>Dê de presente</h3>
        <p>Uma bateria no R11 é presente que vira história. Fale com a equipe para combinar.</p>
        <span class="more">Falar no WhatsApp {ARROW}</span>
      </a>
    </div>
  </div>
</section>

<section class="sec alt">
  <div class="wrap">
    <div class="head"><p class="eyebrow">Antes de vir</p><h2 class="display">Cinco combinados</h2></div>
    {RULES}
  </div>
</section>

<section class="sec">
  <div class="wrap where">
    <div>
      <p class="eyebrow">Onde estamos</p>
      <h2 class="display">3º subsolo do Marketplace</h2>
      <p class="addr">Shopping Marketplace<br>Av. Chucri Zaidan, 902<br>Vila Cordeiro, São Paulo, SP</p>
      <p>Use o estacionamento coberto do shopping e desça até o 3º subsolo.</p>
      <div class="ctas"><a class="btn dark" href="{MAPS}" {EXT}>{i('pin')} Abrir no Google Maps</a><a class="btn ghost" href="{WA}" {EXT}>WhatsApp (11) 96677-1100</a></div>
    </div>
    <div class="review card">
      <h3>Já correu no R11?</h3>
      <p>Conte como foi no Google. Sua avaliação ajuda outras famílias e turmas a acharem a pista.</p>
      <a class="btn red" href="{REVIEW}" {EXT}>Avaliar no Google {ARROW}</a>
    </div>
  </div>
</section>
""")

PAGES["aniversarios.html"] = ("Aniversário no kart | R11 Kart Indoor, São Paulo",
 "Festa de aniversário no kart indoor do Shopping Marketplace, em São Paulo. Grupos a partir de 10 pilotos, R$95 por piloto de segunda a sexta. Monte o orçamento.",
f"""
<section class="page-hero">
  <div class="wrap ph-grid">
    <div>
      <p class="eyebrow">Aniversários</p>
      <h1 class="display">A festa que a turma <em>conta</em> na escola.</h1>
      <p class="lead">Bateria só da turma, capacete para todos e o tempo de cada volta no final. Funciona do mini kart, para os pequenos, à bateria adulto.</p>
    </div>
    {calc('aniv')}
  </div>
</section>
<section class="sec alt">
  <div class="wrap">
    <div class="head"><h2 class="display">O que está incluso</h2></div>
    <ul class="incl">
      <li>{i('flag')}<b>Pista exclusiva</b><span>Durante a bateria, só a sua turma corre.</span></li>
      <li>{i('clock')}<b>Ranking da turma</b><span>Cronometragem oficial com o tempo de todo mundo.</span></li>
      <li>{i('helmet')}<b>Capacete</b><span>Incluso para todos os pilotos.</span></li>
      <li>{i('team')}<b>Equipe R11</b><span>Briefing de segurança e acompanhamento na pista.</span></li>
    </ul>
  </div>
</section>
<section class="sec">
  <div class="wrap two">
    <div><h2 class="display">Valores</h2>
      <table class="mini-t"><tbody>
        <tr><th scope="row">Segunda a sexta</th><td>R$95 por piloto</td><td>a partir de 10 pilotos</td></tr>
        <tr><th scope="row">Sáb, dom, feriados e emendas</th><td>R$110 por piloto</td><td>a partir de 12 pilotos</td></tr>
        <tr><th scope="row">Kit luva e balaclava</th><td>R$18 por piloto</td><td>ou cada um traz o seu</td></tr>
      </tbody></table>
    </div>
    <div><h2 class="display">Dúvidas da festa</h2>
    {faq([
      ("Criança pequena pode correr?", "Pode, no mini kart, a partir de 1,25 m de altura. De 1,40 m até 12 anos ela corre na bateria infantil."),
      ("Os pais podem correr junto?", "Na bateria infantil, pai ou mãe podem entrar na pista com a criança, pagando o valor normal."),
      ("Posso levar bolo e decoração?", "Pergunte pelo WhatsApp quando pedir a proposta. A equipe explica o que dá para fazer no espaço."),
      ("Qual roupa a turma precisa usar?", "Calça comprida, camiseta de manga comprida e tênis fechado. Vale avisar no convite."),
    ])}</div>
  </div>
</section>
""")

PAGES["empresas.html"] = ("Kart para empresas e happy hour | R11 Kart Indoor",
 "Happy hour e integração de equipe no kart indoor do Shopping Marketplace, em São Paulo. Tomada de tempo e ranking completo do time. Grupos a partir de 10 pessoas.",
f"""
<section class="page-hero">
  <div class="wrap ph-grid">
    <div>
      <p class="eyebrow">Empresas</p>
      <h1 class="display">O happy hour que vira <em>pódio</em>.</h1>
      <p class="lead">Vinte minutos de pista, tomada de tempo e o ranking completo do time no final. Fica na zona sul de São Paulo, dentro do shopping, com estacionamento coberto.</p>
    </div>
    {calc('emp')}
  </div>
</section>
<section class="sec alt">
  <div class="wrap">
    <div class="head"><h2 class="display">Por que funciona com time</h2></div>
    <ul class="incl">
      <li>{i('trophy')}<b>Todo mundo compete</b><span>Do estagiário ao diretor, o ranking é o mesmo para todos.</span></li>
      <li>{i('clock')}<b>Resultado na hora</b><span>Tempos oficiais de cada piloto ao final da bateria.</span></li>
      <li>{i('flag')}<b>Pista exclusiva</b><span>Durante a bateria, só o seu grupo corre.</span></li>
      <li>{i('pin')}<b>Fácil de chegar</b><span>Av. Chucri Zaidan, perto dos escritórios da região.</span></li>
    </ul>
  </div>
</section>
<section class="sec">
  <div class="wrap two">
    <div><h2 class="display">Valores</h2>
      <table class="mini-t"><tbody>
        <tr><th scope="row">Segunda a sexta</th><td>R$95 por piloto</td><td>a partir de 10 pessoas</td></tr>
        <tr><th scope="row">Sáb, dom, feriados e emendas</th><td>R$110 por piloto</td><td>a partir de 12 pessoas</td></tr>
        <tr><th scope="row">Kit luva e balaclava</th><td>R$18 por piloto</td><td>obrigatório</td></tr>
      </tbody></table>
    </div>
    <div><h2 class="display">Dúvidas do RH</h2>
    {faq([
      ("Quem nunca pilotou consegue participar?", "Consegue. Todo mundo passa pelo briefing de segurança antes de entrar na pista."),
      ("Qual roupa o time precisa usar?", "Calça comprida, camiseta de manga comprida e tênis fechado. Vale mandar no convite do evento."),
      ("Dá para fazer mais de uma bateria?", "Fale com a equipe pelo WhatsApp para montar o formato do seu grupo."),
      ("Como peço nota fiscal e forma de pagamento?", "Informe na mensagem do orçamento. A equipe responde com as condições."),
    ])}</div>
  </div>
</section>
""")

PAGES["ranking.html"] = ("Ranking do mês | R11 Kart Indoor",
 "Como funciona o ranking do mês do R11 Kart Indoor: a melhor volta de cada piloto, por categoria, cronometrada em todas as baterias.",
f"""
<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">Ranking do mês</p>
    <h1 class="display">Sua melhor volta<br>tem <em>lugar</em> no placar.</h1>
    <p class="lead">Toda bateria do R11 é cronometrada. A melhor volta de cada piloto no mês entra no ranking da sua categoria. No mês seguinte, o placar zera e começa tudo de novo.</p>
  </div>
</section>
<section class="sec alt">
  <div class="wrap">
    <ol class="how">
      <li><b>01</b><h3>Corra</h3><p>Qualquer bateria conta: mini kart, infantil ou adulto.</p></li>
      <li><b>02</b><h3>Marque seu tempo</h3><p>A cronometragem registra cada volta. Vale a mais rápida do mês.</p></li>
      <li><b>03</b><h3>Suba no placar</h3><p>O ranking separa as categorias, então criança compete com criança.</p></li>
      <li><b>04</b><h3>Volte</h3><p>Dá para melhorar o tempo quantas vezes quiser até o fim do mês.</p></li>
    </ol>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    <div class="board card">
      <div class="board-tabs" role="tablist" aria-label="Categoria do ranking">
        <button role="tab" aria-selected="true" type="button">Adulto</button><button role="tab" aria-selected="false" type="button">Infantil</button><button role="tab" aria-selected="false" type="button">Mini kart</button>
      </div>
      <table>
        <caption class="sr">Ranking do mês</caption>
        <thead><tr><th scope="col">Posição</th><th scope="col">Piloto</th><th scope="col">Melhor volta</th></tr></thead>
        <tbody><tr><td colspan="3" class="empty">{i('flag')}<b>O primeiro placar está chegando.</b><span>Os tempos do mês vão aparecer aqui. Sua volta pode ser a primeira.</span></td></tr></tbody>
      </table>
    </div>
    <div class="ctas center"><a class="btn red" href="index.html#reservar">Reservar minha bateria {ARROW}</a></div>
  </div>
</section>
""")

PAGES["duvidas.html"] = ("Dúvidas | R11 Kart Indoor",
 "Altura mínima, roupa, kit obrigatório, horários, estacionamento e agendamento no R11 Kart Indoor, no Shopping Marketplace.",
f"""
<section class="page-hero">
  <div class="wrap">
    <p class="eyebrow">Dúvidas</p>
    <h1 class="display">Antes de<br>acelerar.</h1>
    <p class="lead">Tudo o que perguntam no WhatsApp, num lugar só. Não achou a sua? <a href="{WA}" {EXT}>Chame a equipe</a>.</p>
  </div>
</section>
<section class="sec">
  <div class="wrap narrow">
    {faq([
      ("Preciso agendar?", "Sim. O agendamento é obrigatório e é feito pelo WhatsApp (11) 96677-1100. Você pode montar a reserva <a href='index.html#reservar'>aqui no site</a> e enviar pronta."),
      ("Qual a altura e a idade mínimas?", "Mini kart: de 1,25 m a 1,39 m. Bateria infantil: a partir de 1,40 m, até 12 anos. Bateria adulto: 13 anos ou mais."),
      ("Quanto custa?", "Mini kart: R$70 por 7 minutos, todos os dias. Baterias infantil e adulto: R$95 de segunda a sexta e R$110 aos sábados, domingos, feriados e emendas, por 20 minutos."),
      ("O que preciso vestir?", "Calça comprida, camiseta de manga comprida e tênis fechado. Sandália e chinelo não são permitidos."),
      ("O capacete está incluso?", "Sim, em todas as baterias, sem custo. O kit de luva e balaclava é obrigatório e custa R$18, ou você pode trazer o seu."),
      ("Pai ou mãe podem correr com a criança?", "Na bateria infantil, sim. O adulto que entra paga o valor normal da bateria."),
      ("Qual o horário de funcionamento?", "Segunda a sábado, das 14h às 22h. Domingos, feriados e emendas, das 14h às 20h."),
      ("Onde fica e onde estaciono?", "No 3º subsolo do Shopping Marketplace, Av. Chucri Zaidan, 902, Vila Cordeiro, São Paulo. Use o estacionamento coberto do shopping."),
      ("Precisa de experiência?", "Não. Todo piloto passa por um briefing de segurança rápido antes de entrar na pista."),
      ("Vocês fazem aniversários e eventos?", "Sim, a partir de 10 pilotos de segunda a sexta e 12 no fim de semana. Veja <a href='aniversarios.html'>aniversários</a> e <a href='empresas.html'>empresas</a>."),
    ])}
  </div>
</section>
<section class="sec alt"><div class="wrap"><div class="head"><h2 class="display">Os cinco combinados</h2></div>{RULES}</div></section>
""")

def build():
    for name, (title, desc, body) in PAGES.items():
        nav = "".join(f'<li><a href="{h}"{" aria-current=\"page\"" if h == name else ""}>{t}</a></li>' for h, t in NAV)
        has_fields = "<input" in body
        page = (HEAD.format(title=title, desc=desc, nav=nav) + body +
                FOOT.format(arrow=ARROW, wa=WA, ig=IG, fb=FB, maps=MAPS, review=REVIEW, ext=EXT,
                            waicon=ICON["wa"], hot=HOT if has_fields else "", three=THREE if 'id="viewer"' in body else ""))
        with open(os.path.join(HERE, name), "w", encoding="utf-8") as f:
            f.write(page)
    print("ok", list(PAGES))

if __name__ == "__main__":
    build()
