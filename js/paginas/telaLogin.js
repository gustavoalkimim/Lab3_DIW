import { $, esc, recarregar } from "./ui.js";
import { entrar, mostrarContasDeTeste } from "../gestao/sessao.js";

// Contas fictícias criadas por supabase/04_seed.sql e pelo modo demonstração
const CONTAS_DEMO = [
  ["Secretaria", "secretaria@example.com", "building"],
  ["Aluno · Diego Martins", "diego@example.com", "mortarboard"],
  ["Professora · Ana Ribeiro", "ana.ribeiro@example.com", "person-video3"]
];
const SENHA_DEMO = "senha123";

export function telaLogin(area) {
  area.innerHTML = `
    <div class="acesso">
      <section class="acesso-apresentacao" aria-labelledby="acesso-titulo">
        <img class="acesso-logo so-claro" src="img/PNG2.png" alt="SIGMA, Sistema de Matrículas PUC Minas" width="816" height="526">
        <img class="acesso-logo so-escuro" src="img/PNG2-escuro.png" alt="SIGMA, Sistema de Matrículas PUC Minas" width="816" height="526">
        <h1 id="acesso-titulo">Monte seu semestre dentro do período de matrículas.</h1>
        <p class="acesso-lide">A secretaria publica o currículo do semestre. Cada aluno escolhe até 4 disciplinas obrigatórias e 2 optativas, e os professores acompanham quem está em cada turma.</p>
        <ol class="regras">
          <li><span class="regras-numero">4 + 2</span><span><strong>Obrigatórias e optativas.</strong> Quatro disciplinas como 1ª opção e duas alternativas por semestre.</span></li>
          <li><span class="regras-numero">60</span><span><strong>Vagas por turma.</strong> Ao chegar a 60 alunos, as matrículas da disciplina fecham.</span></li>
          <li><span class="regras-numero">3</span><span><strong>Mínimo para ocorrer.</strong> No fim do período, turma com menos de 3 alunos é cancelada.</span></li>
        </ol>
      </section>

      <section class="acesso-entrada painel" aria-labelledby="entrar-titulo">
        <h2 id="entrar-titulo">Entrar</h2>
        <p class="texto-2">Use o e-mail e a senha cadastrados pela secretaria.</p>
        <form id="form-login" novalidate>
          <div class="mb-3">
            <label class="form-label" for="login-email">E-mail</label>
            <input type="email" class="form-control" id="login-email" required autocomplete="username" placeholder="voce@exemplo.com">
            <div class="invalid-feedback">Informe seu e-mail.</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="login-senha">Senha</label>
            <input type="password" class="form-control" id="login-senha" required autocomplete="current-password">
            <div class="invalid-feedback">Informe sua senha.</div>
          </div>
          <div id="login-erro" class="alert aviso-bloco erro mb-3 d-none" role="alert"></div>
          <button class="btn btn-primary btn-lg w-100" type="submit"><i class="bi bi-box-arrow-in-right" aria-hidden="true"></i>Entrar</button>
        </form>

        ${mostrarContasDeTeste() ? `<div class="acesso-demo">
          <h3>Contas de demonstração</h3>
          <p>Dados fictícios. Senha de todas: <code>${SENHA_DEMO}</code></p>
          <div class="acesso-demo-lista">
            ${CONTAS_DEMO.map(([perfil, email, icone]) => `
              <button type="button" class="acesso-demo-item" data-email="${email}">
                <i class="bi bi-${icone}" aria-hidden="true"></i>
                <span><strong>${esc(perfil)}</strong><small>${email}</small></span>
                <i class="bi bi-arrow-right" aria-hidden="true"></i>
              </button>`).join("")}
          </div>
        </div>` : ""}
      </section>
    </div>`;

  const form = $("#form-login", area);
  const erro = $("#login-erro", area);
  form.addEventListener("submit", async e => {
    e.preventDefault();
    form.classList.add("was-validated");
    if (!form.checkValidity()) return;
    const botao = form.querySelector("[type=submit]");
    const original = botao.innerHTML;
    botao.disabled = true;
    botao.innerHTML = `<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Entrando…`;
    erro.classList.add("d-none");
    try {
      await entrar($("#login-email", area).value, $("#login-senha", area).value);
      location.hash = "";
      recarregar();
    } catch (falhou) {
      erro.innerHTML = `<i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><span>${esc(falhou.message)}</span>`;
      erro.classList.remove("d-none");
      botao.disabled = false;
      botao.innerHTML = original;
    }
  });

  area.querySelectorAll("[data-email]").forEach(b => b.onclick = () => {
    $("#login-email", area).value = b.dataset.email;
    $("#login-senha", area).value = SENHA_DEMO;
    form.requestSubmit();
  });
}
