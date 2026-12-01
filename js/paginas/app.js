// Construção dinâmica das páginas: escolhe a tela pelo hash da URL e pelo papel do usuário logado
import { $, esc, falha } from "./ui.js";
import { restaurar, usuarioAtual, papel, sair, modoDemonstracao, restaurarDadosDemo } from "../gestao/sessao.js";
import { seletorTema, ligarSeletor } from "./tema.js";
import { telaLogin } from "./telaLogin.js";
import { telaInicio } from "./telaInicio.js";
import { telaCurriculos } from "./telaCurriculos.js";
import { telaDisciplinas } from "./telaDisciplinas.js";
import { telaCursos } from "./telaCursos.js";
import { telaUsuarios } from "./telaUsuarios.js";
import { telaCobrancas } from "./telaCobrancas.js";
import { telaMatricula } from "./telaMatricula.js";
import { telaHistorico } from "./telaHistorico.js";
import { telaTurmas } from "./telaTurmas.js";

const ROTAS = {
  secretaria: [
    ["inicio", "Início", "house", telaInicio],
    ["curriculos", "Currículos", "calendar3", telaCurriculos],
    ["disciplinas", "Disciplinas", "journal-bookmark", telaDisciplinas],
    ["cursos", "Cursos", "diagram-3", telaCursos],
    ["usuarios", "Usuários", "people", telaUsuarios],
    ["cobrancas", "Cobranças", "receipt", telaCobrancas]
  ],
  aluno: [
    ["matricula", "Matrícula", "pencil-square", telaMatricula],
    ["historico", "Histórico", "clock-history", telaHistorico]
  ],
  professor: [
    ["turmas", "Minhas turmas", "person-video3", telaTurmas]
  ]
};

function desenharMenu(rotaAtual) {
  const usuario = usuarioAtual();
  $("#botao-menu").classList.toggle("d-none", !usuario);
  $("#menu").innerHTML = usuario ? ROTAS[papel()].map(([hash, titulo, icone]) => `
    <li class="nav-item"><a class="nav-link ${hash === rotaAtual ? "active" : ""}" ${hash === rotaAtual ? 'aria-current="page"' : ""} href="#${hash}">
      <i class="bi bi-${icone} me-1" aria-hidden="true"></i>${titulo}</a></li>`).join("") : "";
  $("#usuario-barra").innerHTML = usuario ? `
    <div class="barra-usuario text-xl-end"><strong>${esc(usuario.nome)}</strong><br><small>${esc(usuario.descricaoPapel)}${usuario.matricula ? " · " + esc(usuario.matricula) : ""}</small></div>
    <button class="btn btn-sm btn-barra" id="sair"><i class="bi bi-box-arrow-right" aria-hidden="true"></i>Sair</button>` : "";
  if (usuario) $("#sair").onclick = async () => { await sair(); location.hash = ""; renderizar(); };
}

let versao = 0;
async function renderizar() {
  const minhaVersao = ++versao;
  const area = document.createElement("div");
  area.className = "tela";
  $("#app").replaceChildren(area);
  bootstrap.Collapse.getInstance($("#menu-principal"))?.hide();

  if (!usuarioAtual()) {
    desenharMenu(null);
    document.title = "SIGMA · Sistema de Matrículas";
    return telaLogin(area);
  }
  const rotas = ROTAS[papel()];
  const pedida = location.hash.slice(1).split("/")[0];
  const rota = rotas.find(([hash]) => hash === pedida) || rotas[0];
  if (pedida !== rota[0]) history.replaceState(null, "", "#" + rota[0]);
  desenharMenu(rota[0]);
  document.title = `${rota[1]} · SIGMA`;
  try {
    await rota[3](area, usuarioAtual());
  } catch (erro) {
    if (minhaVersao === versao) area.innerHTML = falha(erro);
  }
  if (minhaVersao === versao) $("#conteudo").focus({ preventScroll: true });
}

window.addEventListener("hashchange", renderizar);
window.addEventListener("unimatricula:recarregar", renderizar);

const AVISO_FECHADO = "unimatricula-aviso-demo-fechado";
function avisoDemo() {
  try { if (sessionStorage.getItem(AVISO_FECHADO)) return; } catch { }
  const aviso = document.createElement("div");
  aviso.className = "aviso-demo";
  aviso.setAttribute("role", "note");
  aviso.innerHTML = `<div class="container d-flex align-items-center gap-3">
    <i class="bi bi-info-circle" aria-hidden="true"></i>
    <span class="flex-grow-1"><strong>Modo demonstração:</strong> sem as chaves do Supabase em <code>js/dados/config.js</code>,
    o banco e o login são simulados e os dados ficam salvos neste navegador.</span>
    <button class="btn btn-sm text-nowrap" id="restaurar-demo"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>Restaurar dados</button>
    <button type="button" class="btn-close" id="fechar-aviso" aria-label="Fechar aviso"></button></div>`;
  $("#conteudo").before(aviso);
  $("#restaurar-demo").onclick = () => { restaurarDadosDemo(); location.hash = ""; location.reload(); };
  $("#fechar-aviso").onclick = () => {
    aviso.remove();
    try { sessionStorage.setItem(AVISO_FECHADO, "1"); } catch { }
  };
}

(async () => {
  $("#tema-barra").innerHTML = seletorTema();
  ligarSeletor($("#tema-barra"));
  if (modoDemonstracao()) avisoDemo();
  try {
    await restaurar();
  } catch (erro) {
    $("#app").innerHTML = falha(erro);
    return;
  }
  renderizar();
})();

document.addEventListener("click", e => {
  if (!e.target.closest("#app [data-acao=recarregar]")) return;
  if (usuarioAtual()) renderizar();
  else location.reload();
});

