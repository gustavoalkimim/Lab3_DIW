// Secretaria: gera o currículo do semestre, abre e encerra o período de matrículas
import {
  $, cabecalho, selo, situacaoOferta, ocupacao, data, esc, vazio, carregando, avisar, abrirModal, fecharModal,
  aoEnviar, confirmar, recarregar, campo, opcoes, porId, plural, comBotao
} from "./ui.js";
import { Curriculo } from "../gestao/curriculos.js";
import { Oferta } from "../gestao/ofertas.js";
import { Disciplina } from "../gestao/disciplinas.js";
import { Curso } from "../gestao/cursos.js";
import { Professor } from "../gestao/usuarios.js";

let selecionadoId = null;

export async function telaCurriculos(area, secretaria) {
  area.innerHTML = cabecalho("Currículos", "O currículo de cada semestre define as disciplinas ofertadas e o período de matrículas.") + carregando();

  const [curriculos, disciplinas, professores, cursos] = await Promise.all([
    Curriculo.listar(), Disciplina.listar(), Professor.listar(), Curso.listar()
  ]);
  const ref = { disciplinas: porId(disciplinas), professores: porId(professores), cursos: porId(cursos), disciplinasLista: disciplinas, professoresLista: professores };
  const botaoNovo = `<button class="btn btn-primary" id="novo-curriculo"><i class="bi bi-calendar-plus" aria-hidden="true"></i>Gerar currículo</button>`;

  if (!curriculos.length) {
    area.innerHTML = cabecalho("Currículos", "O currículo de cada semestre define as disciplinas ofertadas e o período de matrículas.", botaoNovo) +
      `<div class="card painel">${vazio("Gere o currículo do próximo semestre para começar.", "calendar-plus", "Nenhum currículo")}</div>`;
    $("#novo-curriculo", area).onclick = () => formularioCurriculo(secretaria);
    return;
  }

  const atual = curriculos.find(c => String(c.id) === String(selecionadoId)) || curriculos.find(c => c.status === "aberto") || curriculos[0];
  selecionadoId = atual.id;
  const ofertas = await atual.ofertas();
  ofertas.sort((a, b) => String(ref.disciplinas.get(String(a.disciplina_id))?.codigo).localeCompare(String(ref.disciplinas.get(String(b.disciplina_id))?.codigo)));
  const situacao = atual.situacao();
  const podeEditarOfertas = atual.status !== "encerrado";

  area.innerHTML = cabecalho("Currículos", "O currículo de cada semestre define as disciplinas ofertadas e o período de matrículas.", botaoNovo) + `
    <nav class="semestres mb-4" aria-label="Semestres">
      ${curriculos.map(c => `<button type="button" class="semestre ${c.id === atual.id ? "ativo" : ""}" data-curriculo="${c.id}" ${c.id === atual.id ? 'aria-current="true"' : ""}>
        <strong>${esc(c.semestre)}</strong>${selo(c.situacao())}</button>`).join("")}
    </nav>

    <section class="card painel mb-4" aria-labelledby="curriculo-titulo">
      <div class="painel-corpo">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <h2 id="curriculo-titulo" class="mb-1">Semestre ${esc(atual.semestre)}</h2>
            <p class="texto-2 mb-0"><i class="bi bi-calendar-range me-1" aria-hidden="true"></i>Matrículas de ${data(atual.inicio_matricula)} a ${data(atual.fim_matricula)}</p>
          </div>
          <div class="d-flex flex-wrap gap-2">
            ${atual.status === "planejado" ? `
              <button class="btn btn-success" id="abrir-periodo"><i class="bi bi-door-open" aria-hidden="true"></i>Abrir período</button>
              <button class="btn btn-outline-secondary" id="editar-curriculo"><i class="bi bi-pencil" aria-hidden="true"></i>Editar datas</button>
              <button class="btn btn-outline-danger" id="excluir-curriculo"><i class="bi bi-trash" aria-hidden="true"></i>Excluir</button>` : ""}
            ${atual.status === "aberto" ? `
              <button class="btn btn-outline-secondary" id="editar-curriculo"><i class="bi bi-pencil" aria-hidden="true"></i>Editar datas</button>
              <button class="btn btn-danger" id="encerrar-periodo"><i class="bi bi-lock" aria-hidden="true"></i>Encerrar período</button>` : ""}
          </div>
        </div>
        ${situacao === "prazo_esgotado" ? `<div class="alert aviso-bloco aviso mt-3"><i class="bi bi-hourglass-bottom" aria-hidden="true"></i><span>O prazo terminou. Ao encerrar, cada disciplina com pelo menos 3 alunos fica ativa; as outras são canceladas.</span></div>` : ""}
        ${atual.status === "encerrado" ? `<div class="alert aviso-bloco mt-3"><i class="bi bi-lock" aria-hidden="true"></i><span>Período encerrado: ${plural(ofertas.filter(o => o.status === "ativa").length, "disciplina ativa", "disciplinas ativas")} e ${plural(ofertas.filter(o => o.status === "cancelada").length, "cancelada", "canceladas")}.</span></div>` : ""}
      </div>
    </section>

    <section class="secao" aria-labelledby="ofertas-titulo">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 id="ofertas-titulo" class="h4 mb-0">Disciplinas ofertadas <span class="contagem-titulo">${ofertas.length}</span></h2>
        ${podeEditarOfertas ? `<button class="btn btn-outline-primary" id="nova-oferta"><i class="bi bi-plus-lg" aria-hidden="true"></i>Adicionar disciplina</button>` : ""}
      </div>
      ${ofertas.length ? `
      <div class="card painel"><div class="table-responsive">
        <table class="table align-middle mb-0">
          <thead><tr><th scope="col">Disciplina</th><th scope="col">Curso</th><th scope="col">Professor</th><th scope="col">Ocupação</th><th scope="col">Situação</th><th scope="col"><span class="visually-hidden">Ações</span></th></tr></thead>
          <tbody>
            ${ofertas.map(o => {
              const d = ref.disciplinas.get(String(o.disciplina_id)) || {};
              return `<tr>
                <td><strong>${esc(d.codigo)}</strong> · ${esc(d.nome)}<br><small class="texto-3">${plural(d.creditos, "crédito", "créditos")}</small></td>
                <td>${esc(ref.cursos.get(String(d.curso_id))?.nome || "—")}</td>
                <td class="col-professor">${esc(ref.professores.get(String(o.professor_id))?.nome || "—")}</td>
                <td class="col-ocupacao">${o.status === "aberta" ? ocupacao(o) : `<span class="small texto-2">${plural(o.inscritos(), "inscrito", "inscritos")} no encerramento</span>`}</td>
                <td>${selo(situacaoOferta(o))}</td>
                <td><div class="acoes acoes-linha justify-content-end">
                  <button class="btn btn-sm btn-outline-secondary" data-alunos="${o.id}"><i class="bi bi-people" aria-hidden="true"></i>Alunos</button>
                  ${podeEditarOfertas ? `<button class="btn btn-sm btn-outline-secondary" data-editar-oferta="${o.id}" aria-label="Trocar professor de ${esc(d.nome)}"><i class="bi bi-pencil" aria-hidden="true"></i></button>` : ""}
                  ${podeEditarOfertas && !o.ocupadas ? `<button class="btn btn-sm btn-outline-danger" data-retirar="${o.id}" aria-label="Retirar ${esc(d.nome)} do currículo"><i class="bi bi-trash" aria-hidden="true"></i></button>` : ""}
                </div></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div></div>` : `<div class="card painel">${vazio("Adicione as disciplinas que serão ofertadas neste semestre.", "journal-plus", "Currículo vazio")}</div>`}
    </section>`;

  $("#novo-curriculo", area).onclick = () => formularioCurriculo(secretaria);
  area.querySelectorAll("[data-curriculo]").forEach(b => b.onclick = () => { selecionadoId = b.dataset.curriculo; recarregar(); });
  $("#editar-curriculo", area)?.addEventListener("click", () => formularioCurriculo(secretaria, atual));
  $("#nova-oferta", area)?.addEventListener("click", () => formularioOferta(atual, null, ref, ofertas));
  area.querySelectorAll("[data-editar-oferta]").forEach(b => b.onclick = () =>
    formularioOferta(atual, ofertas.find(o => String(o.id) === b.dataset.editarOferta), ref, ofertas));
  area.querySelectorAll("[data-alunos]").forEach(b => b.onclick = () =>
    comBotao(b, () => mostrarAlunos(ofertas.find(o => String(o.id) === b.dataset.alunos), ref)));

  area.querySelectorAll("[data-retirar]").forEach(b => b.onclick = () => {
    const oferta = ofertas.find(o => String(o.id) === b.dataset.retirar);
    const d = ref.disciplinas.get(String(oferta.disciplina_id));
    confirmar({ titulo: "Retirar disciplina", mensagem: `Retirar <strong>${esc(d?.nome)}</strong> do currículo ${esc(atual.semestre)}?`, botao: "Retirar" }, async () => {
      await oferta.excluir();
      fecharModal();
      avisar("Disciplina retirada do currículo.");
      recarregar();
    });
  });

  $("#abrir-periodo", area)?.addEventListener("click", () => confirmar({
    titulo: "Abrir período de matrículas",
    mensagem: `Os alunos poderão se matricular de <strong>${data(atual.inicio_matricula)}</strong> a <strong>${data(atual.fim_matricula)}</strong> nas ${plural(ofertas.length, "disciplina ofertada", "disciplinas ofertadas")}.`,
    botao: "Abrir período", cor: "success"
  }, async () => {
    await secretaria.abrirPeriodo(atual);
    fecharModal();
    avisar(`Matrículas do semestre ${atual.semestre} abertas.`);
    recarregar();
  }));

  $("#excluir-curriculo", area)?.addEventListener("click", () => confirmar({
    titulo: "Excluir currículo", mensagem: `Excluir o currículo <strong>${esc(atual.semestre)}</strong> e suas disciplinas ofertadas?`, botao: "Excluir"
  }, async () => {
    await atual.excluir();
    selecionadoId = null;
    fecharModal();
    avisar("Currículo excluído.");
    recarregar();
  }));

  $("#encerrar-periodo", area)?.addEventListener("click", () => {
    const vaoOcorrer = ofertas.filter(o => o.atingiuMinimo());
    const canceladas = ofertas.filter(o => !o.atingiuMinimo());
    const nome = o => esc(ref.disciplinas.get(String(o.disciplina_id))?.nome);
    const antecipa = !atual.prazoTerminou();
    confirmar({
      titulo: `Encerrar período ${atual.semestre}`,
      mensagem: `${antecipa ? `<div class="alert aviso-bloco aviso mb-3" role="alert"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><span><strong>O prazo só termina em ${data(atual.fim_matricula)}.</strong> Encerrar agora antecipa o fim do período para hoje: os alunos perdem os dias que faltam para se matricular ou cancelar.</span></div>` : ""}
        <p>Depois de encerrar, ninguém mais poderá se matricular ou cancelar neste semestre.</p>
        <div class="row g-3">
          <div class="col-sm-6"><div class="bloco-modal"><h3>${selo("ativa", "Vão ocorrer")} <span class="contagem-titulo">${vaoOcorrer.length}</span></h3>
            <ul class="lista-curta">${vaoOcorrer.map(o => `<li>${nome(o)} <small>(${o.ocupadas})</small></li>`).join("") || "<li>Nenhuma</li>"}</ul></div></div>
          <div class="col-sm-6"><div class="bloco-modal"><h3>${selo("cancelada", "Serão canceladas")} <span class="contagem-titulo">${canceladas.length}</span></h3>
            <ul class="lista-curta">${canceladas.map(o => `<li>${nome(o)} <small>(${o.ocupadas})</small></li>`).join("") || "<li>Nenhuma</li>"}</ul></div></div>
        </div>
        <ul class="texto-3 small mt-3 mb-0 ps-3">
          <li>A disciplina só ocorre com pelo menos 3 alunos; as matrículas das canceladas também são canceladas.</li>
          <li>Se um aluno perder uma obrigatória (1ª opção), uma optativa dele (alternativa) assume o lugar.</li>
          <li>O sistema de cobranças recebe o fechamento de cada aluno com o valor final do semestre.</li>
        </ul>`,
      botao: antecipa ? "Encerrar agora" : "Encerrar período"
    }, async () => {
      const resultado = await secretaria.encerrarPeriodo(atual);
      fecharModal();
      avisar(`Período encerrado: ${plural(resultado.ativas, "disciplina ativa", "disciplinas ativas")}, ${plural(resultado.canceladas, "cancelada", "canceladas")}, ${plural(resultado.promovidas, "optativa promovida", "optativas promovidas")} e ${plural(resultado.notificadas, "aluno notificado", "alunos notificados")} ao sistema de cobranças.`);
      recarregar();
    });
  });
}

function formularioCurriculo(secretaria, curriculo = null) {
  const editando = Boolean(curriculo);
  abrirModal(editando ? `Editar currículo ${curriculo.semestre}` : "Gerar currículo do semestre", `
    <form id="form-curriculo" class="row g-3" novalidate>
      ${campo({ id: "cur-semestre", rotulo: "Semestre", valor: curriculo?.semestre || "", attrs: `required pattern="\\d{4}/[12]" placeholder="2027/2" ${editando ? "readonly" : ""}`, ajuda: "Formato AAAA/1 ou AAAA/2.", erro: "Use o formato AAAA/1 ou AAAA/2." })}
      ${campo({ id: "cur-inicio", rotulo: "Início das matrículas", tipo: "date", valor: curriculo?.inicio_matricula || "", attrs: "required", col: "col-sm-6", erro: "Informe a data de início." })}
      ${campo({ id: "cur-fim", rotulo: "Fim das matrículas", tipo: "date", valor: curriculo?.fim_matricula || "", attrs: "required", col: "col-sm-6", erro: "Informe a data de fim." })}
      ${editando ? "" : `<p class="form-text col-12 mb-0">O currículo nasce como <strong>planejado</strong>. Depois de adicionar as disciplinas, abra o período de matrículas.</p>`}
      <div class="col-12 d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button type="submit" class="btn btn-primary">${editando ? "Salvar" : "Gerar currículo"}</button>
      </div>
    </form>`);
  aoEnviar($("#form-curriculo"), async () => {
    const dados = { semestre: $("#cur-semestre").value, inicio_matricula: $("#cur-inicio").value, fim_matricula: $("#cur-fim").value };
    let salvo;
    if (editando) {
      Object.assign(curriculo, dados);
      salvo = await curriculo.salvar();
    } else {
      salvo = await secretaria.gerarCurriculo(dados);
    }
    selecionadoId = salvo.id;
    fecharModal();
    avisar(editando ? "Currículo atualizado." : `Currículo ${salvo.semestre} gerado.`);
    recarregar();
  });
}

function formularioOferta(curriculo, oferta, ref, ofertas) {
  const editando = Boolean(oferta);
  const usadas = new Set(ofertas.map(o => String(o.disciplina_id)));
  const disponiveis = ref.disciplinasLista.filter(d => editando ? String(d.id) === String(oferta.disciplina_id) : !usadas.has(String(d.id)));
  const rotuloDisciplina = d => `${d.codigo} · ${d.nome} (${ref.cursos.get(String(d.curso_id))?.nome || "sem curso"})`;
  if (!editando && !disponiveis.length) return avisar("Todas as disciplinas cadastradas já estão neste currículo.", "info");
  if (!ref.professoresLista.length) return avisar("Cadastre um professor antes de ofertar disciplinas.", "info");

  abrirModal(editando ? "Alterar disciplina ofertada" : `Adicionar disciplina a ${curriculo.semestre}`, `
    <form id="form-oferta" class="row g-3" novalidate>
      <div class="col-12">
        <label class="form-label" for="of-disciplina">Disciplina</label>
        <select class="form-select" id="of-disciplina" required ${editando ? "disabled" : ""}>${opcoes(disponiveis, oferta?.disciplina_id, rotuloDisciplina)}</select>
        <div class="invalid-feedback">Escolha a disciplina.</div>
      </div>
      <div class="col-sm-8">
        <label class="form-label" for="of-professor">Professor responsável</label>
        <select class="form-select" id="of-professor" required>${opcoes(ref.professoresLista, oferta?.professor_id)}</select>
        <div class="invalid-feedback">Escolha o professor.</div>
      </div>
      ${campo({ id: "of-vagas", rotulo: "Vagas", tipo: "number", valor: oferta?.vagas ?? Oferta.MAX_VAGAS, attrs: `required min="${Math.max(1, oferta?.ocupadas || 0)}" max="${Oferta.MAX_VAGAS}" step="1"`, col: "col-sm-4", erro: `De ${Math.max(1, oferta?.ocupadas || 0)} a ${Oferta.MAX_VAGAS}.` })}
      <div class="col-12 d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button type="submit" class="btn btn-primary">${editando ? "Salvar" : "Adicionar"}</button>
      </div>
    </form>`);
  aoEnviar($("#form-oferta"), async () => {
    const alvo = oferta || new Oferta({ curriculo_id: curriculo.id, disciplina_id: $("#of-disciplina").value });
    alvo.professor_id = $("#of-professor").value;
    alvo.vagas = $("#of-vagas").value;
    await alvo.salvar();
    fecharModal();
    avisar(editando ? "Disciplina ofertada atualizada." : "Disciplina adicionada ao currículo.");
    recarregar();
  });
}

async function mostrarAlunos(oferta, ref) {
  const d = ref.disciplinas.get(String(oferta.disciplina_id)) || {};
  const lista = await oferta.alunos();
  abrirModal(`${d.codigo} · ${d.nome}`, tabelaAlunos(lista, oferta), "modal-lg");
}

export function tabelaAlunos(lista, oferta) {
  if (!lista.length) return vazio("Nenhum aluno matriculado nesta disciplina.", "people");
  return `<p class="texto-2">${plural(lista.length, "aluno matriculado", "alunos matriculados")} de ${oferta.vagas} vagas.</p>
    <div class="table-responsive"><table class="table table-sm align-middle mb-0">
      <thead><tr><th scope="col">#</th><th scope="col">Aluno</th><th scope="col">Matrícula</th><th scope="col">E-mail</th><th scope="col">Tipo</th></tr></thead>
      <tbody>${lista.map(({ aluno, matricula }, i) => `<tr>
        <td class="texto-3">${i + 1}</td><td>${esc(aluno.nome)}</td><td>${esc(aluno.matricula)}</td>
        <td>${aluno.email ? `<a href="mailto:${esc(aluno.email)}">${esc(aluno.email)}</a>` : "—"}</td><td>${selo(matricula.tipo)}</td></tr>`).join("")}
      </tbody></table></div>`;
}
