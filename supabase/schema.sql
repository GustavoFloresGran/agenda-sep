-- =====================================================================
-- Sistema SEP · schema para o Supabase (Postgres)
-- Rodar no SQL Editor do projeto Supabase quando sair da fase de testes.
-- Permissões (RLS):
--   * Secretária: acesso total.
--   * Leitura: só consulta.
--   * Aluno (login Google institucional): o próprio cadastro e os seus pacientes.
--   * Público (sem login): só envia a inscrição pela função inscrever_paciente.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Configuração e listas ----------
create table config (
  id int primary key default 1 check (id = 1),
  rt_nome text, rt_email text, email_sep text, whatsapp_sep text,
  limite_pacientes_aluno int not null default 3,
  horas_resposta int not null default 24
);
insert into config (rt_nome, email_sep, whatsapp_sep) values ('Responsável Técnico', 'sep@gran.com', '(41) 99114-8905');

create table abordagens (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  descricao text,
  ativa boolean not null default true
);

create table categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  abordagens uuid[] not null default '{}',   -- ordem importa: a 1ª é a ligação principal
  triagem boolean not null default false,
  observacao text,
  ordem int not null default 0
);

create table salas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text not null check (tipo in ('comum', 'espelho', 'infantil'))
);

-- ---------- Pessoas ----------
create table supervisores (
  id uuid primary key default gen_random_uuid(),
  nome text not null, email text not null, telefone text, crp text not null,
  abordagens uuid[] not null default '{}',
  ativo boolean not null default true,
  docs jsonb not null default '[]'
);

create table alunos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null unique,             -- e-mail institucional usado no login Google
  telefone text,
  periodo int not null check (periodo in (9, 10)),
  supervisor_id uuid not null references supervisores(id),
  abordagem_id uuid references abordagens(id),
  disponibilidade text[] not null default '{}',   -- "dia-hora", ex.: "2-18"
  demandas_atende uuid[] not null default '{}',
  demandas_nao_atende uuid[] not null default '{}',
  status text not null default 'ativo' check (status in ('ativo', 'desabilitado')),
  docs jsonb not null default '[]'
);

create table usuarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null unique,
  papel text not null check (papel in ('secretaria', 'aluno', 'leitura')),
  aluno_id uuid references alunos(id),
  ativo boolean not null default true
);

create table pacientes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  entrada_fila timestamptz not null default now(),
  nome text not null, nascimento date not null, telefone text not null, email text,
  genero text, renda text,
  emerg_nome text not null, emerg_tel text not null check (emerg_tel <> telefone),
  categorias uuid[] not null default '{}', motivo text,
  atend_psico boolean, acomp_psiq boolean,
  diagnostico text, medicamento text, encaminhamento text,
  disponibilidade text[] not null default '{}',
  responsavel text,
  urgencia text not null default 'media' check (urgencia in ('baixa', 'media', 'alta')),
  aluno_gran jsonb,
  foto_path text,                           -- arquivo no Storage (bucket privado "fotos")
  abordagem_id uuid references abordagens(id),
  abordagem_manual boolean not null default false,
  status text not null default 'fila' check (status in ('fila', 'aguardando', 'atendimento', 'desabilitado', 'encerrado')),
  docs jsonb not null default '[]',
  origem_form text unique                   -- resposta do Google Forms (carimbo + telefone), evita importar duas vezes
);

-- ---------- Atendimento ----------
create table vinculos (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references pacientes(id),
  aluno_id uuid not null references alunos(id),
  supervisor_id uuid not null references supervisores(id),
  slot text not null, sala_id uuid not null references salas(id),
  status text not null check (status in ('aguardando', 'ativo', 'encerrado', 'recusado')),
  proposto_em timestamptz not null default now(),
  confirmado_em timestamptz, inicio date, fim date, motivo_fim text,
  primeira_data date not null
);
-- Um aluno e uma sala não podem ter dois atendimentos abertos no mesmo horário.
create unique index vinculo_aluno_slot on vinculos (aluno_id, slot) where status in ('aguardando', 'ativo');
create unique index vinculo_sala_slot on vinculos (sala_id, slot) where status in ('aguardando', 'ativo');

create table sessoes (
  id uuid primary key default gen_random_uuid(),
  vinculo_id uuid not null references vinculos(id) on delete cascade,
  data date not null, hora int not null check (hora between 17 and 20),
  sala_id uuid not null references salas(id),
  numero int not null,
  status text not null default 'agendada' check (status in ('agendada', 'confirmada', 'cancelada', 'realizada', 'falta_paciente', 'falta_aluno')),
  justificada boolean, obs text, lembrete_enviado boolean not null default false,
  unique (vinculo_id, data)
);

create table casos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null, paciente_id uuid references pacientes(id), aluno_id uuid references alunos(id), vinculo_id uuid references vinculos(id),
  aberto_em timestamptz not null default now(), descricao text not null,
  status text not null default 'aberto' check (status in ('aberto', 'resolvido')),
  decisao text, resolvido_em timestamptz
);

