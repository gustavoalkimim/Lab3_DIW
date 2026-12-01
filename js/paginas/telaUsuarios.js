// Secretaria: mantém alunos, professores e outras contas da secretaria
import { $, cabecalho, esc, vazio, carregando, avisar, abrirModal, fecharModal, aoEnviar, confirmar, recarregar, campo, opcoes, porId } from "./ui.js";
import { Usuario, Aluno, Professor, Secretaria } from "../gestao/usuarios.js";
import { Curso } from "../gestao/cursos.js";

const ABAS = [
  ["aluno", "Alunos", "mortarboard", Aluno],
  ["professor", "Professores", "person-video3", Professor],
  ["secretaria", "Secretaria", "building", Secretaria]
];
const NOVO = { aluno: "Novo aluno", professor: "Novo professor", secretaria: "Nova conta da secretaria" };
let abaAtual = "aluno";
let busca = "";

export async function telaUsuarios(area, eu) {
  const abaPedida = location.hash.split("/")[1];
  if (ABAS.some(a => a[0] === abaPedida)) { abaAtual = abaPedida; history.replaceState(null, "", "#usuarios"); }
  area.innerHTML = cabecalho("Usuários") + carregando();
  const Classe = ABAS.find(a => a[0] === abaAtual)[3];
  const [usuarios, cursos] = await Promise.all([Classe.listar(), Curso.listar()]);
  const nomesCurso = porId(cursos);
  const ehAluno = abaAtual === "aluno";

  area.innerHTML = cabecalho("Usuários", "Todos os usuários entram com e-mail e senha (Supabase Auth). A secretaria define a senha inicial.",
    `<button class="btn btn-primary" id="novo-usuario"><i class="bi bi-person-plus" aria-hidden="true"></i>${NOVO[abaAtual]}</button>`) + `
    <ul class="nav nav-tabs mb-3" role="tablist">
      ${ABAS.map(([chave, rotulo, icone]) => `<li class="nav-item" role="presentation">
        <button class="nav-link ${chave === abaAtual ? "active" : ""}" type="button" role="tab" aria-selected="${chave === abaAtual}" data-aba="${chave}">
          <i class="bi bi-${icone} me-1" aria-hidden="true"></i>${rotulo}</button></li>`).join("")}
    </ul>
    <div class="input-group filtros-busca mb-3">
      <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
      <input type="search" class="form-control" id="busca-usuario" placeholder="Buscar por nome, e-mail${ehAluno ? " ou matrícula" : ""}" aria-label="Buscar usuário" value="${esc(busca)}">
    </div>
    <div class="card painel"><div class="table-responsive">
      <table class="table align-middle mb-0">
        <thead><tr><th scope="col">Nome</th><th scope="col">E-mail</th>${ehAluno ? `<th scope="col">Matrícula</th><th scope="col">Curso</th>` : ""}<th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead>
        <tbody id="linhas-usuarios"></tbody>
      </table>
    </div><div id="sem-usuarios"></div></div>
    <p class="form-text mt-2" id="contagem-usuarios"></p>`;

  const desenhar = () => {
    const termo = busca.trim().toLowerCase();
    const visiveis = usuarios.filter(u => !termo || `${u.nome} ${u.email} ${u.matricula || ""}`.toLowerCase().includes(termo));
    $("#linhas-usuarios", area).innerHTML = visiveis.map(u => `<tr>
      <td>${esc(u.nome)}${String(u.id) === String(eu.id) ? ` <span class="badge selo selo-neutro">você</span>` : ""}</td>
      <td>${esc(u.email)}</td>
      ${ehAluno ? `<td>${esc(u.matricula)}</td><td>${esc(nomesCurso.get(String(u.curso_id))?.nome || "—")}</td>` : ""}
      <td><div class="acoes justify-content-end">
        <button class="btn btn-sm btn-outline-secondary" data-editar="${esc(u.id)}" aria-label="Editar ${esc(u.nome)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>
        ${String(u.id) === String(eu.id) ? "" : `<button class="btn btn-sm btn-outline-danger" data-excluir="${esc(u.id)}" aria-label="Excluir ${esc(u.nome)}"><i class="bi bi-trash" aria-hidden="true"></i></button>`}
      </div></td></tr>`).join("");
    $("#sem-usuarios", area).innerHTML = visiveis.length ? "" : vazio(usuarios.length ? "Ninguém encontrado com essa busca." : "Nenhum cadastro nesta categoria.", "person-x");
    $("#contagem-usuarios", area).textContent = `${visiveis.length} de ${usuarios.length}`;
  };
  desenhar();

  $("#busca-usuario", area).oninput = e => { busca = e.target.value; desenhar(); };
  area.querySelectorAll("[data-aba]").forEach(b => b.onclick = () => { abaAtual = b.dataset.aba; busca = ""; recarregar(); });
  $("#novo-usuario", area).onclick = () => {
    if (ehAluno && !cursos.length) return avisar("Cadastre um curso antes de cadastrar alunos.", "info");
    formulario(Usuario.criar({ papel: abaAtual }), cursos);
  };
  area.addEventListener("click", e => {
    const editar = e.target.closest("[data-editar]");
    const excluir = e.target.closest("[data-excluir]");
    const achar = id => usuarios.find(u => String(u.id) === id);
    if (editar) formulario(achar(editar.dataset.editar), cursos);
    if (excluir) {
      const u = achar(excluir.dataset.excluir);
      confirmar({
        titulo: `Excluir ${u.descricaoPapel.toLowerCase()}`,
        mensagem: `Excluir <strong>${esc(u.nome)}</strong>? A pessoa perde o acesso ao sistema.`,
        botao: "Excluir"
      }, async () => {
        await u.excluir();
        fecharModal();
        avisar("Cadastro excluído.");
        recarregar();
      });
    }
  });
}

