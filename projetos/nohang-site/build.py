"""Gera as páginas estáticas do site da Nohang a partir de um cabeçalho e rodapé comuns.
Rode: python3 build.py  (escreve os .html nesta pasta)"""
import os, html

HERE = os.path.dirname(os.path.abspath(__file__))
NAV = [("produto.html", "Produto"), ("sobre.html", "Sobre"), ("parceiros.html", "Parceiros"), ("duvidas.html", "Dúvidas"), ("blog.html", "Blog")]

HEAD = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="Site de pré-lançamento da Nohang, After Party Shot: um suplemento em pouch de 40 ml com pegada wellness. Tem página inicial com lista de espera em três passos, produto e ingredientes, manifesto da marca, formulário para bares e atléticas parceiros, dúvidas e política de privacidade. Visual claro em azul noite e branco com o pouch em destaque.">
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="og.png">
<meta name="theme-color" content="#F4F6F9">
<link rel="icon" href="favicon.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;600;700&family=Playwrite+BR:wght@300&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<p class="announce"><a href="index.html#topo">Lote 001: 3.000 pouches numerados. Lançamento em 10/02/2027. Entre na fila</a></p>
<header class="top">
  <div class="wrap">
    <a href="index.html" aria-label="Nohang, início"><img class="wm" src="wordmark-marinho.svg" alt="Nohang" width="640" height="103"></a>
    <nav id="nav" aria-label="Principal"><ul>{nav}</ul></nav>
    <a class="btn r" href="index.html#topo" style="min-height:40px;padding:0 18px;font-size:12px">Entrar na fila</a>
    <button class="menu" id="menu" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="nav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  </div>
</header>
<main>
"""

FOOT = """</main>
<footer>
  <div class="wrap">
    <img class="selo" src="selo-branco.svg" alt="Nohang, After Party Shot" width="400" height="304">
    <nav aria-label="Rodapé"><ul>
      <li><a href="produto.html">Produto</a></li><li><a href="sobre.html">Sobre</a></li><li><a href="parceiros.html">Parceiros</a></li><li><a href="duvidas.html">Dúvidas</a></li><li><a href="blog.html">Blog</a></li><li><a href="privacidade.html">Privacidade</a></li>
    </ul></nav>
    <p>Instagram e TikTok: <a href="https://instagram.com/nohang.co">@nohang.co</a></p>
    <p class="legal">Suplemento alimentar. Este produto não é um medicamento. Não exceder a recomendação diária de consumo indicada na embalagem. Mantenha fora do alcance de crianças. Produto destinado a maiores de 18 anos. Se beber, não dirija, e beba com moderação.</p>
  </div>
</footer>
<script src="app.js"></script>
{hot}
</body>
</html>
"""

HOT = """<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>"""

LOTE = """<section class="night" id="lote">
  <div class="wrap lote">
    <div>
      <p class="big">3.000<small>pouches numerados no Lote 001</small></p>
      <div class="perks">
        <p><b>Quem indica, sobe na fila.</b> Depois de entrar, você recebe um link só seu.</p>
        <p><b>Os 100 primeiros ganham um kit.</b></p>
        <p><b>Pré-venda do Kit Carnaval</b> abre quando a fábrica confirmar a data de entrega. A fila sabe antes.</p>
      </div>
    </div>
    <div>
      <p style="color:var(--suave);font-weight:600;font-size:14px">Lançamento na Quarta-feira de Nohang</p>
      <h2 style="margin-top:10px">10 de fevereiro de 2027</h2>
      <div class="count" id="count"></div>
    </div>
  </div>
</section>"""

CTA = """<section class="final">
  <div class="wrap">
    <h2>A noite acaba. O cuidado começa.</h2>
    <p class="lede" style="margin:16px auto 0">Entre na fila do Lote 001 e mande seu link para quem divide o happy hour com você.</p>
    <a class="btn" href="index.html#topo">Quero o Lote 001</a>
  </div>
