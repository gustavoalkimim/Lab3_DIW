-- 02 · Funções e triggers com as regras de negócio do enunciado.
-- O JavaScript (js/gestao) valida as mesmas regras para mostrar mensagens amigáveis;
-- aqui elas são reforçadas para que ninguém burle as regras chamando a API direto.

-- Papel do usuário logado. SECURITY DEFINER para ser usada dentro das políticas sem recursão de RLS.
create or replace function public.papel_atual()
returns text
language sql stable security definer set search_path = public
as $$ select papel from public.perfis where id = auth.uid() $$;

-- Data de hoje no fuso da universidade (o servidor do Supabase usa UTC)
create or replace function public.hoje()
returns date
language sql stable
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- Vagas ocupadas por oferta. O aluno não enxerga as matrículas dos colegas (RLS),
-- então a contagem precisa vir desta função.
create or replace function public.vagas_ocupadas()
returns table (oferta_id bigint, ocupadas integer)
language sql stable security definer set search_path = public
as $$
  select m.oferta_id, count(*)::integer
  from public.matriculas m
  where m.status = 'ativa'
  group by m.oferta_id
$$;

-- Regras da matrícula: período aberto, 60 vagas, 4 obrigatórias + 2 optativas, disciplina do curso do aluno.
create or replace function public.validar_matricula()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_oferta     public.ofertas;
  v_curriculo  public.curriculos;
  v_ocupadas   integer;
  v_qtd_tipo   integer;
  v_limite     integer;
  v_curso      bigint;
  v_curso_disc bigint;
begin
  -- A secretaria pode corrigir matrículas, e o encerramento do período cancela/promove matrículas
  if public.papel_atual() = 'secretaria' or current_setting('unimatricula.encerrando', true) = 'sim' then
    return new;
  end if;

  if tg_op = 'UPDATE' and (new.aluno_id <> old.aluno_id or new.oferta_id <> old.oferta_id) then
    raise exception 'Não é permitido trocar o aluno ou a disciplina de uma matrícula.';
  end if;
  if tg_op = 'UPDATE' and new.promovida <> old.promovida then
    raise exception 'Só o encerramento do período promove uma optativa.';
  end if;

  -- Trava a oferta (duas pessoas não pegam a 60ª vaga juntas) e o aluno
  -- (duas requisições paralelas do mesmo aluno não passam do limite 4 + 2)
  select * into v_oferta from public.ofertas where id = new.oferta_id for update;
  perform 1 from public.perfis where id = new.aluno_id for update;
  select * into v_curriculo from public.curriculos where id = v_oferta.curriculo_id;

  if v_curriculo.status <> 'aberto'
     or public.hoje() not between v_curriculo.inicio_matricula and v_curriculo.fim_matricula then
    raise exception 'Fora do período de matrículas do semestre %.', v_curriculo.semestre;
  end if;

  -- Cancelar (ativa → cancelada) só precisa do período aberto
  if new.status <> 'ativa' or (tg_op = 'UPDATE' and old.status = 'ativa' and old.tipo = new.tipo) then
    return new;
  end if;

  if v_oferta.status <> 'aberta' then
    raise exception 'Esta disciplina não está recebendo matrículas.';
  end if;

  select curso_id into v_curso from public.perfis where id = new.aluno_id;
  select curso_id into v_curso_disc from public.disciplinas where id = v_oferta.disciplina_id;
  if v_curso is distinct from v_curso_disc then
    raise exception 'A disciplina não pertence ao curso do aluno.';
  end if;

  select count(*) into v_ocupadas
  from public.matriculas
  where oferta_id = new.oferta_id and status = 'ativa' and id is distinct from new.id;
  if v_ocupadas >= v_oferta.vagas then
    raise exception 'Turma lotada: as matrículas desta disciplina foram encerradas (% vagas).', v_oferta.vagas;
  end if;

  v_limite := case new.tipo when 'obrigatoria' then 4 else 2 end;
  select count(*) into v_qtd_tipo
  from public.matriculas m
  join public.ofertas o on o.id = m.oferta_id
  where m.aluno_id = new.aluno_id
    and o.curriculo_id = v_oferta.curriculo_id
    and m.tipo = new.tipo
    and m.status = 'ativa'
    and m.id is distinct from new.id;
  if v_qtd_tipo >= v_limite then
    raise exception 'Limite atingido: no máximo % disciplinas % por semestre.',
      v_limite, case new.tipo when 'obrigatoria' then 'obrigatórias' else 'optativas' end;
  end if;

  return new;
