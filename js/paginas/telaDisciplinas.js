// Secretaria: CRUD de disciplinas
import { $, cabecalho, esc, vazio, carregando, avisar, abrirModal, fecharModal, aoEnviar, confirmar, recarregar, campo, opcoes, porId } from "./ui.js";
import { Disciplina } from "../gestao/disciplinas.js";
import { Curso } from "../gestao/cursos.js";

let filtroCurso = "";
let busca = "";

export async function telaDisciplinas(area) {
  area.innerHTML = cabecalho("Disciplinas") + carregando();
  const [disciplinas, cursos] = await Promise.all([Disciplina.listar(), Curso.listar()]);
  const nomesCurso = porId(cursos);

  area.innerHTML = cabecalho("Disciplinas", "Disciplinas que podem ser ofertadas nos currículos.",
    `<button class="btn btn-primary" id="nova-disciplina"><i class="bi bi-plus-lg" aria-hidden="true"></i>Nova disciplina</button>`) + `
    <div class="filtros-linha mb-3">
      <div class="input-group filtros-busca">
        <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
        <input type="search" class="form-control" id="busca-disciplina" placeholder="Buscar por código ou nome" aria-label="Buscar disciplina" value="${esc(busca)}">
      </div>
      <select class="form-select filtros-select" id="filtro-curso" aria-label="Filtrar por curso">${opcoes(cursos, filtroCurso, c => c.nome, "Todos os cursos")}</select>
    </div>
    <div class="card painel"><div class="table-responsive">
      <table class="table align-middle mb-0">
        <thead><tr><th scope="col">Código</th><th scope="col">Nome</th><th scope="col">Créditos</th><th scope="col">Curso</th><th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead>
        <tbody id="linhas-disciplinas"></tbody>
      </table>
    </div><div id="sem-disciplinas"></div></div>`;

  const desenhar = () => {
    const termo = busca.trim().toLowerCase();
    const visiveis = disciplinas.filter(d =>
      (!filtroCurso || String(d.curso_id) === filtroCurso) &&
      (!termo || `${d.codigo} ${d.nome}`.toLowerCase().includes(termo)));
    $("#linhas-disciplinas", area).innerHTML = visiveis.map(d => `<tr>
      <td><strong>${esc(d.codigo)}</strong></td><td>${esc(d.nome)}</td><td>${d.creditos}</td>
      <td>${esc(nomesCurso.get(String(d.curso_id))?.nome || "—")}</td>
      <td><div class="acoes justify-content-end">
        <button class="btn btn-sm btn-outline-secondary" data-editar="${d.id}" aria-label="Editar ${esc(d.nome)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-excluir="${d.id}" aria-label="Excluir ${esc(d.nome)}"><i class="bi bi-trash" aria-hidden="true"></i></button>
      </div></td></tr>`).join("");
    $("#sem-disciplinas", area).innerHTML = visiveis.length ? "" : vazio(disciplinas.length ? "Nenhuma disciplina com esse filtro." : "Cadastre a primeira disciplina.", "journal-x");
  };
  desenhar();

  $("#busca-disciplina", area).oninput = e => { busca = e.target.value; desenhar(); };
  $("#filtro-curso", area).onchange = e => { filtroCurso = e.target.value; desenhar(); };
  $("#nova-disciplina", area).onclick = () => cursos.length
    ? formulario(new Disciplina({ curso_id: filtroCurso || null }), cursos)
    : avisar("Cadastre um curso antes das disciplinas.", "info");

  area.addEventListener("click", e => {
    const editar = e.target.closest("[data-editar]");
    const excluir = e.target.closest("[data-excluir]");
    const achar = id => disciplinas.find(d => String(d.id) === id);
    if (editar) formulario(achar(editar.dataset.editar), cursos);
    if (excluir) {
      const d = achar(excluir.dataset.excluir);
      confirmar({ titulo: "Excluir disciplina", mensagem: `Excluir <strong>${esc(d.codigo)} · ${esc(d.nome)}</strong>?`, botao: "Excluir" }, async () => {
        await d.excluir();
        fecharModal();
        avisar("Disciplina excluída.");
        recarregar();
      });
    }
  });
}

function formulario(disciplina, cursos) {
  const nova = disciplina.id === null;
  abrirModal(nova ? "Nova disciplina" : "Editar disciplina", `
    <form id="form-disciplina" class="row g-3" novalidate>
      ${campo({ id: "disc-codigo", rotulo: "Código", valor: disciplina.codigo, attrs: 'required pattern="[A-Za-z0-9]{2,12}" maxlength="12"', col: "col-sm-4", erro: "2 a 12 letras ou números." })}
      ${campo({ id: "disc-nome", rotulo: "Nome", valor: disciplina.nome, attrs: 'required minlength="3" maxlength="120"', col: "col-sm-8", erro: "Informe o nome." })}
      ${campo({ id: "disc-creditos", rotulo: "Créditos", tipo: "number", valor: disciplina.creditos ?? "", attrs: 'required min="1" max="12" step="1"', col: "col-sm-4", erro: "De 1 a 12." })}
      <div class="col-sm-8">
        <label class="form-label" for="disc-curso">Curso</label>
        <select class="form-select" id="disc-curso" required>${opcoes(cursos, disciplina.curso_id)}</select>
        <div class="invalid-feedback">Escolha o curso.</div>
      </div>
      <div class="col-12 d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>`);
  aoEnviar($("#form-disciplina"), async () => {
    Object.assign(disciplina, {
      codigo: $("#disc-codigo").value, nome: $("#disc-nome").value,
      creditos: $("#disc-creditos").value, curso_id: $("#disc-curso").value
    });
    await disciplina.salvar();
    fecharModal();
    avisar(nova ? "Disciplina cadastrada." : "Disciplina atualizada.");
    recarregar();
  });
}
