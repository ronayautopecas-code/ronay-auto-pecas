// Recursos da loja usados em todas as páginas do catálogo:
//  1) Carrinho: o cliente junta vários produtos (seletor − n + nos cartões ou "Adicionar ao carrinho"
//     na página do produto) e envia tudo numa mensagem só pelo WhatsApp da loja.
//  2) Tamanho escolhido: na página do produto, o cliente toca no tamanho e ele vai junto na cotação.
//  3) Rodapé com endereço, horário e Instagram da loja.
//  4) Contador de cliques (GoatCounter). Fica desligado até preencher GOATCOUNTER abaixo.
//  5) Estoque pela planilha do Google: Status e "Tamanhos sem estoque" de cada produto vêm da
//     planilha PLANILHA_ID (aba "Estoque") e substituem o que está no produtos.js.
// Para usar: <script src="loja.js"></script> antes do </body> (nas pastas: "../loja.js"),
// depois do produtos.js e do grade.js.
(function () {
  // ======== CONFIGURAÇÃO ========
  const WHATSAPP_LOJA = "5511985823312";      // recebe as cotações e os orçamentos
  const GOATCOUNTER = "";                     // ex.: "ronay" (o código da conta em goatcounter.com)
  const PLANILHA_ID = "1ZTKlxJhd51n7Y1J1StmB6q-dGGINQq3JB-QW7eZYFHY"; // planilha "Estoque do Catálogo Online - Ronay"
  const LOJA = {
    nome: "Ronay Auto Peças e Casa da Borracha",
    endereco: "R. Fernando Pessoa, 1126 – Vila Santo Antônio, Jandira – SP, 06622-175",
    mapa: "https://www.google.com/maps/search/?api=1&query=Ronay+Auto+Pe%C3%A7as+e+Casa+da+Borracha+Jandira&query_place_id=ChIJyUnzaroGz5QRBz4kT9D9V-w",
    horario: "Seg. a sex. das 8h às 18h • Sáb. das 8h às 12h",
    telefone: "(11) 98582-3312",
    instagram: "autopecasronay"
  };
  // ==============================

  const CHAVE = "ronay_orcamento_v1";
  const pasta = (location.pathname.match(/\/(vonixx|pecas|oleos)\//) || [])[1] || "";
  const NOME_CATALOGO = { vonixx: "Vonixx", pecas: "Peças", oleos: "Óleos" };

  // ---------- Contador de cliques ----------
  function contar(caminho, titulo) {
    try {
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: caminho, title: titulo || caminho, event: true });
      }
    } catch (e) { /* contador é opcional */ }
  }
  if (GOATCOUNTER) {
    const gc = document.createElement("script");
    gc.async = true;
    gc.src = "https://gc.zgo.at/count.js";
    gc.dataset.goatcounter = "https://" + GOATCOUNTER + ".goatcounter.com/count";
    document.head.appendChild(gc);
  }
  document.addEventListener("click", function (e) {
    const alvo = e.target.closest("[data-contar]");
    if (alvo) contar(alvo.dataset.contar, alvo.dataset.contarTitulo);
  });

  // ---------- Armazenamento do orçamento ----------
  let memoria = [];
  function ler() {
    try {
      const t = localStorage.getItem(CHAVE);
      return t ? JSON.parse(t) : [];
    } catch (e) { return memoria; }
  }
  function salvar(lista) {
    memoria = lista;
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) { /* segue em memória */ }
    atualizarPilula();
    marcarBotoes();
  }

  function chaveTam(s) { return String(s || "").toLowerCase().replace(/\s+/g, "").replace(/\./g, ","); }
  function tamanhosDo(item) {
    if (!item || item.tamanho == null) return [];
    let lista;
    if (Array.isArray(item.tamanho)) {
      lista = item.tamanho.map(function (t) { return { nome: t.nome, estoque: t.estoque !== false }; });
    } else {
      lista = String(item.tamanho).split("•").map(function (s) { return s.trim(); })
        .filter(Boolean).map(function (n) { return { nome: n, estoque: true }; });
    }
    // Tamanhos sem estoque vindos da planilha, ex.: "500 ml, 1,5L" (a vírgula do 1,5 não atrapalha)
    if (item.tamanhosSemEstoque) {
      let resto = "," + chaveTam(item.tamanhosSemEstoque).replace(/;/g, ",") + ",";
      lista.slice().sort(function (a, b) { return chaveTam(b.nome).length - chaveTam(a.nome).length; })
        .forEach(function (t) {
          const k = "," + chaveTam(t.nome) + ",";
          const i = resto.indexOf(k);
          t.estoque = i === -1;
          if (i !== -1) resto = resto.slice(0, i) + resto.slice(i + k.length - 1);
        });
    }
    return lista;
  }
  function tamanhoPadrao(item) {
    const lista = tamanhosDo(item);
    const ok = lista.filter(function (t) { return t.estoque; });
    return (ok[0] || lista[0] || { nome: "" }).nome;
  }

  function adicionar(id, tamanho, quantidade) {
    const n = Math.max(1, quantidade || 1);
    if (typeof produtos === "undefined" || !produtos[id]) return;
    const item = produtos[id];
    const tams = tamanhosDo(item).map(function (t) { return t.nome; });
    const tam = tamanho != null ? tamanho : tamanhoPadrao(item);
    const lista = ler();
    const chave = pasta + ":" + id + ":" + tam;
    const existente = lista.find(function (x) { return x.chave === chave; });
    if (existente) existente.qtd += n;
    else lista.push({
      chave: chave, pasta: pasta, id: id,
      nome: item.nomeCard || item.titulo,
      imagem: new URL(item.imagem, location.href).href,
      tamanhos: tams, tamanho: tam, qtd: n
    });
    salvar(lista);
    avisar("Adicionado ao carrinho");
    contar("carrinho/adicionar/" + pasta + "/" + id, "Carrinho +: " + (item.nomeCard || item.titulo));
  }

  // Tira 1 unidade do tamanho padrão do produto (usado pelo "−" dos cartões)
  function diminuir(id) {
    if (typeof produtos === "undefined" || !produtos[id]) return;
    const chave = pasta + ":" + id + ":" + tamanhoPadrao(produtos[id]);
    const lista = ler();
    const i = lista.findIndex(function (x) { return x.chave === chave; });
    if (i === -1) return;
    lista[i].qtd -= 1;
    if (lista[i].qtd <= 0) lista.splice(i, 1);
    salvar(lista);
  }

  // ---------- Estoque pela planilha ----------
  const CHAVE_ESTOQUE = "ronay_estoque_v1";
  const NOMES_PASTA = { vonixx: "vonixx", oleos: "oleos", pecas: "pecas" };
  function semAcento(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }

  function lerCSV(texto) {
    const linhas = []; let linha = []; let campo = ""; let aspas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (aspas) {
        if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (c === '"') aspas = false;
        else campo += c;
      } else if (c === '"') aspas = true;
      else if (c === ",") { linha.push(campo); campo = ""; }
      else if (c === "\n") { linha.push(campo); linhas.push(linha); linha = []; campo = ""; }
      else if (c !== "\r") campo += c;
    }
    if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
    return linhas;
  }

  // Converte o CSV da planilha em { "vonixx:acidus": { sem: true, tams: [...] }, ... }
  function mapaEstoque(csv) {
    const linhas = lerCSV(csv);
    if (!linhas.length) return null;
    const cab = linhas[0].map(semAcento);
    const iCat = cab.indexOf("catalogo"), iCod = cab.indexOf("codigo"), iSt = cab.indexOf("status");
    const iTam = cab.indexOf("tamanhos sem estoque");
    if (iCat === -1 || iCod === -1 || iSt === -1) return null;
    const mapa = {};
    linhas.slice(1).forEach(function (l) {
      const cat = NOMES_PASTA[semAcento(l[iCat])];
      const cod = String(l[iCod] || "").trim();
      if (!cat || !cod) return;
      mapa[cat + ":" + cod] = {
        sem: semAcento(l[iSt]) === "sem estoque",
        tams: iTam === -1 ? "" : String(l[iTam] || "").trim()
      };
    });
    return mapa;
  }

  function aplicarEstoque(mapa) {
    if (!mapa || typeof produtos === "undefined" || !pasta) return false;
    let mudou = false;
    Object.keys(produtos).forEach(function (id) {
      const info = mapa[pasta + ":" + id];
      if (!info) return;
      const item = produtos[id];
      const status = info.sem ? "Sem estoque" : "✔ Pronta Entrega";
      if (item.status !== status || (item.tamanhosSemEstoque || "") !== info.tams) mudou = true;
      item.status = status;
      item.tamanhosSemEstoque = info.tams;
    });
    return mudou;
  }

  const aoMudarEstoque = [];
  (function carregarEstoque() {
    if (!PLANILHA_ID || typeof produtos === "undefined" || !pasta) return;
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_ESTOQUE) || "null");
      if (salvo && salvo.mapa) aplicarEstoque(salvo.mapa);
    } catch (e) { /* sem cache */ }
    const url = "https://docs.google.com/spreadsheets/d/" + PLANILHA_ID +
      "/gviz/tq?tqx=out:csv&sheet=Estoque&t=" + Math.floor(Date.now() / 60000);
    fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (csv) {
        const mapa = mapaEstoque(csv);
        if (!mapa) return;
        try { localStorage.setItem(CHAVE_ESTOQUE, JSON.stringify({ mapa: mapa, em: Date.now() })); } catch (e) { /* ok */ }
        if (aplicarEstoque(mapa)) aoMudarEstoque.forEach(function (f) { f(); });
      })
      .catch(function () { /* sem planilha: fica o que está no produtos.js */ });
  })();
  if (window.RonayGrade) {
    window.RonayGrade.atualizar();
    aoMudarEstoque.push(function () { window.RonayGrade.atualizar(); });
  }

  // ---------- Estilos ----------
  const css = document.createElement("style");
  css.textContent =
    "body{padding-bottom:84px}" +
    ".orc-pilula{position:fixed;left:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:1000;display:none;align-items:center;gap:8px;" +
    "background:#f8fafc;color:#0f172a;border:none;font:700 14px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:12px 18px;" +
    "border-radius:9999px;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;transition:transform .2s ease}" +
    ".orc-pilula:hover{transform:translateY(-2px)}" +
    ".orc-pilula .n{background:#25d366;color:#fff;border-radius:9999px;min-width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;padding:0 6px}" +
    ".orc-fundo{position:fixed;inset:0;background:rgba(2,6,15,.7);z-index:1001;display:none}" +
    ".orc-painel{position:fixed;right:0;top:0;bottom:0;width:min(420px,100%);background:#0b1120;color:#f8fafc;z-index:1002;display:none;flex-direction:column;" +
    "border-left:1px solid rgba(255,255,255,.08);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}" +
    ".orc-aberto .orc-fundo{display:block}.orc-aberto .orc-painel{display:flex}" +
    ".orc-topo{display:flex;justify-content:space-between;align-items:center;padding:1rem 1.1rem;border-bottom:1px solid rgba(255,255,255,.08)}" +
    ".orc-topo h3{font-size:1.05rem;font-weight:800}" +
    ".orc-fechar{background:none;border:none;color:#94a3b8;font-size:1.6rem;cursor:pointer;line-height:1}" +
    ".orc-lista{flex:1;overflow-y:auto;padding:.6rem 1.1rem}" +
    ".orc-item{display:grid;grid-template-columns:56px 1fr;gap:.75rem;padding:.75rem 0;border-bottom:1px solid rgba(255,255,255,.06)}" +
    ".orc-item img{width:56px;height:56px;object-fit:cover;border-radius:8px;background:#05080f}" +
    ".orc-nome{font-size:.86rem;font-weight:600;line-height:1.3;margin-bottom:.45rem}" +
    ".orc-cat{font-size:.7rem;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px}" +
    ".orc-linha{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}" +
    ".orc-linha select{background:#0f172a;color:#f8fafc;border:1px solid rgba(255,255,255,.16);border-radius:6px;padding:.3rem .4rem;font-size:.8rem}" +
    ".orc-qtd{display:inline-flex;align-items:center;border:1px solid rgba(255,255,255,.16);border-radius:6px;overflow:hidden}" +
    ".orc-qtd button{background:#0f172a;color:#f8fafc;border:none;width:28px;height:28px;cursor:pointer;font-size:1rem}" +
    ".orc-qtd span{min-width:28px;text-align:center;font-size:.85rem;font-weight:700}" +
    ".orc-remover{background:none;border:none;color:#f87171;font-size:.78rem;cursor:pointer;margin-left:auto}" +
    ".orc-vazio{color:#94a3b8;text-align:center;padding:2.5rem 1rem;font-size:.9rem}" +
    ".orc-rodape{padding:1rem 1.1rem calc(1rem + env(safe-area-inset-bottom));border-top:1px solid rgba(255,255,255,.08);display:grid;gap:.5rem}" +
    ".orc-enviar{display:block;text-align:center;background:#25d366;color:#fff;text-decoration:none;font-weight:700;padding:.85rem;border-radius:8px}" +
    ".orc-enviar.off{opacity:.4;pointer-events:none}" +
    ".orc-limpar{background:none;border:none;color:#94a3b8;font-size:.8rem;cursor:pointer}" +
    ".orc-aviso{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);background:#f8fafc;color:#0f172a;" +
    "padding:.6rem 1rem;border-radius:9999px;font:600 13px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;opacity:0;transition:all .25s ease;z-index:1003;pointer-events:none}" +
    ".orc-aviso.on{opacity:1;transform:translateX(-50%) translateY(0)}" +
    ".tam-escolha{cursor:pointer;font-family:inherit}" +
    ".tam-escolha.escolhido{background:var(--accent,#38bdf8)!important;color:#04111f!important}" +
    ".tam-dica{font-size:.78rem;color:#94a3b8;margin-top:.15rem}" +
    ".add-linha{display:flex;gap:.6rem;margin-top:.75rem;align-items:stretch}" +
    ".qtd-prod{display:inline-flex;align-items:center;border:1.5px solid rgba(255,255,255,.2);border-radius:8px;overflow:hidden;flex-shrink:0}" +
    ".qtd-prod button{width:40px;height:100%;min-height:46px;background:transparent;border:none;color:#f8fafc;font-size:1.25rem;font-weight:700;cursor:pointer;font-family:inherit}" +
    ".qtd-prod button:hover{background:rgba(255,255,255,.08)}" +
    ".qtd-prod .n{min-width:32px;text-align:center;font-weight:700;font-size:1rem}" +
    ".btn-add-orc{flex:1;display:block;width:100%;padding:.8rem 1.25rem;border-radius:8px;border:1.5px solid rgba(255,255,255,.2);background:transparent;" +
    "color:#f8fafc;font-weight:700;font-size:.95rem;cursor:pointer;font-family:inherit;transition:all .2s ease}" +
    ".btn-add-orc:hover{border-color:var(--accent,#38bdf8);color:var(--accent,#38bdf8)}" +
    ".rodape-loja{position:relative;z-index:1;max-width:1120px;margin:2.5rem auto 0;padding:1.5rem 1rem;border-top:1px solid rgba(255,255,255,.08);" +
    "color:#94a3b8;font-size:.85rem;line-height:1.7;text-align:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}" +
    ".rodape-loja strong{color:#f8fafc;display:block;font-size:.95rem;margin-bottom:.3rem}" +
    ".rodape-loja a{color:#e2e8f0}" +
    "@media (max-width:640px){.orc-pilula{padding:12px 14px;font-size:13px}}";
  document.head.appendChild(css);

  // ---------- Pílula e painel do orçamento ----------
  const pilula = document.createElement("button");
  pilula.type = "button";
  pilula.className = "orc-pilula";
  pilula.innerHTML = '<span>🛒 Carrinho</span><span class="n">0</span>';
  document.body.appendChild(pilula);

  const fundo = document.createElement("div");
  fundo.className = "orc-fundo";
  const painel = document.createElement("aside");
  painel.className = "orc-painel";
  painel.setAttribute("aria-label", "Meu carrinho");
  painel.innerHTML =
    '<div class="orc-topo"><h3>🛒 Meu carrinho</h3><button type="button" class="orc-fechar" aria-label="Fechar">×</button></div>' +
    '<div class="orc-lista"></div>' +
    '<div class="orc-rodape"><a class="orc-enviar" target="_blank" rel="noopener noreferrer">Enviar carrinho no WhatsApp</a>' +
    '<button type="button" class="orc-limpar">Esvaziar carrinho</button></div>';
  document.body.appendChild(fundo);
  document.body.appendChild(painel);
  const listaEl = painel.querySelector(".orc-lista");
  const enviarEl = painel.querySelector(".orc-enviar");

  function abrir() { document.documentElement.classList.add("orc-aberto"); desenharPainel(); contar("carrinho/abrir", "Carrinho: abrir"); }
  function fechar() { document.documentElement.classList.remove("orc-aberto"); }
  pilula.addEventListener("click", abrir);
  fundo.addEventListener("click", fechar);
  painel.querySelector(".orc-fechar").addEventListener("click", fechar);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });
  painel.querySelector(".orc-limpar").addEventListener("click", function () {
    if (!ler().length) return;
    salvar([]);
    desenharPainel();
  });

  function mensagemOrcamento(lista) {
    const linhas = lista.map(function (x, i) {
      return (i + 1) + ". " + x.nome + (x.tamanho ? " — " + x.tamanho : "") + " — " + x.qtd + " un.";
    });
    return "Olá! Gostaria de um orçamento destes produtos:\n\n" + linhas.join("\n") + "\n\n(Enviado pelo catálogo online)";
  }

  function desenharPainel() {
    const lista = ler();
    listaEl.innerHTML = "";
    if (!lista.length) {
      listaEl.innerHTML = '<p class="orc-vazio">Seu carrinho está vazio.<br>Use o <strong>+</strong> dos produtos para adicionar.</p>';
    }
    lista.forEach(function (x, i) {
      const linha = document.createElement("div");
      linha.className = "orc-item";
      const img = document.createElement("img");
      img.src = x.imagem; img.alt = "";
      const info = document.createElement("div");
      const cat = document.createElement("div");
      cat.className = "orc-cat"; cat.textContent = NOME_CATALOGO[x.pasta] || "";
      const nome = document.createElement("div");
      nome.className = "orc-nome"; nome.textContent = x.nome;
      const controles = document.createElement("div");
      controles.className = "orc-linha";
      if (x.tamanhos && x.tamanhos.length > 1) {
        const sel = document.createElement("select");
        sel.setAttribute("aria-label", "Tamanho");
        x.tamanhos.forEach(function (t) {
          const o = document.createElement("option");
          o.value = t; o.textContent = t; if (t === x.tamanho) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", function () {
          const l = ler(); l[i].tamanho = sel.value; l[i].chave = l[i].pasta + ":" + l[i].id + ":" + sel.value; salvar(l); desenharPainel();
        });
        controles.appendChild(sel);
      } else if (x.tamanho) {
        const t = document.createElement("span");
        t.style.fontSize = ".8rem"; t.style.color = "#cbd5e1"; t.textContent = x.tamanho;
        controles.appendChild(t);
      }
      const qtd = document.createElement("div");
      qtd.className = "orc-qtd";
      qtd.innerHTML = '<button type="button" aria-label="Diminuir">−</button><span></span><button type="button" aria-label="Aumentar">+</button>';
      qtd.querySelector("span").textContent = x.qtd;
      const bts = qtd.querySelectorAll("button");
      bts[0].addEventListener("click", function () { const l = ler(); l[i].qtd = Math.max(1, l[i].qtd - 1); salvar(l); desenharPainel(); });
      bts[1].addEventListener("click", function () { const l = ler(); l[i].qtd += 1; salvar(l); desenharPainel(); });
      controles.appendChild(qtd);
      const rem = document.createElement("button");
      rem.type = "button"; rem.className = "orc-remover"; rem.textContent = "Remover";
      rem.addEventListener("click", function () { const l = ler(); l.splice(i, 1); salvar(l); desenharPainel(); });
      controles.appendChild(rem);
      info.appendChild(cat); info.appendChild(nome); info.appendChild(controles);
      linha.appendChild(img); linha.appendChild(info);
      listaEl.appendChild(linha);
    });
    enviarEl.classList.toggle("off", !lista.length);
    enviarEl.href = "https://wa.me/" + WHATSAPP_LOJA + "?text=" + encodeURIComponent(mensagemOrcamento(lista));
  }
  enviarEl.addEventListener("click", function () {
    const lista = ler();
    contar("carrinho/enviar", "Carrinho enviado (" + lista.length + " itens)");
  });

  function atualizarPilula() {
    const total = ler().reduce(function (s, x) { return s + x.qtd; }, 0);
    pilula.style.display = total ? "inline-flex" : "none";
    pilula.querySelector(".n").textContent = total;
  }

  function marcarBotoes() {
    if (typeof produtos === "undefined") return;
    const lista = ler();
    document.querySelectorAll(".qtd-card[data-orc-id]").forEach(function (c) {
      const id = c.dataset.orcId;
      const item = produtos[id];
      if (!item) return;
      const chave = pasta + ":" + id + ":" + tamanhoPadrao(item);
      const linha = lista.find(function (x) { return x.chave === chave; });
      const q = linha ? linha.qtd : 0;
      c.querySelector(".n").textContent = q;
      c.classList.toggle("ativo", q > 0);
    });
  }

  let tempoAviso;
  const aviso = document.createElement("div");
  aviso.className = "orc-aviso";
  aviso.setAttribute("role", "status");
  document.body.appendChild(aviso);
  function avisar(texto) {
    aviso.textContent = "✔ " + texto;
    aviso.classList.add("on");
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { aviso.classList.remove("on"); }, 1800);
  }

  // Seletor − n + dos cartões da grade
  document.addEventListener("click", function (e) {
    const b = e.target.closest(".qtd-card button");
    if (!b) return;
    e.preventDefault();
    const id = b.closest(".qtd-card").dataset.orcId;
    if (b.classList.contains("mais")) adicionar(id);
    else diminuir(id);
  });

  // ---------- Página do produto: escolher tamanho + adicionar ao orçamento ----------
  (function paginaProduto() {
    const caixa = document.getElementById("prod-size");
    const cotar = document.getElementById("prod-zap");
    if (!caixa || !cotar || typeof produtos === "undefined") return;
    const id = new URLSearchParams(location.search).get("id");
    const item = produtos[id];
    if (!item) return;

    let escolhido = tamanhoPadrao(item);
    const badge = document.querySelector(".product-info .badge-status");

    function atualizarCotar() {
      const texto = "Olá! Gostaria de cotar o " + item.titulo + (escolhido ? " — " + escolhido : "");
      cotar.href = "https://wa.me/" + WHATSAPP_LOJA + "?text=" + encodeURIComponent(texto);
    }

    function montar() {
    const tams = tamanhosDo(item);
    const atual = tams.find(function (t) { return t.nome === escolhido; });
    if (!atual || !atual.estoque) escolhido = tamanhoPadrao(item);
    if (badge) {
      const sem = item.status === "Sem estoque";
      badge.textContent = sem ? "✖ Fora de Estoque" : "✔ Em Estoque / Pronta Entrega";
      badge.classList.toggle("sem-estoque", sem);
    }
    if (tams.length > 1) {
      caixa.innerHTML = "";
      tams.forEach(function (t) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "size-badge tam-escolha" + (t.estoque ? "" : " sem-estoque");
        b.textContent = t.estoque ? t.nome : t.nome + " (Sem estoque)";
        b.disabled = !t.estoque;
        if (t.nome === escolhido) b.classList.add("escolhido");
        b.addEventListener("click", function () {
          escolhido = t.nome;
          caixa.querySelectorAll(".tam-escolha").forEach(function (x) { x.classList.toggle("escolhido", x === b); });
          atualizarCotar();
        });
        caixa.appendChild(b);
      });
      const dica = document.createElement("div");
      dica.className = "tam-dica";
      dica.textContent = "Toque no tamanho que você quer.";
      caixa.appendChild(dica);
    }
    atualizarCotar();
    }
    montar();
    aoMudarEstoque.push(montar);
    cotar.dataset.contar = "cotar/" + pasta + "/" + id;
    cotar.dataset.contarTitulo = "Cotar: " + (item.nomeCard || item.titulo);

    let quantos = 1;
    const linhaAdd = document.createElement("div");
    linhaAdd.className = "add-linha";
    linhaAdd.innerHTML =
      '<div class="qtd-prod" role="group" aria-label="Quantidade"><button type="button" class="menos" aria-label="Diminuir">−</button>' +
      '<span class="n">1</span><button type="button" class="mais" aria-label="Aumentar">+</button></div>' +
      '<button type="button" class="btn-add-orc">🛒 Adicionar ao carrinho</button>';
    const nEl = linhaAdd.querySelector(".n");
    linhaAdd.querySelector(".menos").addEventListener("click", function () { quantos = Math.max(1, quantos - 1); nEl.textContent = quantos; });
    linhaAdd.querySelector(".mais").addEventListener("click", function () { quantos += 1; nEl.textContent = quantos; });
    linhaAdd.querySelector(".btn-add-orc").addEventListener("click", function () {
      adicionar(id, escolhido, quantos);
      quantos = 1; nEl.textContent = 1;
    });
    cotar.insertAdjacentElement("afterend", linhaAdd);
  })();

  // ---------- Rodapé da loja ----------
  (function rodape() {
    const f = document.createElement("footer");
    f.className = "rodape-loja";
    f.innerHTML =
      "<strong></strong>" +
      '<div>📍 <a target="_blank" rel="noopener noreferrer"></a></div>' +
      "<div>🕗 <span class=\"h\"></span></div>" +
      "<div>📞 <span class=\"t\"></span> • 📷 <a class=\"ig\" target=\"_blank\" rel=\"noopener noreferrer\"></a></div>";
    f.querySelector("strong").textContent = LOJA.nome;
    const mapa = f.querySelector("div a");
    mapa.href = LOJA.mapa; mapa.textContent = LOJA.endereco;
    mapa.dataset.contar = "rodape/mapa"; mapa.dataset.contarTitulo = "Rodapé: mapa";
    f.querySelector(".h").textContent = LOJA.horario;
    f.querySelector(".t").textContent = LOJA.telefone;
    const ig = f.querySelector(".ig");
    ig.href = "https://www.instagram.com/" + LOJA.instagram + "/"; ig.textContent = "@" + LOJA.instagram;
    ig.dataset.contar = "rodape/instagram"; ig.dataset.contarTitulo = "Rodapé: Instagram";
    document.body.appendChild(f);
  })();

  // Botão de suporte (suporte.js) também conta clique
  document.querySelectorAll(".zap-suporte").forEach(function (b) {
    b.dataset.contar = "suporte"; b.dataset.contarTitulo = "Suporte / Dúvidas";
  });

  window.RonayLoja = { contar: contar, marcarBotoes: marcarBotoes, adicionar: adicionar };
  atualizarPilula();
  marcarBotoes();
  window.addEventListener("storage", function () { atualizarPilula(); marcarBotoes(); });
})();