</section>"""

INGR = """<ul class="ingr" id="ingr"></ul>
<p class="fine">Fórmula em validação final com a fábrica; a composição pode ter ajustes até o lançamento. Nohang é um suplemento alimentar, não um medicamento, e não cura nem previne ressaca.</p>"""

PAGES = {}

PAGES["index.html"] = ("Nohang — After Party Shot", "Nohang, o After Party Shot: um shot funcional de 40 ml para fechar a noite cuidando de você. Zero açúcar, sem álcool. Entre na fila do Lote 001.", f"""
<section class="hero" id="topo">
  <div class="wrap">
    <h1 class="aps">After Party Shot</h1>
    <p class="sub">Chegou em casa? Nohang e um copo de água. Um shot funcional de 40 ml, zero açúcar e sem álcool, para fechar a noite cuidando de você.</p>
    <div class="stage">
      <p class="note hand" aria-hidden="true">Seu lugar no Lote 001
        <svg viewBox="0 0 54 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 8c14-8 34-6 46 12"/><path d="M40 18l8 3 1-9"/></svg>
      </p>
      <img class="pouch" src="pouch.webp" alt="Pouch azul noite da Nohang com bico, logo, sol nascendo e a inscrição After Party Shot 40 ml" width="582" height="933" fetchpriority="high">
      <div class="shadow" aria-hidden="true"></div>
      <div class="pill" id="pill">
        <form id="wl" novalidate>
          <div class="dots" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
          <label for="nome" class="hp">Seu nome</label>
          <input id="nome" name="nome" type="text" autocomplete="given-name" placeholder="Seu nome">
          <label for="email" class="hp">Seu e-mail</label>
          <input id="email" name="email" type="email" autocomplete="email" placeholder="Seu e-mail" hidden>
          <label for="whats" class="hp">Seu WhatsApp com DDD</label>
          <input id="whats" name="whats" type="tel" autocomplete="tel" inputmode="tel" placeholder="Seu WhatsApp com DDD" hidden>
          <input class="hp" id="empresa" name="empresa" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="go" type="submit" aria-label="Continuar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
        </form>
        <label class="consent"><input id="ok" type="checkbox"><span>Tenho 18 anos ou mais e quero receber o aviso do lançamento e novidades da Nohang por e-mail e WhatsApp, conforme a <a href="privacidade.html">política de privacidade</a>. Posso sair quando quiser.</span></label>
        <p class="msg" id="msg" role="alert"></p>
        <p class="hp" id="step" aria-live="polite">Passo 1 de 3: nome</p>
        <div class="done" id="done" tabindex="-1"></div>
      </div>
    </div>
    <p class="under">Os 100 primeiros da fila ganham um kit. Quem indica, sobe.</p>
  </div>
</section>

<section class="pillars" aria-label="Destaques">
  <div class="wrap">
    <div><b>Zero açúcar</b><span>zero mesmo</span></div>
    <div><b>Sem álcool</b><span>e sem gás, sem corante</span></div>
    <div><b>40 ml no bolso</b><span>pouch com bico</span></div>
    <div><b>Ingredientes estudados</b><span>cravo, B1, B6, B12, zinco</span></div>
  </div>
</section>

<section class="white">
  <div class="wrap">
    <h2 class="center" style="text-align:center">Por que a Nohang existe.</h2>
    <div class="story3">
      <div><p class="k">O problema</p><h3>Eu tinha que trabalhar cedo na sexta.</h3><p>Toda quinta boa virava uma sexta pela metade. Eu não queria parar de sair.</p></div>
      <div><p class="k">O que existia</p><h3>Tudo tinha cara de remédio.</h3><p>Embalagem de doença e promessa sem ciência. Nada que desse vontade de levar no bolso.</p></div>
      <div><p class="k">A solução</p><h3>Então eu criei a Nohang.</h3><p>Um ritual de dez segundos para fechar a noite cuidando de você.</p></div>
    </div>
    <div class="cta-band"><a class="btn ghost" href="como-nasceu-a-nohang.html">Ler a história completa</a></div>
  </div>
</section>

<section class="center">
  <div class="wrap">
    <h2>Abre. Toma. Dorme.</h2>
    <p class="lede">O ritual cabe na volta pra casa.</p>
    <div class="ritual" style="text-align:left">
      <div>
        <svg class="ico" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 6h12v6H16z"/><path d="M14 12h16l4 8v16a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V20z"/></svg>
        <h3>Abre</h3><p>Chegou em casa: tira a tampa do pouch. Antes do celular, antes da cama.</p>
      </div>
      <div>
        <svg class="ico" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8h20l-2 28H14z"/><path d="M13 18h18"/></svg>
        <h3>Toma</h3><p>Os 40 ml de uma vez e um copo de água. Leva dez segundos.</p>
      </div>
      <div>
        <svg class="ico" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 30a12 12 0 0 1 24 0"/><path d="M4 30h36M22 10v5M9 17l3.5 3.5M35 17l-3.5 3.5"/></svg>
        <h3>Dorme</h3><p>Você aproveitou a quinta. A manhã de sexta também é sua.</p>
      </div>
    </div>
  </div>