function formulario(usuario, cursos) {
  const novo = usuario.id === null;
  const ehAluno = usuario.papel === "aluno";
  abrirModal(novo ? NOVO[usuario.papel] : `Editar ${usuario.descricaoPapel.toLowerCase()}`, `
    <form id="form-usuario" class="row g-3" novalidate autocomplete="off">
      ${campo({ id: "us-nome", rotulo: "Nome completo", valor: usuario.nome, attrs: 'required minlength="3" maxlength="120"', erro: "Informe o nome." })}
      ${campo({ id: "us-email", rotulo: "E-mail (login)", tipo: "email", valor: usuario.email, attrs: `required ${novo ? "" : "readonly"}`, erro: "Informe um e-mail válido.", ajuda: novo ? "" : "O e-mail de login não pode ser trocado por aqui." })}
      ${novo ? campo({ id: "us-senha", rotulo: "Senha inicial", tipo: "password", attrs: 'required minlength="6" autocomplete="new-password"', erro: "Mínimo de 6 caracteres.", ajuda: "Entregue a senha ao usuário. Mínimo de 6 caracteres." }) : ""}
      ${ehAluno ? `
        ${campo({ id: "us-matricula", rotulo: "Matrícula", valor: usuario.matricula || "", attrs: 'required pattern="\\d{4,12}" inputmode="numeric"', col: "col-sm-5", erro: "De 4 a 12 dígitos." })}
        <div class="col-sm-7">
          <label class="form-label" for="us-curso">Curso</label>
          <select class="form-select" id="us-curso" required>${opcoes(cursos, usuario.curso_id)}</select>
          <div class="invalid-feedback">Escolha o curso.</div>
        </div>` : ""}
      <div class="col-12 d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button type="submit" class="btn btn-primary">${novo ? "Cadastrar" : "Salvar"}</button>
      </div>
    </form>`);
  aoEnviar($("#form-usuario"), async () => {
    const dados = {
      papel: usuario.papel,
      nome: $("#us-nome").value,
      email: $("#us-email").value,
      matricula: ehAluno ? $("#us-matricula").value : null,
      curso_id: ehAluno ? $("#us-curso").value : null
    };
    if (novo) {
      await Usuario.cadastrar(dados, $("#us-senha").value);
    } else {
      Object.assign(usuario, dados);
      await usuario.salvar();
    }
    fecharModal();
    avisar(novo ? "Cadastro criado. A pessoa já pode entrar com o e-mail e a senha inicial." : "Cadastro atualizado.");
    recarregar();
  });
}