end;
$$;

drop trigger if exists matriculas_validar on public.matriculas;
create trigger matriculas_validar
  before insert or update on public.matriculas
  for each row execute function public.validar_matricula();

-- Oferta: o responsável precisa ser professor, e o status (ativa/cancelada) só muda pelo encerramento
create or replace function public.validar_oferta()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.perfis where id = new.professor_id and papel = 'professor') then
    raise exception 'O responsável pela disciplina precisa ser um professor.';
  end if;
  if tg_op = 'UPDATE' and (new.status <> old.status or new.ocupadas_final is distinct from old.ocupadas_final)
     and current_setting('unimatricula.encerrando', true) is distinct from 'sim' then
    raise exception 'A situação da disciplina só muda ao encerrar o período.';
  end if;
  return new;
end;
$$;

drop trigger if exists ofertas_validar on public.ofertas;
create trigger ofertas_validar
  before insert or update on public.ofertas
  for each row execute function public.validar_oferta();

-- Notificação ao Sistema de Cobranças: o banco recalcula as disciplinas e o total de créditos
-- a partir das matrículas ativas, para o valor cobrado não depender do que o navegador enviou.
create or replace function public.preencher_notificacao()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_curriculo public.curriculos;
  v_anteriores integer;
begin
  select coalesce(sum(d.creditos), 0),
         coalesce(jsonb_agg(jsonb_build_object('codigo', d.codigo, 'nome', d.nome, 'creditos', d.creditos, 'tipo', m.tipo)
                            order by d.codigo), '[]'::jsonb)
    into new.total_creditos, new.disciplinas
  from public.matriculas m
  join public.ofertas o on o.id = m.oferta_id
  join public.disciplinas d on d.id = o.disciplina_id
  where m.aluno_id = new.aluno_id and o.curriculo_id = new.curriculo_id and m.status = 'ativa';

  -- Regras para o aluno: só no período, "inscricao" uma vez e depois "atualizacao"
  if public.papel_atual() = 'aluno' then
    select * into v_curriculo from public.curriculos where id = new.curriculo_id;
    if v_curriculo.status <> 'aberto'
       or public.hoje() not between v_curriculo.inicio_matricula and v_curriculo.fim_matricula then
      raise exception 'A inscrição só pode ser confirmada durante o período de matrículas.';
    end if;
    select count(*) into v_anteriores from public.notificacoes_cobranca
    where aluno_id = new.aluno_id and curriculo_id = new.curriculo_id;
    if new.tipo = 'fechamento' then
      raise exception 'A notificação de fechamento é enviada pelo sistema ao encerrar o período.';
    end if;
    if new.tipo = 'inscricao' and v_anteriores > 0 then
      raise exception 'A inscrição já foi confirmada; envie uma atualização.';
    end if;
    if new.tipo = 'atualizacao' and v_anteriores = 0 then
      raise exception 'Confirme a inscrição antes de enviar uma atualização.';
    end if;
    if new.tipo = 'inscricao' and new.total_creditos = 0 then
      raise exception 'Matricule-se em pelo menos uma disciplina antes de confirmar a inscrição.';
    end if;
  end if;
  new.criada_em := now();
  return new;
end;
$$;