</section>

<section class="white">
  <div class="wrap inside">
    <div class="pair"><img src="pouch-par.webp" alt="Dois pouches Nohang lado a lado" width="880" height="700" loading="lazy"></div>
    <div>
      <h2>O que tem dentro.</h2>
      <p class="lede">Ingredientes com estudo por trás, numa dose só.</p>
      {INGR}
      <div class="cta-band" style="justify-content:flex-start"><a class="btn ghost" href="produto.html">Ver o produto</a></div>
    </div>
  </div>
</section>

<section class="center">
  <div class="wrap">
    <h2>Do Carnaval para toda quinta.</h2>
    <p class="lede">Dois jeitos de ter Nohang em casa. Preço e data saem primeiro para quem está na fila.</p>
    <div class="offers">
      <div class="offer">
        <p class="tag">Pré-venda em breve</p>
        <h3>Kit Carnaval</h3>
        <p class="big2">5 pouches</p>
        <p>Um para cada noite do Carnaval de 2027. A pré-venda abre quando a fábrica confirmar a data de entrega.</p>
      </div>
      <div class="offer dark">
        <p class="tag">Em breve</p>
        <h3>Clube Quinta Nohang</h3>
        <p class="big2">Todo mês</p>
        <p>Seus pouches chegam em casa antes do happy hour. Sem precisar lembrar de comprar.</p>
      </div>
    </div>
    <div class="cta-band"><a class="btn" href="#topo">Entrar na fila</a></div>
  </div>
</section>

{LOTE}

<section>
  <div class="wrap">
    <h2 class="center" style="text-align:center;margin-bottom:36px">Do blog.</h2>
    <a class="card-post" href="como-nasceu-a-nohang.html" style="max-width:860px;margin:0 auto">
      <div class="thumb"><img src="pouch.webp" alt="" width="582" height="933" loading="lazy"></div>
      <div><p class="meta">Construindo do zero · 5 min de leitura</p><h2>Como nasceu a Nohang</h2><p>Toda quinta eu tinha que escolher entre aproveitar a noite e chegar inteiro no trabalho na sexta cedo. Eu cansei de escolher.</p></div>
    </a>
  </div>
</section>

<section class="white center">
  <div class="wrap">
    <h2>Antes que você pergunte.</h2>
    <div class="faq" id="faq" data-n="4"></div>
    <div class="cta-band"><a class="btn ghost" href="duvidas.html">Ver todas as dúvidas</a></div>
  </div>
</section>
""")

PAGES["produto.html"] = ("Produto — Nohang After Party Shot", "O que tem dentro do After Party Shot da Nohang: cravo, vitaminas B1, B6 e B12, zinco, magnésio e vitamina C, em um pouch de 40 ml.", f"""
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">O produto</p>
    <h1 class="aps">After Party Shot</h1>
    <p class="lede">Um suplemento alimentar líquido em dose única de 40 ml, num pouch com bico que cabe no bolso. Feito para o fim da noite.</p>
  </div>
</section>

<section style="padding-top:24px">
  <div class="wrap inside">
    <div class="viewer" id="viewer" tabindex="0" aria-label="Pouch da Nohang em 3D. Arraste para girar; use as setas do teclado ou os botões para ver frente e verso.">
      <div class="stage3d"><img class="v-fallback" src="pouch.webp" alt="Pouch azul noite da Nohang" width="582" height="933"></div>
      <p class="v-hint" aria-hidden="true">Arraste para girar</p>
      <div class="v-ctrl">
        <button class="btn ghost" type="button" id="v-front">Frente</button>
        <button class="btn ghost" type="button" id="v-back">Verso</button>
        <button class="btn" type="button" id="v-spin" aria-pressed="true">Pausar giro</button>
      </div>
    </div>
    <div>
      <h2>O que tem dentro.</h2>
      <p class="lede">Ingredientes com estudo por trás, numa dose só. Sem cara de farmácia.</p>
      <div class="zeros"><span>Zero açúcar</span><span>Sem álcool</span><span>Sem corante</span><span>Sem gás</span></div>
      {INGR}
    </div>
  </div>
