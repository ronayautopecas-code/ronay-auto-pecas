// Monta a grade de produtos do catálogo a partir do objeto "produtos" (produtos.js da pasta).
// Para adicionar um produto basta criar o bloco no produtos.js e colocar a foto em img/.
// Campo opcional "nomeCard": nome curto exibido no cartão e no WhatsApp (se faltar, usa "titulo").
// Campo opcional "categoria": lista de categorias, ex.: ["Lavagem", "Acessórios"].
//   Se algum produto da pasta tiver categoria, aparecem os botões de filtro acima da grade.
// O seletor − n + de cada cartão coloca o produto no carrinho (ver loja.js).
(function () {
  const WHATSAPP = "5511985823312";
  const grade = document.getElementById("grade");
  if (!grade || typeof produtos === "undefined") return;

  const buscaInput = document.getElementById("busca-produto");
  const vazioMsg = document.getElementById("busca-vazia");

  // Ordem em que as categorias aparecem nos botões (as que não estiverem aqui vão no fim)
  const ORDEM_CATEGORIAS = [
    "Lavagem", "Polimento", "Proteção", "Interior", "Plásticos",
    "Pneus e Rodas", "Vidros", "Motor e Chassi", "Acessórios"
  ];

  let categoriaAtiva = "";

  function normalizar(texto) {
    return (texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
  }

  function categoriasDo(item) {
    if (!item.categoria) return [];
    return Array.isArray(item.categoria) ? item.categoria : [item.categoria];
  }

  // ---------- Botões de categoria ----------
  const todasCategorias = [];
  Object.keys(produtos).forEach(function (id) {
    categoriasDo(produtos[id]).forEach(function (c) {
      if (todasCategorias.indexOf(c) === -1) todasCategorias.push(c);
    });
  });
  todasCategorias.sort(function (a, b) {
    const ia = ORDEM_CATEGORIAS.indexOf(a), ib = ORDEM_CATEGORIAS.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  let barraCategorias = null;
  if (todasCategorias.length) {
    const estilo = document.createElement("style");
    estilo.textContent =
      ".cat-bar{display:flex;gap:.5rem;overflow-x:auto;padding:0 0 .9rem;margin-bottom:.4rem;scrollbar-width:thin;-webkit-overflow-scrolling:touch}" +
      ".cat-chip{flex-shrink:0;border:1px solid rgba(255,255,255,.14);background:#0f172a;color:#cbd5e1;font-size:.82rem;font-weight:600;" +
      "padding:.45rem .9rem;border-radius:9999px;cursor:pointer;transition:all .2s ease;font-family:inherit}" +
      ".cat-chip:hover{border-color:var(--accent,#38bdf8);color:#fff}" +
      ".cat-chip.ativo{background:var(--accent,#38bdf8);border-color:var(--accent,#38bdf8);color:#04111f}";
    document.head.appendChild(estilo);

    barraCategorias = document.createElement("div");
    barraCategorias.className = "cat-bar";
    barraCategorias.setAttribute("role", "toolbar");
    barraCategorias.setAttribute("aria-label", "Filtrar por categoria");
    ["Todos"].concat(todasCategorias).forEach(function (nome) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cat-chip" + (nome === "Todos" ? " ativo" : "");
      chip.textContent = nome;
      chip.dataset.cat = nome === "Todos" ? "" : nome;
      barraCategorias.appendChild(chip);
    });
    grade.parentNode.insertBefore(barraCategorias, grade);

    barraCategorias.addEventListener("click", function (e) {
      const chip = e.target.closest(".cat-chip");
      if (!chip) return;
      categoriaAtiva = chip.dataset.cat;
      barraCategorias.querySelectorAll(".cat-chip").forEach(function (c) {
        c.classList.toggle("ativo", c === chip);
      });
      renderizar(buscaInput ? buscaInput.value : "");
      if (window.RonayLoja) window.RonayLoja.contar("categoria/" + (categoriaAtiva || "todos"), "Categoria: " + (categoriaAtiva || "Todos"));
    });
  }

  // ---------- Grade ----------
  const estiloCard = document.createElement("style");
  estiloCard.textContent =
    ".card-acoes{display:flex;gap:.45rem;padding:0 .85rem .85rem;align-items:stretch}" +
    ".card-acoes .btn-zap{flex:1;display:flex;align-items:center;justify-content:center}" +
    ".qtd-card{flex-shrink:0;display:inline-flex;align-items:center;border:1.5px solid rgba(255,255,255,.18);border-radius:6px;overflow:hidden}" +
    ".qtd-card button{width:30px;height:100%;min-height:34px;background:transparent;border:none;color:#e2e8f0;font-size:1.1rem;font-weight:700;cursor:pointer;font-family:inherit;transition:background-color .2s ease}" +
    ".qtd-card button:hover{background:rgba(255,255,255,.08)}" +
    ".qtd-card .n{min-width:24px;text-align:center;font-size:.9rem;font-weight:700;color:#f8fafc}" +
    ".qtd-card.ativo{border-color:var(--accent,#38bdf8)}" +
    ".qtd-card.ativo .n{color:var(--accent,#38bdf8)}" +
    "@media (max-width:640px){.card-acoes{padding:0 .65rem .65rem;gap:.35rem}.card-acoes .btn-zap{font-size:.8rem;padding:.55rem .3rem}" +
    ".qtd-card button{width:26px}.qtd-card .n{min-width:18px;font-size:.82rem}}";
  document.head.appendChild(estiloCard);

  function renderizar(filtro) {
    const termo = normalizar(filtro).trim();
    grade.innerHTML = "";
    let visiveis = 0;

    Object.keys(produtos).forEach(function (id) {
      const item = produtos[id];
      const nome = item.nomeCard || item.titulo;
      if (categoriaAtiva && categoriasDo(item).indexOf(categoriaAtiva) === -1) return;
      const textoBusca = normalizar(nome + " " + (item.titulo || "") + " " + (item.subtitulo || "") + " " + categoriasDo(item).join(" "));
      if (termo && !textoBusca.includes(termo)) return;

      visiveis++;
      const semEstoque = item.status === "Sem estoque";

      const card = document.createElement("div");
      card.className = "product-card";

      const link = document.createElement("a");
      link.href = "produto.html?id=" + encodeURIComponent(id);
      link.className = "product-link";

      const imageBox = document.createElement("div");
      imageBox.className = "image-box";
      const img = document.createElement("img");
      img.src = item.imagem;
      img.alt = nome;
      img.loading = "lazy";
      imageBox.appendChild(img);

      const body = document.createElement("div");
      body.className = "card-body";
      const titulo = document.createElement("div");
      titulo.className = "product-title";
      titulo.textContent = nome;
      const badge = document.createElement("span");
      badge.className = "badge-status";
      if (semEstoque) {
        badge.textContent = "✖ Fora de Estoque";
        badge.classList.add("sem-estoque");
      } else {
        badge.textContent = "✔ Pronta Entrega";
      }
      body.appendChild(titulo);
      body.appendChild(badge);

      link.appendChild(imageBox);
      link.appendChild(body);

      const acoes = document.createElement("div");
      acoes.className = "card-acoes";
      const zap = document.createElement("a");
      zap.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Olá! Gostaria de cotar o " + nome);
      zap.target = "_blank";
      zap.rel = "noopener noreferrer";
      zap.className = "btn-zap";
      zap.textContent = "Cotar";
      zap.title = "Cotar no WhatsApp";
      zap.dataset.contar = "cotar/" + id;
      zap.dataset.contarTitulo = "Cotar: " + nome;
      acoes.appendChild(zap);

      const qtd = document.createElement("div");
      qtd.className = "qtd-card";
      qtd.dataset.orcId = id;
      qtd.setAttribute("role", "group");
      qtd.setAttribute("aria-label", "Quantidade de " + nome + " no carrinho");
      qtd.innerHTML = '<button type="button" class="menos" aria-label="Diminuir">−</button><span class="n">0</span><button type="button" class="mais" aria-label="Aumentar">+</button>';
      acoes.appendChild(qtd);

      card.appendChild(link);
      card.appendChild(acoes);
      grade.appendChild(card);
    });

    if (vazioMsg) {
      vazioMsg.style.display = visiveis === 0 ? "block" : "none";
    }
    if (window.RonayLoja) window.RonayLoja.marcarBotoes();
  }

  if (buscaInput) {
    let esperaBusca;
    buscaInput.addEventListener("input", function () {
      renderizar(buscaInput.value);
      clearTimeout(esperaBusca);
      esperaBusca = setTimeout(function () {
        const termo = buscaInput.value.trim();
        if (termo.length >= 3 && window.RonayLoja) window.RonayLoja.contar("busca/" + normalizar(termo), "Busca: " + termo);
      }, 1500);
    });
  }

  renderizar("");
  // loja.js chama isto quando o estoque da planilha chega
  window.RonayGrade = { atualizar: function () { renderizar(buscaInput ? buscaInput.value : ""); } };
})();
