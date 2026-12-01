-- 04 · Dados de demonstração (todos fictícios). Senha de todas as contas: senha123
-- Cria as contas direto em auth.users para não precisar cadastrar 70 pessoas à mão.
-- Pode rodar de novo: usuários existentes são reaproveitados e o resto usa "on conflict".

create or replace function public.seed_usuario(
  p_email text, p_nome text, p_papel text, p_matricula text default null, p_curso text default null
) returns uuid
language plpgsql security definer set search_path = public, extensions, auth
as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where email = p_email;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
            extensions.crypt('senha123', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text,
            jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true),
            'email', now(), now(), now());
  end if;
  insert into public.perfis (id, nome, email, papel, matricula, curso_id)
  values (v_id, p_nome, p_email, p_papel, p_matricula, (select id from public.cursos where nome = p_curso))
  on conflict (id) do update
    set nome = excluded.nome, papel = excluded.papel, matricula = excluded.matricula, curso_id = excluded.curso_id;
  return v_id;
end;
$$;
revoke all on function public.seed_usuario(text, text, text, text, text) from public, anon, authenticated;

-- Cursos e disciplinas -----------------------------------------------------
insert into public.cursos (nome, creditos) values
  ('Engenharia de Software', 240),
  ('Ciência da Computação', 240)
on conflict (nome) do nothing;

insert into public.disciplinas (codigo, nome, creditos, curso_id)
select v.codigo, v.nome, v.creditos, c.id
from (values
  ('ES101', 'Algoritmos e Estruturas de Dados', 4, 'Engenharia de Software'),
  ('ES102', 'Desenvolvimento de Interfaces Web', 4, 'Engenharia de Software'),
  ('ES103', 'Modelagem de Software', 4, 'Engenharia de Software'),
  ('ES104', 'Banco de Dados', 4, 'Engenharia de Software'),
  ('ES105', 'Cálculo I', 4, 'Engenharia de Software'),
  ('ES106', 'Arquitetura de Computadores', 4, 'Engenharia de Software'),
  ('ES107', 'Libras', 2, 'Engenharia de Software'),
  ('ES108', 'Empreendedorismo', 2, 'Engenharia de Software'),
  ('CC101', 'Matemática Discreta', 4, 'Ciência da Computação'),
  ('CC102', 'Programação Funcional', 4, 'Ciência da Computação')
) as v(codigo, nome, creditos, curso)
join public.cursos c on c.nome = v.curso
on conflict (codigo) do nothing;

-- Usuários -------------------------------------------------------------------
select public.seed_usuario('secretaria@example.com', 'Sônia Teixeira', 'secretaria');
select public.seed_usuario('ana.ribeiro@example.com', 'Ana Ribeiro', 'professor');
select public.seed_usuario('bruno.lima@example.com', 'Bruno Lima', 'professor');
select public.seed_usuario('carla.souza@example.com', 'Carla Souza', 'professor');
select public.seed_usuario('diego@example.com', 'Diego Martins', 'aluno', '2026001', 'Engenharia de Software');
select public.seed_usuario('elisa@example.com', 'Elisa Costa', 'aluno', '2026002', 'Engenharia de Software');
select public.seed_usuario('fabio@example.com', 'Fábio Nunes', 'aluno', '2026003', 'Engenharia de Software');
select public.seed_usuario('gabriela@example.com', 'Gabriela Rocha', 'aluno', '2026004', 'Engenharia de Software');
select public.seed_usuario('hugo@example.com', 'Hugo Almeida', 'aluno', '2026005', 'Engenharia de Software');
select public.seed_usuario('iara@example.com', 'Iara Mendes', 'aluno', '2026101', 'Ciência da Computação');
-- 59 alunos fictícios para demonstrar o limite de 60 vagas
select public.seed_usuario(format('ficticio%s@example.com', lpad(n::text, 2, '0')),
                           format('Aluno Fictício %s', lpad(n::text, 2, '0')),
                           'aluno', (2026200 + n)::text, 'Engenharia de Software')
from generate_series(1, 59) as n;

-- Currículos: um semestre encerrado (histórico) e um com o período aberto ------------
insert into public.curriculos (semestre, inicio_matricula, fim_matricula, status) values
  ('2026/2', current_date - 200, current_date - 185, 'encerrado'),
  ('2027/1', current_date - 7, current_date + 14, 'aberto')
on conflict (semestre) do nothing;