</section>

<section class="white">
  <div class="wrap split">
    <div>
      <h2>Como usar.</h2>
      <ol class="steps">
        <li>Chegou em casa: abra o bico do pouch.</li>
        <li>Tome os 40 ml de uma vez.</li>
        <li>Beba um copo de água e vá dormir.</li>
      </ol>
      <p class="fine" style="margin-top:20px">Uma dose por noite. Não exceda a recomendação da embalagem.</p>
    </div>
    <div class="tiles" style="margin-top:0">
      <div><h3>40 ml</h3><p>Dose única. Toma num gole, sem copo e sem preparo.</p></div>
      <div><h3>Pouch com bico</h3><p>Leve, cabe no bolso e na bolsa. Volta pra casa com você.</p></div>
      <div><h3>Lote numerado</h3><p>O Lote 001 tem 3.000 unidades.</p></div>
    </div>
  </div>
</section>

<section class="center">
  <div class="wrap prose">
    <h2 style="margin-top:0">O que a gente promete, e o que não.</h2>
    <p>A Nohang não cura nem previne ressaca. Nenhum suplemento faz isso, e a ciência sobre "remédios de ressaca" ainda é fraca. O que a gente oferece é um ritual de cuidado no fim da noite, com vitaminas e minerais que têm função conhecida no corpo, e um copo de água junto.</p>
  </div>
</section>

{CTA}
""")

PAGES["sobre.html"] = ("Sobre — Nohang", "A Nohang existe para devolver a sexta-feira para quem aproveitou a quinta. Wellness para quem também curte a noite.", f"""
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Sobre a Nohang</p>
    <h1>Devolver a sexta-feira para quem aproveitou a quinta.</h1>
  </div>
</section>

<section class="white">
  <div class="wrap split">
    <p class="quote">Wellness não é só para quem acorda às 5h.</p>
    <div class="prose" style="margin:0">
      <p>Tem gente que treina, trabalha, estuda e também sai na quinta. Para essa gente, cuidar de si não é escolher entre a noite e a manhã: é fechar a noite bem.</p>
      <p>A Nohang nasceu dessa ideia. Um shot funcional, bonito de mostrar, para o momento que todo mundo esquece: quando você chega em casa.</p>
      <p>Não somos o remédio feio com cara de doença. E não somos a desculpa para exagerar. Somos o amigo que lembra você de beber água antes de dormir.</p>
    </div>
  </div>
</section>

<section class="center">
  <div class="wrap">
    <h2>No que a gente acredita.</h2>
    <div class="tiles" style="text-align:left">
      <div><h3>Cuidado, sem sermão</h3><p>Ninguém precisa de bronca. Precisa de um lembrete gostoso de seguir.</p></div>
      <div><h3>Ciência sem bula</h3><p>Ingrediente com estudo por trás, explicado em uma frase. Sem promessa que a gente não pode cumprir.</p></div>
      <div><h3>Só para adultos</h3><p>A Nohang é feita para maiores de 18, e toda ação da marca segue essa regra.</p></div>
      <div><h3>A noite é sua, a manhã também</h3><p>Curtir com consciência é o novo normal. Wellness que cabe na vida real.</p></div>
    </div>
  </div>
</section>

<section class="white">
  <div class="wrap split">
    <div>
      <h2>Construindo do zero.</h2>
      <p class="lede">A Nohang é uma marca nova de São Paulo, criada por Rubens Mesquita. Os bastidores, da fórmula ao primeiro lote, estão no Instagram e no TikTok.</p>
      <div class="cta-band" style="justify-content:flex-start"><a class="btn" href="como-nasceu-a-nohang.html">Ler a história</a><a class="btn ghost" href="https://instagram.com/nohang.co">Seguir @nohang.co</a></div>
    </div>
    <div class="pair"><img src="pouch.webp" alt="Pouch da Nohang" width="582" height="933" loading="lazy" style="max-height:420px;width:auto;margin:0 auto"></div>
  </div>
</section>

