// Painel da secretaria: situação do semestre atual e o que precisa de atenção
import { cabecalho, selo, data, esc, vazio, plural, carregando, porId } from "./ui.js";
import { Curriculo } from "../gestao/curriculos.js";
import { Aluno, Professor } from "../gestao/usuarios.js";
import { Disciplina } from "../gestao/disciplinas.js";

export async function telaInicio(area, usuario) {
  area.innerHTML = cabecalho(`Olá, ${usuario.nome.split(" ")[0]}`, "Visão geral do sistema de matrículas.") + carregando();

  const [curriculo, alunos, professores, disciplinas] = await Promise.all([
    Curriculo.atual(), Aluno.listar(), Professor.listar(), Disciplina.listar()
  ]);
  const ofertas = curriculo ? await curriculo.ofertas() : [];
  const nomes = porId(disciplinas);
  const situacao = curriculo?.situacao();
  const abaixo = ofertas.filter(o => o.status === "aberta" && !o.atingiuMinimo());
  const lotadas = ofertas.filter(o => o.status === "aberta" && o.estaLotada());
  const matriculas = ofertas.reduce((soma, o) => soma + o.ocupadas, 0);

  const alerta = {
    prazo_esgotado: `<div class="alert aviso-bloco aviso"><i class="bi bi-hourglass-bottom" aria-hidden="true"></i><span>O prazo de matrículas terminou em ${data(curriculo?.fim_matricula)}. Encerre o período para definir quais disciplinas vão ocorrer.</span><a class="btn btn-sm btn-outline-secondary" href="#curriculos">Ir para o currículo</a></div>`,
    planejado: `<div class="alert aviso-bloco"><i class="bi bi-info-circle" aria-hidden="true"></i><span>O currículo ${esc(curriculo?.semestre)} ainda está planejado. Abra o período quando as disciplinas estiverem prontas.</span><a class="btn btn-sm btn-outline-secondary" href="#curriculos">Ir para o currículo</a></div>`
  }[situacao] || "";

  area.innerHTML = cabecalho(`Olá, ${usuario.nome.split(" ")[0]}`, "Visão geral do sistema de matrículas.",
    `<a class="btn btn-primary" href="#curriculos"><i class="bi bi-calendar3" aria-hidden="true"></i>Currículos</a>`) + `
    ${curriculo ? `
      <section class="card painel painel-destaque mb-4" aria-labelledby="semestre-titulo">
        <div class="painel-corpo">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
            <div>
              <h2 id="semestre-titulo" class="mb-1">Semestre ${esc(curriculo.semestre)}</h2>
              <p class="texto-2 mb-0">Período de matrículas: ${data(curriculo.inicio_matricula)} a ${data(curriculo.fim_matricula)}</p>
            </div>
            ${selo(situacao)}
          </div>
          ${alerta}
          <dl class="numeros mt-3">
            <div><dt>Disciplinas ofertadas</dt><dd>${ofertas.length}</dd></div>
            <div><dt>Matrículas ativas</dt><dd>${matriculas}</dd></div>
            <div><dt>Abaixo do mínimo (3)</dt><dd>${abaixo.length}</dd></div>
            <div><dt>Turmas lotadas</dt><dd>${lotadas.length}</dd></div>
          </dl>
        </div>
      </section>` : `<section class="card painel mb-4">${vazio("Crie o primeiro currículo para abrir as matrículas.", "calendar-plus", "Nenhum currículo cadastrado")}</section>`}

    <div class="row g-4">
      <section class="col-lg-6" aria-labelledby="atencao-titulo">
        <div class="card painel h-100">
          <div class="painel-cabecalho"><h2 id="atencao-titulo" class="h5 mb-0">Precisa de atenção</h2></div>
          <div class="painel-corpo">
            ${abaixo.length || lotadas.length ? `<ul class="lista-simples">
              ${lotadas.map(o => `<li><span>${esc(nomes.get(String(o.disciplina_id))?.nome)}</span>${selo("lotada")}</li>`).join("")}
              ${abaixo.map(o => `<li><span>${esc(nomes.get(String(o.disciplina_id))?.nome)} <small class="texto-3">· ${plural(o.ocupadas, "aluno", "alunos")}</small></span>${selo("abaixo")}</li>`).join("")}
            </ul>` : vazio("Nenhuma turma lotada ou abaixo do mínimo.", "check2-circle")}
          </div>
        </div>
      </section>
      <section class="col-lg-6" aria-labelledby="cadastros-titulo">
        <div class="card painel h-100">
          <div class="painel-cabecalho"><h2 id="cadastros-titulo" class="h5 mb-0">Cadastros</h2></div>
          <div class="painel-corpo">
            <ul class="lista-simples">
              <li><a href="#usuarios/aluno"><i class="bi bi-mortarboard" aria-hidden="true"></i>Alunos</a><strong>${alunos.length}</strong></li>
              <li><a href="#usuarios/professor"><i class="bi bi-person-video3" aria-hidden="true"></i>Professores</a><strong>${professores.length}</strong></li>
              <li><a href="#disciplinas"><i class="bi bi-journal-bookmark" aria-hidden="true"></i>Disciplinas</a><strong>${disciplinas.length}</strong></li>
            </ul>
          </div>
        </div>
      </section>
    </div>`;
}