insert into public.ofertas (curriculo_id, disciplina_id, professor_id, status, ocupadas_final)
select cu.id, d.id, p.id, v.status, v.final
from (values
  ('2026/2', 'ES105', 'bruno.lima@example.com', 'ativa', 3),
  ('2026/2', 'ES108', 'carla.souza@example.com', 'cancelada', 1),
  ('2027/1', 'ES101', 'ana.ribeiro@example.com', 'aberta', null::integer),
  ('2027/1', 'ES102', 'bruno.lima@example.com', 'aberta', null::integer),
  ('2027/1', 'ES103', 'carla.souza@example.com', 'aberta', null::integer),
  ('2027/1', 'ES104', 'ana.ribeiro@example.com', 'aberta', null::integer),
  ('2027/1', 'ES106', 'carla.souza@example.com', 'aberta', null::integer),
  ('2027/1', 'ES107', 'bruno.lima@example.com', 'aberta', null::integer),
  ('2027/1', 'ES108', 'carla.souza@example.com', 'aberta', null::integer),
  ('2027/1', 'CC101', 'ana.ribeiro@example.com', 'aberta', null::integer)
) as v(semestre, codigo, email, status, final)
join public.curriculos cu on cu.semestre = v.semestre
join public.disciplinas d on d.codigo = v.codigo
join public.perfis p on p.email = v.email
on conflict (curriculo_id, disciplina_id) do nothing;

-- Matrículas (o trigger de regras fica desligado só durante a carga do histórico) ----
alter table public.matriculas disable trigger matriculas_validar;

insert into public.matriculas (aluno_id, oferta_id, tipo, status)
select a.id, o.id, v.tipo, v.status
from (values
  ('2026/2', 'ES105', 'diego@example.com', 'obrigatoria', 'ativa'),
  ('2026/2', 'ES105', 'elisa@example.com', 'obrigatoria', 'ativa'),
  ('2026/2', 'ES105', 'fabio@example.com', 'obrigatoria', 'ativa'),
  ('2026/2', 'ES108', 'diego@example.com', 'optativa', 'cancelada'),
  ('2027/1', 'ES102', 'elisa@example.com', 'obrigatoria', 'ativa'),
  ('2027/1', 'ES102', 'fabio@example.com', 'obrigatoria', 'ativa'),
  ('2027/1', 'ES102', 'gabriela@example.com', 'obrigatoria', 'ativa'),
  ('2027/1', 'ES103', 'elisa@example.com', 'obrigatoria', 'ativa'),
  ('2027/1', 'ES103', 'hugo@example.com', 'optativa', 'ativa'),
  ('2027/1', 'ES104', 'diego@example.com', 'obrigatoria', 'ativa'),
  ('2027/1', 'CC101', 'iara@example.com', 'obrigatoria', 'ativa')
) as v(semestre, codigo, email, tipo, status)
join public.curriculos cu on cu.semestre = v.semestre
join public.disciplinas d on d.codigo = v.codigo
join public.ofertas o on o.curriculo_id = cu.id and o.disciplina_id = d.id
join public.perfis a on a.email = v.email
on conflict (aluno_id, oferta_id) do nothing;

insert into public.matriculas (aluno_id, oferta_id, tipo)
select a.id, o.id, 'obrigatoria'
from public.perfis a
cross join public.ofertas o
join public.curriculos cu on cu.id = o.curriculo_id and cu.semestre = '2027/1'
join public.disciplinas d on d.id = o.disciplina_id and d.codigo = 'ES101'
where a.email like 'ficticio%@example.com'
on conflict (aluno_id, oferta_id) do nothing;

alter table public.matriculas enable trigger matriculas_validar;

-- Cobrança do semestre anterior (o trigger calcula disciplinas e créditos)
insert into public.notificacoes_cobranca (aluno_id, curriculo_id, tipo, total_creditos)
select a.id, cu.id, 'inscricao', 0
from public.perfis a, public.curriculos cu
where a.email = 'diego@example.com' and cu.semestre = '2026/2'
  and not exists (select 1 from public.notificacoes_cobranca n where n.aluno_id = a.id and n.curriculo_id = cu.id);

-- Fechamento do semestre anterior: valor final enviado ao sistema de cobranças
insert into public.notificacoes_cobranca (aluno_id, curriculo_id, tipo, total_creditos)
select a.id, cu.id, 'fechamento', 0
from public.perfis a, public.curriculos cu
where a.email in ('diego@example.com', 'elisa@example.com', 'fabio@example.com') and cu.semestre = '2026/2'
  and not exists (select 1 from public.notificacoes_cobranca n where n.aluno_id = a.id and n.curriculo_id = cu.id and n.tipo = 'fechamento');