{CTA}
""")

PAGES["parceiros.html"] = ("Parceiros — Nohang", "Bares, camarotes, atléticas e farmácias: venda Nohang, o After Party Shot, a partir do Carnaval de 2027.", f"""
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Para parceiros</p>
    <h1>Venda o último gesto da noite.</h1>
    <p class="lede">Estamos fechando os primeiros pontos de venda para o Carnaval de 2027 em São Paulo.</p>
  </div>
</section>

<section style="padding-top:16px">
  <div class="wrap">
    <div class="tiles">
      <div><h3>Bares e baladas</h3><p>Um produto para a saída: o cliente leva no bolso e lembra da sua casa no dia seguinte.</p></div>
      <div><h3>Camarotes e eventos</h3><p>Um cuidado no kit do convidado, com uma marca que dá orgulho de mostrar.</p></div>
      <div><h3>Atléticas universitárias</h3><p>Ações em eventos com público maior de 18 e produto para os kits da atlética.</p></div>
      <div><h3>Farmácias e conveniências</h3><p>Perto dos circuitos da noite, no balcão de quem está voltando para casa.</p></div>
    </div>
  </div>
</section>

<section class="white" id="contato">
  <div class="wrap">
    <h2 class="center" style="text-align:center">Fale com a gente.</h2>
    <p class="lede" style="text-align:center;margin:16px auto 36px">Conte sobre o seu negócio. A equipe da Nohang chama você no WhatsApp.</p>
    <form class="pform" id="pf" novalidate>
      <div class="two">
        <label>Seu nome<input id="p-nome" type="text" autocomplete="name"></label>
        <label>WhatsApp com DDD<input id="p-whats" type="tel" autocomplete="tel" inputmode="tel"></label>
      </div>
      <label>Nome do bar, camarote ou atlética<input id="p-negocio" type="text" autocomplete="organization"></label>
      <div class="two">
        <label>Tipo de parceria
          <select id="p-tipo">
            <option value="">Escolha</option>
            <option>Bar ou balada</option>
            <option>Camarote ou evento</option>
            <option>Atlética universitária</option>
            <option>Farmácia ou conveniência</option>
            <option>Promoter ou criador</option>
            <option>Outro</option>
          </select>
        </label>
        <label>Cidade<input id="p-cidade" type="text" autocomplete="address-level2" value="São Paulo"></label>
      </div>
      <label>Mensagem (opcional)<textarea id="p-msg"></textarea></label>
      <input class="hp" id="p-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="chk"><input id="p-ok" type="checkbox"><span>Autorizo a Nohang a entrar em contato pelo WhatsApp, conforme a <a href="privacidade.html">política de privacidade</a>.</span></label>
      <p class="msg" id="pmsg" role="alert"></p>
      <button class="btn" type="submit">Quero ser parceiro</button>
    </form>
  </div>
</section>
""")

PAGES["duvidas.html"] = ("Dúvidas — Nohang", "Perguntas frequentes sobre a Nohang, o After Party Shot: o que é, como tomar, quando chega e onde comprar.", """
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Dúvidas</p>
    <h1>Antes que você pergunte.</h1>
  </div>
</section>
<section style="padding-top:8px">
  <div class="wrap"><div class="faq" id="faq" style="margin-top:0"></div>
  <p class="lede center" style="text-align:center;margin:40px auto 0">Não achou? Mande uma mensagem no <a href="https://instagram.com/nohang.co">@nohang.co</a>.</p></div>
</section>
""" + CTA)

PAGES["privacidade.html"] = ("Política de privacidade — Nohang", "Como a Nohang coleta e usa seus dados na lista de espera e no contato com parceiros, conforme a LGPD.", """
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Privacidade</p>
    <h1>Política de privacidade</h1>
    <p class="lede">Como usamos seus dados, em linguagem simples.</p>
  </div>
