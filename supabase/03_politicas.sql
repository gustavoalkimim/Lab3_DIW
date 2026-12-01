-- 03 · Row Level Security: cada papel só lê e altera o que lhe cabe.
-- Sem política, a tabela com RLS ligado não devolve nada.

alter table public.perfis                enable row level security;
alter table public.cursos                enable row level security;
alter table public.disciplinas           enable row level security;
alter table public.curriculos            enable row level security;
alter table public.ofertas               enable row level security;
alter table public.matriculas            enable row level security;
alter table public.notificacoes_cobranca enable row level security;

-- perfis ---------------------------------------------------------------
drop policy if exists perfis_ler on public.perfis;
create policy perfis_ler on public.perfis for select to authenticated using (
  id = auth.uid()
  or public.papel_atual() = 'secretaria'
  or (papel = 'professor' and public.papel_atual() is not null)  -- quem tem perfil vê o nome do professor da oferta
  or (public.papel_atual() = 'professor' and exists (
        select 1 from public.matriculas m
        join public.ofertas o on o.id = m.oferta_id
        where m.aluno_id = perfis.id and m.status = 'ativa' and o.professor_id = auth.uid()))
);
drop policy if exists perfis_secretaria on public.perfis;
create policy perfis_secretaria on public.perfis for all to authenticated
  using (public.papel_atual() = 'secretaria')
  with check (public.papel_atual() = 'secretaria');

-- catálogo: qualquer usuário com perfil lê; só a secretaria altera --------
drop policy if exists cursos_ler on public.cursos;
create policy cursos_ler on public.cursos for select to authenticated using (public.papel_atual() is not null);
drop policy if exists cursos_secretaria on public.cursos;
create policy cursos_secretaria on public.cursos for all to authenticated
  using (public.papel_atual() = 'secretaria') with check (public.papel_atual() = 'secretaria');

drop policy if exists disciplinas_ler on public.disciplinas;
create policy disciplinas_ler on public.disciplinas for select to authenticated using (public.papel_atual() is not null);
drop policy if exists disciplinas_secretaria on public.disciplinas;
create policy disciplinas_secretaria on public.disciplinas for all to authenticated
  using (public.papel_atual() = 'secretaria') with check (public.papel_atual() = 'secretaria');

drop policy if exists curriculos_ler on public.curriculos;
create policy curriculos_ler on public.curriculos for select to authenticated using (public.papel_atual() is not null);
drop policy if exists curriculos_secretaria on public.curriculos;
create policy curriculos_secretaria on public.curriculos for all to authenticated
  using (public.papel_atual() = 'secretaria') with check (public.papel_atual() = 'secretaria');

drop policy if exists ofertas_ler on public.ofertas;
create policy ofertas_ler on public.ofertas for select to authenticated using (public.papel_atual() is not null);
drop policy if exists ofertas_secretaria on public.ofertas;
create policy ofertas_secretaria on public.ofertas for all to authenticated
  using (public.papel_atual() = 'secretaria') with check (public.papel_atual() = 'secretaria');

-- matrículas -------------------------------------------------------------
drop policy if exists matriculas_ler on public.matriculas;
create policy matriculas_ler on public.matriculas for select to authenticated using (
  aluno_id = auth.uid()
  or public.papel_atual() = 'secretaria'
  or exists (select 1 from public.ofertas o where o.id = matriculas.oferta_id and o.professor_id = auth.uid())
);
drop policy if exists matriculas_aluno_inserir on public.matriculas;
create policy matriculas_aluno_inserir on public.matriculas for insert to authenticated
  with check (aluno_id = auth.uid() and public.papel_atual() = 'aluno');
drop policy if exists matriculas_aluno_alterar on public.matriculas;
create policy matriculas_aluno_alterar on public.matriculas for update to authenticated
  using (aluno_id = auth.uid() and public.papel_atual() = 'aluno')
  with check (aluno_id = auth.uid());
drop policy if exists matriculas_secretaria on public.matriculas;
create policy matriculas_secretaria on public.matriculas for all to authenticated
  using (public.papel_atual() = 'secretaria') with check (public.papel_atual() = 'secretaria');

-- notificações de cobrança ------------------------------------------------
drop policy if exists cobranca_ler on public.notificacoes_cobranca;
create policy cobranca_ler on public.notificacoes_cobranca for select to authenticated
  using (aluno_id = auth.uid() or public.papel_atual() = 'secretaria');
drop policy if exists cobranca_aluno_inserir on public.notificacoes_cobranca;
create policy cobranca_aluno_inserir on public.notificacoes_cobranca for insert to authenticated
  with check (aluno_id = auth.uid() and public.papel_atual() = 'aluno');
