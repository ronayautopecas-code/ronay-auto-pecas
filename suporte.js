// Botão flutuante "Suporte / Dúvidas" que abre o WhatsApp da loja.
// Para usar: <script src="suporte.js"></script> antes do </body> (nas pastas: "../suporte.js").
// Na página de um produto (produto.html) também coloca, abaixo do "Cotar no WhatsApp",
// o botão "Tirar dúvida sobre este produto", já com o nome do produto na mensagem.
(function () {
  const WHATSAPP = "5511947877735";

  function linkZap(texto) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texto);
  }

  const tituloProduto = document.getElementById("prod-title");
  const nomeProduto = tituloProduto ? tituloProduto.textContent.trim() : "";

  const mensagem = nomeProduto
    ? "Olá! Estou no catálogo online da Ronay e tenho uma dúvida sobre o produto: " + nomeProduto
    : "Olá! Estou no catálogo online da Ronay e tenho uma dúvida sobre um produto.";

  const estilo = document.createElement("style");
  estilo.textContent =
    ".zap-suporte{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:1000;" +
    "display:inline-flex;align-items:center;gap:8px;background:#25d366;color:#fff;text-decoration:none;" +
    "font:700 14px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:12px 18px;border-radius:9999px;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.35);transition:transform .2s ease,background-color .2s ease}" +
    ".zap-suporte:hover{background:#1eb954;transform:translateY(-2px)}" +
    ".zap-suporte svg{width:20px;height:20px;flex-shrink:0}" +
    ".zap-duvida-produto{display:block;text-align:center;margin-top:.75rem;padding:.8rem 1.25rem;border-radius:8px;" +
    "border:1.5px solid #25d366;color:#4ade80;text-decoration:none;font-weight:700;font-size:.95rem;" +
    "transition:background-color .2s ease}" +
    ".zap-duvida-produto:hover{background:rgba(37,211,102,.12)}" +
    "@media (max-width:640px){.zap-suporte{padding:12px 14px;font-size:13px}}";
  document.head.appendChild(estilo);

  const icone =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';

  const botao = document.createElement("a");
  botao.className = "zap-suporte";
  botao.href = linkZap(mensagem);
  botao.target = "_blank";
  botao.rel = "noopener noreferrer";
  botao.setAttribute("aria-label", "Suporte e dúvidas pelo WhatsApp");
  botao.innerHTML = icone + "<span>Suporte / Dúvidas</span>";
  document.body.appendChild(botao);

  const cotar = document.getElementById("prod-zap");
  if (cotar && nomeProduto) {
    const duvida = document.createElement("a");
    duvida.className = "zap-duvida-produto";
    duvida.href = linkZap(mensagem);
    duvida.target = "_blank";
    duvida.rel = "noopener noreferrer";
    duvida.textContent = "Tirar dúvida sobre este produto";
    cotar.insertAdjacentElement("afterend", duvida);
  }
})();