</section>
<section style="padding-top:8px">
  <div class="wrap prose">
    <p class="note-box">Modelo para revisão jurídica antes de ir ao ar. Falta preencher: razão social, CNPJ, endereço e e-mail do responsável pelos dados.</p>
    <h2>Quem somos</h2>
    <p>A Nohang é uma marca de suplemento alimentar. O responsável pelos seus dados (controlador) é a empresa dona da marca, cuja razão social, CNPJ e endereço estão a preencher.</p>
    <h2>Quais dados coletamos</h2>
    <ul>
      <li>Na lista de espera: nome, e-mail, WhatsApp, a confirmação de que você tem 18 anos ou mais e, se houver, o código de quem indicou você.</li>
      <li>No formulário de parceiros: nome, WhatsApp, nome do negócio, tipo de parceria, cidade e a mensagem que você escrever.</li>
    </ul>
    <h2>Para que usamos</h2>
    <ul>
      <li>Avisar sobre o lançamento, a pré-venda e novidades da Nohang por e-mail e WhatsApp.</li>
      <li>Contar as indicações e definir a ordem da fila e os kits dos 100 primeiros.</li>
      <li>Responder pedidos de parceria.</li>
    </ul>
    <p>A base legal é o seu consentimento (art. 7º, I, da LGPD), que você dá ao marcar a caixa do formulário e pode retirar quando quiser.</p>
    <h2>Com quem compartilhamos</h2>
    <p>Só com os serviços que fazem o site e os envios funcionarem, como hospedagem, banco de dados e ferramentas de e-mail e WhatsApp. Não vendemos seus dados.</p>
    <h2>Por quanto tempo guardamos</h2>
    <p>Enquanto você quiser receber nossas mensagens. Se pedir para sair, apagamos seus dados, exceto o que a lei obrigar a guardar.</p>
    <h2>Seus direitos</h2>
    <p>Você pode pedir acesso, correção, exclusão dos seus dados ou sair da lista a qualquer momento, pelo e-mail do responsável (a preencher) ou por mensagem no <a href="https://instagram.com/nohang.co">@nohang.co</a>.</p>
    <h2>Menores de idade</h2>
    <p>A Nohang não coleta dados de menores de 18 anos. Se identificarmos um cadastro de menor, ele é apagado.</p>
    <p class="fine">Última atualização: dezembro de 2026.</p>
  </div>
</section>
""")

PAGES["blog.html"] = ("Blog — Nohang", "Bastidores da Nohang: a história da marca, a fórmula e o caminho até o Lote 001, contados pelo fundador.", """
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Blog</p>
    <h1>Construindo do zero.</h1>
    <p class="lede">Os bastidores da Nohang, da primeira ideia ao Lote 001.</p>
  </div>
</section>
<section style="padding-top:16px">
  <div class="posts">
    <a class="card-post" href="como-nasceu-a-nohang.html">
      <div class="thumb"><img src="pouch.webp" alt="" width="582" height="933"></div>
      <div>
        <p class="meta">20 de dezembro de 2026 · 5 min de leitura</p>
        <h2>Como nasceu a Nohang</h2>
        <p>Toda quinta eu tinha que escolher entre aproveitar a noite e chegar inteiro no trabalho na sexta cedo. Eu cansei de escolher.</p>
      </div>
    </a>
    <p class="lede center" style="text-align:center;margin:24px auto 0">Os próximos capítulos saem primeiro no <a href="https://instagram.com/nohang.co">@nohang.co</a>.</p>
  </div>
</section>
""" + CTA)

PAGES["como-nasceu-a-nohang.html"] = ("Como nasceu a Nohang — Blog Nohang", "Rubens Mesquita, fundador da Nohang, conta como a sexta-feira perdida depois do happy hour virou uma marca de wellness para quem também curte a noite.", """
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BlogPosting","headline":"Como nasceu a Nohang","datePublished":"2026-12-20","author":{"@type":"Person","name":"Rubens Mesquita","jobTitle":"Fundador"},"publisher":{"@type":"Organization","name":"Nohang"},"image":"og.png"}</script>
<article>
<section class="phead">
  <div class="wrap">
    <p class="eyebrow"><a href="blog.html" style="text-decoration:none">Blog</a> · Construindo do zero</p>
    <h1>Como nasceu a Nohang</h1>
    <div class="byline"><span class="avatar" aria-hidden="true">RM</span><span style="text-align:left"><b>Rubens Mesquita</b><span class="meta">Fundador · 20 de dezembro de 2026 · 5 min de leitura</span></span></div>
  </div>