create table mensagens (
  id uuid primary key default gen_random_uuid(),
  em timestamptz not null default now(),
  canal text not null check (canal in ('whatsapp', 'email')),
  para text not null, nome_para text, assunto text, texto text not null,
  enviada boolean not null default false
);

create table logs (
  id bigserial primary key,
  em timestamptz not null default now(),
  usuario text not null, acao text not null, alvo text
);

-- =====================================================================
-- Permissões
-- =====================================================================
create or replace function meu_papel() returns text language sql stable security definer set search_path = public as $$
  select papel from usuarios where lower(email) = lower(auth.jwt() ->> 'email') and ativo
$$;
create or replace function meu_aluno() returns uuid language sql stable security definer set search_path = public as $$
  select aluno_id from usuarios where lower(email) = lower(auth.jwt() ->> 'email') and ativo and papel = 'aluno'
$$;

do $$
declare t text;
begin
  foreach t in array array['config','abordagens','categorias','salas','supervisores','alunos','usuarios','pacientes','vinculos','sessoes','casos','mensagens','logs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy secretaria_tudo on %I for all using (meu_papel() = ''secretaria'') with check (meu_papel() = ''secretaria'')', t);
    execute format('create policy leitura_ve on %I for select using (meu_papel() = ''leitura'')', t);
  end loop;
end $$;

-- Listas que o formulário público e o aluno precisam ler
create policy publico_categorias on categorias for select using (true);
create policy aluno_abordagens on abordagens for select using (meu_papel() = 'aluno');
create policy aluno_salas on salas for select using (meu_papel() = 'aluno');
create policy aluno_supervisores on supervisores for select using (meu_papel() = 'aluno');

-- Aluno: vê e edita só o próprio cadastro (disponibilidade, demandas, abordagem, telefone)
create policy aluno_ve_si on alunos for select using (id = meu_aluno());
create policy aluno_edita_si on alunos for update using (id = meu_aluno()) with check (id = meu_aluno() and status = 'ativo');

-- Aluno: vê seus vínculos e sessões
create policy aluno_vinculos on vinculos for select using (aluno_id = meu_aluno());
create policy aluno_sessoes on sessoes for select using (exists (select 1 from vinculos v where v.id = vinculo_id and v.aluno_id = meu_aluno()));

-- Aluno: dados resumidos dos seus pacientes (sem renda nem dados de saúde) por uma view
create or replace view pacientes_do_aluno with (security_invoker = false) as
  select p.id, p.nome, p.nascimento, p.responsavel, p.status, p.foto_path, v.id as vinculo_id
  from pacientes p join vinculos v on v.paciente_id = p.id
  where v.aluno_id = meu_aluno();
grant select on pacientes_do_aluno to authenticated;

-- Público: inscrição sem login, sem poder ler nada de volta
create or replace function inscrever_paciente(dados jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare novo uuid; triagem boolean;
begin
  select bool_or(c.triagem) into triagem from categorias c where c.id = any (array(select jsonb_array_elements_text(dados->'categorias'))::uuid[]);
  insert into pacientes (nome, nascimento, telefone, email, genero, renda, emerg_nome, emerg_tel, categorias, motivo,
    atend_psico, acomp_psiq, diagnostico, medicamento, encaminhamento, disponibilidade, responsavel, urgencia, aluno_gran, foto_path)
  values (dados->>'nome', (dados->>'nascimento')::date, dados->>'telefone', dados->>'email', dados->>'genero', dados->>'renda',
    dados->>'emergNome', dados->>'emergTel',
    array(select jsonb_array_elements_text(dados->'categorias'))::uuid[], dados->>'motivo',
    (dados->>'atendPsico')::boolean, (dados->>'acompPsiq')::boolean, dados->>'diagnostico', dados->>'medicamento', dados->>'encaminhamento',
    array(select jsonb_array_elements_text(dados->'disponibilidade')), dados->>'responsavel',
    case when coalesce(triagem, false) then 'alta' else coalesce(dados->>'urgencia', 'media') end,
    dados->'alunoGran', dados->>'fotoPath')
  returning id into novo;
  if coalesce(triagem, false) then
    insert into casos (tipo, paciente_id, descricao) values ('triagem', novo, 'Inscrição marcou categoria de risco. Avaliar encaminhamento (POP 9.2).');
  end if;
  insert into logs (usuario, acao, alvo) values ('Página pública', 'Inscrição pela página pública', dados->>'nome');
  return novo;
end $$;
-- Se a inscrição for só pelo Google Forms (decisão de 02/12/2026, em teste), apague a linha abaixo:
-- assim nenhuma parte do banco aceita acesso sem login.
grant execute on function inscrever_paciente(jsonb) to anon;
