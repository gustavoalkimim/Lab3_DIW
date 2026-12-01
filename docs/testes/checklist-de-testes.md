# Checklist de testes

Testes automáticos do banco (`npm run test:sql`), da interface (`npm run prints`) e um roteiro manual (modo demonstração ou Supabase).
Antes do roteiro manual, no modo demonstração, clique em **Restaurar dados** na faixa amarela.

## Automáticos

**`npm run test:sql`** roda `supabase/01..04` num PostgreSQL embutido (PGlite), com um esqueleto do `auth` do Supabase, e confere 42 itens:
seed repetível, senha bcrypt, 60ª vaga aceita e 61ª recusada, 4 obrigatórias + 2 optativas, disciplina de outro curso recusada,
matrícula fora do período recusada, cancelamento no período, cobrança recalculada pelo banco, regras das notificações
(segunda inscrição, fechamento enviado pelo aluno, atualização), aluno não encerra o período, status da oferta só muda no encerramento,
responsável precisa ser professor, RLS de cada papel (aluno, professor, secretaria, conta sem perfil) e o encerramento completo:
3 ativas e 5 canceladas, `ocupadas_final` guardado, optativa promovida, fechamento de cada aluno com o valor certo,
fim antecipado para hoje, nenhuma matrícula ativa em disciplina cancelada, não encerra duas vezes.

**`npm run prints`** abre o site num Edge/Chrome sem janela, entra com cada papel, repete o fluxo principal, salva as prints em
`docs/prints` e falha se aparecer qualquer erro no console do navegador.

## Manuais

| # | Cenário | Passos | Resultado esperado | Ok |
| --- | --- | --- | --- | --- |
| T1 | Login de cada papel | Entrar com `secretaria@`, `diego@` e `ana.ribeiro@example.com` (senha `senha123`) | Cada um vê o seu menu: Secretaria (6 telas), Aluno (Matrícula, Histórico), Professor (Minhas turmas) | ☐ |
| T2 | Senha errada | Entrar com senha `errada` | "E-mail ou senha incorretos." e o e-mail continua no campo | ☐ |
| T3 | 60ª vaga | Diego → Matrícula → ES101 → Obrigatória | Ocupação 60/60, selo "Lotada" para os demais | ☐ |
| T4 | Turma lotada | Entrar como Elisa → ES101 | Botões desabilitados e o motivo escrito no cartão ("Sem vagas…") | ☐ |
| T5 | Limite 4 + 2 | Diego se matricula até ter 4 obrigatórias e 2 optativas | Contadores 4/4 e 2/2; botões restantes desabilitados, com o motivo escrito | ☐ |
| T6 | Cancelar | Diego cancela uma optativa | Vaga volta, contador 1/2 | ☐ |
| T7 | Cobrança | Diego → Confirmar inscrição → Enviar | "Inscrição confirmada"; a secretaria vê a notificação "Inscrição" em Cobranças | ☐ |
| T8 | Mudança depois da cobrança | Diego cancela uma disciplina depois de confirmar | Aviso "Suas disciplinas mudaram" e botão "Atualizar cobrança" (gera "Atualização") | ☐ |
| T9 | Professor | Bruno → Minhas turmas → Ver alunos de ES102 | Lista com os alunos e o tipo de matrícula; não aparecem turmas de outros professores | ☐ |
| T10 | Encerrar antes do prazo | Secretaria → Currículos → 2027/1 → Encerrar período | Aviso "O prazo só termina em …" e botão "Encerrar agora"; prévia de quem fica (≥ 3 alunos) e quem é cancelado | ☐ |
| T11 | Resultado do encerramento | Confirmar o encerramento | Selos Ativa/Cancelada; canceladas mostram "N inscritos no encerramento"; aviso com ativas, canceladas, optativas promovidas e alunos notificados | ☐ |
| T12 | Cobrança de fechamento | Secretaria → Cobranças | Uma notificação "Fechamento" por aluno do semestre, com o valor só do que vai ocorrer | ☐ |
| T13 | Optativa promovida | Diego (com ES104 obrigatória e ES103 optativa) → Histórico após o encerramento | ES104 "Disciplina cancelada"; ES103 obrigatória com o selo "Assumiu a vaga de obrigatória" | ☐ |
| T14 | Fora do período | Diego depois do encerramento | Aviso de período encerrado, sem botões de matrícula | ☐ |
| T15 | Gerar currículo | Secretaria → Gerar currículo `2027/2` → Abrir período sem disciplinas | Erro "Adicione pelo menos uma disciplina…"; após adicionar uma, o período abre | ☐ |
| T16 | Semestre inválido | Gerar currículo com `2027-2` | Campo marcado como inválido, nada é salvo | ☐ |
| T17 | CRUD de curso e disciplina | Criar, editar, excluir; tentar excluir curso com disciplinas | Persistem após recarregar; exclusão bloqueada com mensagem | ☐ |
| T18 | Disciplina ofertada | Editar os créditos de ES101 | "A disciplina já foi ofertada: créditos e curso não podem mudar…" | ☐ |
| T19 | Código repetido | Nova disciplina com código `ES101` | "Já existe uma disciplina com esse código." e o formulário mantém os dados | ☐ |
| T20 | Cadastro de usuário | Secretaria → Usuários → Novo aluno | A secretaria continua logada; o novo aluno consegue entrar com a senha inicial | ☐ |
| T21 | E-mail repetido | Novo aluno com e-mail já usado | "Este e-mail já está cadastrado." | ☐ |
| T22 | Links do painel | Secretaria → Início → "Professores" | Abre Usuários já na aba Professores | ☐ |
| T23 | Sem internet (Supabase) | Desligar a rede e tentar salvar | "Não foi possível conectar ao Supabase", sem falso sucesso, formulário preservado | ☐ |
| T24 | Responsivo | 375 px e desktop | Menu colapsa, tabelas rolam na horizontal, cartões em uma coluna | ☐ |
| T25 | Console | Navegar por todas as telas | Nenhum erro no console | ☐ |
