// Secretaria: CRUD de cursos (nome, número de créditos, disciplinas)
import { $, cabecalho, esc, vazio, carregando, avisar, abrirModal, fecharModal, aoEnviar, confirmar, recarregar, campo, plural } from "./ui.js";
import { Curso } from "../gestao/cursos.js";
import { Disciplina } from "../gestao/disciplinas.js";

export async function telaCursos(area) {
  area.innerHTML = cabecalho("Cursos") + carregando();
  const [cursos, disciplinas] = await Promise.all([Curso.listar(), Disciplina.listar()]);
  const doCurso = curso => disciplinas.filter(d => String(d.curso_id) === String(curso.id));

  area.innerHTML = cabecalho("Cursos", "Cada curso tem um nome, um número de créditos e é constituído por várias disciplinas.",
    `<button class="btn btn-primary" id="novo-curso"><i class="bi bi-plus-lg" aria-hidden="true"></i>Novo curso</button>`) +
    (cursos.length ? `<div class="grade-cartoes">${cursos.map(c => {
      const lista = doCurso(c);
      return `<article class="card painel cartao">
        <div class="painel-corpo">
          <div class="d-flex justify-content-between gap-3 mb-2">
            <h2 class="h5 mb-0">${esc(c.nome)}</h2>
            <span class="badge selo selo-neutro">${plural(c.creditos, "crédito", "créditos")}</span>
          </div>
          <p class="texto-3 small mb-2">${plural(lista.length, "disciplina", "disciplinas")} · ${lista.reduce((s, d) => s + d.creditos, 0)} créditos em disciplinas</p>
          <ul class="lista-curta mb-3">${lista.map(d => `<li><strong>${esc(d.codigo)}</strong> ${esc(d.nome)}</li>`).join("") || "<li>Nenhuma disciplina ainda.</li>"}</ul>
          <div class="acoes">
            <button class="btn btn-sm btn-outline-secondary" data-editar="${c.id}"><i class="bi bi-pencil" aria-hidden="true"></i>Editar</button>
            <button class="btn btn-sm btn-outline-danger" data-excluir="${c.id}"><i class="bi bi-trash" aria-hidden="true"></i>Excluir</button>
          </div>
        </div>
      </article>`;
    }).join("")}</div>` : `<div class="card painel">${vazio("Cadastre o primeiro curso.", "diagram-3", "Nenhum curso")}</div>`);

  const achar = id => cursos.find(c => String(c.id) === id);
  $("#novo-curso", area).onclick = () => formulario(new Curso());
  area.querySelectorAll("[data-editar]").forEach(b => b.onclick = () => formulario(achar(b.dataset.editar)));
  area.querySelectorAll("[data-excluir]").forEach(b => b.onclick = () => {
    const curso = achar(b.dataset.excluir);
    confirmar({ titulo: "Excluir curso", mensagem: `Excluir o curso <strong>${esc(curso.nome)}</strong>?`, botao: "Excluir" }, async () => {
      await curso.excluir();
      fecharModal();
      avisar("Curso excluído.");
      recarregar();
    });
  });
}

function formulario(curso) {
  const novo = curso.id === null;
  abrirModal(novo ? "Novo curso" : "Editar curso", `
    <form id="form-curso" class="row g-3" novalidate>
      ${campo({ id: "curso-nome", rotulo: "Nome", valor: curso.nome, attrs: 'required minlength="3" maxlength="120"', erro: "Informe o nome (mínimo de 3 letras)." })}
      ${campo({ id: "curso-creditos", rotulo: "Número de créditos", tipo: "number", valor: curso.creditos ?? "", attrs: 'required min="1" step="1"', erro: "Informe um inteiro maior que zero." })}
      <div class="col-12 d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>`);
  aoEnviar($("#form-curso"), async () => {
    curso.nome = $("#curso-nome").value;
    curso.creditos = $("#curso-creditos").value;
    await curso.salvar();
    fecharModal();
    avisar(novo ? "Curso cadastrado." : "Curso atualizado.");
    recarregar();
  });
}
