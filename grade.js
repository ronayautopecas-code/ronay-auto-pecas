// Monta a grade de produtos do catálogo a partir do objeto "produtos" (produtos.js da pasta).
// Para adicionar um produto basta criar o bloco no produtos.js e colocar a foto em img/.
// Campo opcional "nomeCard": nome curto exibido no cartão e no WhatsApp (se faltar, usa "titulo").
(function () {
  const WHATSAPP = "5511985823312";
  const grade = document.getElementById("grade");
  if (!grade || typeof produtos === "undefined") return;

  const buscaInput = document.getElementById("busca-produto");
  const vazioMsg = document.getElementById("busca-vazia");

  function normalizar(texto) {
    return (texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function renderizar(filtro) {
    const termo = normalizar(filtro).trim();
    grade.innerHTML = "";
    let visiveis = 0;

    Object.keys(produtos).forEach(function (id) {
      const item = produtos[id];
      const nome = item.nomeCard || item.titulo;
      const textoBusca = normalizar(nome + " " + (item.titulo || "") + " " + (item.subtitulo || ""));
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

      const rodape = document.createElement("div");
      rodape.style.padding = "0 0.85rem 0.85rem";
      const zap = document.createElement("a");
      zap.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Olá! Gostaria de cotar o " + nome);
      zap.target = "_blank";
      zap.rel = "noopener noreferrer";
      zap.className = "btn-zap";
      zap.textContent = "Cotar no WhatsApp";
      rodape.appendChild(zap);

      card.appendChild(link);
      card.appendChild(rodape);
      grade.appendChild(card);
    });

    if (vazioMsg) {
      vazioMsg.style.display = visiveis === 0 ? "block" : "none";
    }
  }

  if (buscaInput) {
    buscaInput.addEventListener("input", function () {
      renderizar(buscaInput.value);
    });
  }

  renderizar("");
})();