</section>
<section style="padding-top:16px">
  <div class="article">
    <p>Toda quinta-feira a mesma conta se repetia na minha cabeça. O happy hour com os amigos era o melhor momento da semana. Mas na sexta eu tinha que trabalhar cedo, e eu sabia exatamente como ia ser aquela manhã.</p>
    <p>O despertador tocava, eu levantava no automático e passava o dia inteiro pela metade. A reunião das 9h parecia durar três horas. O que eu tinha aproveitado na quinta, eu pagava com a sexta inteira.</p>
    <p>Durante muito tempo eu achei que só existiam dois caminhos: ficar em casa ou aceitar a sexta perdida.</p>

    <h2>A pergunta que mudou tudo</h2>
    <p>Um dia, voltando pra casa depois de um happy hour, me veio uma pergunta simples: por que a gente cuida de tudo na vida, menos do fim da noite?</p>
    <p>A gente faz skincare, treina, toma vitamina de manhã, conta passo. Mas o momento em que você chega em casa, tira o tênis e cai na cama, esse ninguém cuida. É justamente o momento que mais pesa no dia seguinte.</p>
    <blockquote>Eu não queria parar de sair. Eu queria chegar inteiro na sexta.</blockquote>

    <h2>O que eu encontrei na farmácia</h2>
    <p>Fui procurar o que existia. Encontrei produtos com cara de remédio, embalagem de doença e promessas que nenhuma ciência sustenta. Nada que eu tivesse vontade de carregar no bolso, muito menos de mostrar para os meus amigos.</p>
    <p>E percebi outra coisa: as marcas que eu admirava, de bebida e de wellness, tinham conseguido virar parte do estilo de vida das pessoas. Ninguém tinha feito isso para o fim da noite.</p>

    <h2>Do problema para a Nohang</h2>
    <p>Foi daí que nasceu a ideia de um ritual, e não de um remédio. Chegou em casa? Um shot de 40 ml e um copo de água. Dez segundos, antes de dormir.</p>
    <p>Fui atrás de ingredientes com estudo por trás: extrato de cravo, vitaminas do complexo B, zinco, magnésio e vitamina C. Sem açúcar, sem álcool, sem corante e sem gás. A fórmula está em validação final com a fábrica, e eu prefiro atrasar um dia a lançar algo em que eu não acredite.</p>
    <p>E eu fiz questão de uma regra desde o começo: a Nohang não promete curar ressaca. Nenhum suplemento faz isso, e quem diz o contrário está vendendo mentira. A Nohang é cuidado, não permissão para exagerar.</p>

    <h2>Por que um pouch azul</h2>
    <p>Eu queria um produto que coubesse no bolso da calça e na bolsa, que voltasse pra casa com você. Daí veio o pouch com bico. O azul noite com o sol nascendo é a história inteira da marca num desenho só: a noite que vira manhã.</p>

    <h2>Construindo do zero, em público</h2>
    <p>Eu não tenho uma grande empresa por trás. Tenho uma ideia, uma fórmula sendo validada e a decisão de mostrar cada passo no Instagram e no TikTok, os acertos e os erros.</p>
    <p>O Lote 001 vai ter 3.000 pouches numerados, e o lançamento é na Quarta-feira de Cinzas, 10 de fevereiro de 2027. Quem estiver na fila fica sabendo de tudo primeiro.</p>
    <blockquote>A noite é sua. A sexta também.</blockquote>
    <p>Se você também já perdeu uma sexta por causa de uma quinta boa, a Nohang foi feita pensando em você.</p>
    <p class="sign">Rubens</p>
  </div>
  <div class="endbox">
    <h2 style="margin:0 0 10px">Entre na fila do Lote 001.</h2>
    <p class="lede" style="margin:0 auto 20px">Os 100 primeiros ganham um kit. Quem indica, sobe.</p>
    <a class="btn" href="index.html#topo">Quero o Lote 001</a>
  </div>
</section>
</article>
""")

for fname, (title, desc, body) in PAGES.items():
    nav = "".join(f'<li><a href="{h}"{" aria-current=\"page\"" if h == fname else ""}>{t}</a></li>' for h, t in NAV)
    has_fields = "<input" in body or "<select" in body
    foot = FOOT.format(hot=HOT if has_fields else "")
    if 'id="viewer"' in body:
        foot = foot.replace('<script src="app.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/environments/RoomEnvironment.js"></script>\n<script src="viewer3d.js"></script>\n<script src="app.js"></script>')
    page = HEAD.format(title=html.escape(title), desc=html.escape(desc), nav=nav) + body + foot
    open(os.path.join(HERE, fname), "w", encoding="utf-8").write(page)
    print("ok", fname)