drop trigger if exists notificacoes_preencher on public.notificacoes_cobranca;
create trigger notificacoes_preencher
  before insert on public.notificacoes_cobranca
  for each row execute function public.preencher_notificacao();

-- Encerramento do período, tudo numa transação:
--   1. o currículo passa a "encerrado" (se for antes do prazo, o fim é antecipado para hoje);
--   2. disciplina com pelo menos 3 alunos fica "ativa"; com menos, "cancelada" (guarda quantos havia);
--   3. as matrículas das disciplinas canceladas são canceladas;
--   4. para cada obrigatória perdida, uma optativa do aluno assume o lugar (1ª opção → alternativa);
--   5. o sistema de cobranças recebe a notificação de "fechamento" de cada aluno com o valor final.
create or replace function public.encerrar_periodo(p_curriculo bigint)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_curriculo  public.curriculos;
  v_aluno      record;
  v_promovidas integer := 0;
  v_qtd        integer;
  v_notificadas integer;
begin
  if public.papel_atual() is distinct from 'secretaria' then
    raise exception 'Só a secretaria pode encerrar o período de matrículas.';
  end if;
  select * into v_curriculo from public.curriculos where id = p_curriculo for update;
  if not found or v_curriculo.status <> 'aberto' then
    raise exception 'Só é possível encerrar um período aberto.';
  end if;

  perform set_config('unimatricula.encerrando', 'sim', true);

  update public.curriculos
     set status = 'encerrado', fim_matricula = least(fim_matricula, greatest(public.hoje(), inicio_matricula))
   where id = p_curriculo;

  update public.ofertas o
     set ocupadas_final = c.qtd,
         status = case when c.qtd >= 3 then 'ativa' else 'cancelada' end
    from (select o2.id, (select count(*) from public.matriculas m where m.oferta_id = o2.id and m.status = 'ativa')::integer as qtd
            from public.ofertas o2 where o2.curriculo_id = p_curriculo) c
   where o.id = c.id;

  for v_aluno in
    with canceladas as (
      update public.matriculas m set status = 'cancelada'
        from public.ofertas o
       where o.id = m.oferta_id and o.curriculo_id = p_curriculo and o.status = 'cancelada' and m.status = 'ativa'
      returning m.aluno_id, m.tipo
    )
    select aluno_id, count(*) filter (where tipo = 'obrigatoria')::integer as perdidas
      from canceladas group by aluno_id
  loop
    if v_aluno.perdidas > 0 then
      update public.matriculas set tipo = 'obrigatoria', promovida = true
       where id in (select m.id from public.matriculas m join public.ofertas o on o.id = m.oferta_id
                     where m.aluno_id = v_aluno.aluno_id and o.curriculo_id = p_curriculo
                       and m.status = 'ativa' and m.tipo = 'optativa'
                     order by m.id limit v_aluno.perdidas);
      get diagnostics v_qtd = row_count;
      v_promovidas := v_promovidas + v_qtd;
    end if;
  end loop;

  insert into public.notificacoes_cobranca (aluno_id, curriculo_id, tipo, total_creditos)
  select distinct m.aluno_id, p_curriculo, 'fechamento', 0
    from public.matriculas m join public.ofertas o on o.id = m.oferta_id
   where o.curriculo_id = p_curriculo;
  get diagnostics v_notificadas = row_count;

  return json_build_object(
    'ativas', (select count(*) from public.ofertas where curriculo_id = p_curriculo and status = 'ativa'),
    'canceladas', (select count(*) from public.ofertas where curriculo_id = p_curriculo and status = 'cancelada'),
    'promovidas', v_promovidas,
    'notificadas', v_notificadas
  );
end;
$$;

revoke execute on function public.encerrar_periodo(bigint) from public, anon;
grant execute on function public.papel_atual() to authenticated;
grant execute on function public.hoje() to authenticated;
grant execute on function public.vagas_ocupadas() to authenticated;
grant execute on function public.encerrar_periodo(bigint) to authenticated;
