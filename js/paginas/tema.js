// Tema claro (padrão) ou escuro, guardado no navegador
const CHAVE = "sigma-tema";
const consulta = matchMedia("(prefers-color-scheme: dark)");

export const OPCOES = [
  ["claro", "Claro", "sun"],
  ["escuro", "Escuro", "moon-stars"],
  ["sistema", "Igual ao sistema", "circle-half"]
];

export function preferencia() {
  try { return localStorage.getItem(CHAVE) || "claro"; } catch { return "claro"; }
}

export function aplicar(pref = preferencia()) {
  const escuro = pref === "escuro" || (pref === "sistema" && consulta.matches);
  document.documentElement.setAttribute("data-bs-theme", escuro ? "dark" : "light");
  document.querySelectorAll("[data-tema-opcao]").forEach(item => {
    const ativo = item.dataset.temaOpcao === pref;
    item.classList.toggle("active", ativo);
    item.setAttribute("aria-checked", ativo);
  });
  const icone = document.querySelector("#icone-tema");
  if (icone) icone.className = `bi bi-${escuro ? "moon-stars" : "sun"}`;
}

export function escolher(pref) {
  try { localStorage.setItem(CHAVE, pref); } catch { }
  aplicar(pref);
}

export const seletorTema = () => `
  <div class="dropdown">
    <button class="btn btn-sm btn-barra" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Tema da interface">
      <i id="icone-tema" class="bi bi-sun" aria-hidden="true"></i>
    </button>
    <ul class="dropdown-menu dropdown-menu-end menu-tema" role="menu">
      ${OPCOES.map(([valor, rotulo, icone]) => `<li><button class="dropdown-item d-flex align-items-center gap-2" type="button" role="menuitemradio" data-tema-opcao="${valor}">
        <i class="bi bi-${icone}" aria-hidden="true"></i>${rotulo}</button></li>`).join("")}
    </ul>
  </div>`;

export function ligarSeletor(raiz = document) {
  raiz.querySelectorAll("[data-tema-opcao]").forEach(item => item.onclick = () => escolher(item.dataset.temaOpcao));
  aplicar();
}

consulta.addEventListener("change", () => { if (preferencia() === "sistema") aplicar(); });
