-- ==============================================================================
-- PLATAFORMA DE CONSULTORIA FITNESS ALIVIA DOR • RODRIGO FREITAS
-- SCHEMA COMPLETO PARA SUPABASE (POSTGRESQL + ROW LEVEL SECURITY + TRIGGERS)
-- ==============================================================================

-- 1. Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. TABELA DE PERFIS (PROFILES) - Vinculada ao Supabase Auth (auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'aluno' CHECK (role IN ('gestor', 'aluno')),
    phone TEXT,
    cpf TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Função auxiliar de segurança para verificar se o usuário autenticado é Gestor
CREATE OR REPLACE FUNCTION public.is_gestor()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'gestor'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 3. TABELA DE ALUNOS (STUDENTS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    cpf TEXT,
    status TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO' CHECK (
        status IN (
            'AGUARDANDO_PAGAMENTO',
            'PAGAMENTO_APROVADO',
            'AGUARDANDO_ANAMNESE',
            'ANAMNESE_EM_ANDAMENTO',
            'ANAMNESE_ENVIADA',
            'AGUARDANDO_ELABORACAO_PROTOCOLO',
            'PROTOCOLO_EM_ELABORACAO',
            'PROTOCOLO_PUBLICADO',
            'CONSULTORIA_ATIVA',
            'CONSULTORIA_ENCERRADA'
        )
    ),
    access_active BOOLEAN NOT NULL DEFAULT true,
    access_token TEXT UNIQUE,
    mfitt_link TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 4. TABELA DE PEDIDOS (ORDERS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    amount NUMERIC(10,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
    mp_preference_id TEXT,
    mp_payment_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 5. TABELA DE PAGAMENTOS (PAYMENTS - MERCADO PAGO)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    mp_payment_id TEXT UNIQUE,
    payment_method TEXT,
    status TEXT NOT NULL,
    amount NUMERIC(10,2) NOT NULL,
    raw_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 6. TABELA DE ANAMNESES E PERGUNTAS OFICIAIS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.anamnesis_questions (
    id SERIAL PRIMARY KEY,
    question_key TEXT UNIQUE NOT NULL,
    question_number TEXT,
    question_text TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL DEFAULT 'text',
    options JSONB,
    step INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL DEFAULT 0,
    required BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.anamneses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'aguardando' CHECK (status IN ('aguardando', 'em_andamento', 'enviada', 'em_analise')),
    current_step INTEGER NOT NULL DEFAULT 1,
    started_at TIMESTAMPTZ,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.anamnesis_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    anamnesis_id UUID NOT NULL REFERENCES public.anamneses(id) ON DELETE CASCADE,
    question_key TEXT NOT NULL,
    question_text TEXT NOT NULL,
    answer_value TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(anamnesis_id, question_key)
);

-- ==============================================================================
-- 7. TABELA DE PROTOCOLOS (COM LINK EXTERNO DO MFITT)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.protocols (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    orientations TEXT,
    recommendations TEXT,
    start_date DATE,
    end_date DATE,
    complement_files TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 8. TABELA DE NOTIFICAÇÕES E AUDITORIA
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    read BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id TEXT,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 9. ÍNDICES DE PERFORMANCE
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_students_email ON public.students(email);
CREATE INDEX IF NOT EXISTS idx_students_user_id ON public.students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_token ON public.students(access_token);
CREATE INDEX IF NOT EXISTS idx_orders_student ON public.orders(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_anamneses_student ON public.anamneses(student_id);
CREATE INDEX IF NOT EXISTS idx_anamnesis_answers ON public.anamnesis_answers(anamnesis_id);
CREATE INDEX IF NOT EXISTS idx_protocols_student ON public.protocols(student_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);

-- ==============================================================================
-- 10. TRIGGER PARA CRIAR PERFIL AUTOMATICAMENTE NO CADASTRO DO SUPABASE AUTH
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, role, phone)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'role', 'aluno'),
        NEW.raw_user_meta_data->>'phone'
    )
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email;

    -- Conectar automaticamente ao registro de estudante caso o e-mail coincida
    UPDATE public.students
    SET user_id = NEW.id, updated_at = now()
    WHERE email = NEW.email;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 11. ROW LEVEL SECURITY (RLS) - SEGURANÇA TOTAL POR PERFIL
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamnesis_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamneses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamnesis_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protocols ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS: Perguntas da Anamnese (Leitura pública / Gestor edita)
CREATE POLICY "Perguntas visíveis para todos" 
    ON public.anamnesis_questions FOR SELECT 
    USING (true);

CREATE POLICY "Apenas gestor gerencia perguntas" 
    ON public.anamnesis_questions FOR ALL 
    TO authenticated 
    USING (public.is_gestor());

-- POLÍTICAS: Profiles
CREATE POLICY "Usuário visualiza próprio perfil" 
    ON public.profiles FOR SELECT 
    TO authenticated 
    USING (id = auth.uid() OR public.is_gestor());

CREATE POLICY "Usuário edita próprio perfil" 
    ON public.profiles FOR UPDATE 
    TO authenticated 
    USING (id = auth.uid() OR public.is_gestor());

-- POLÍTICAS: Students
CREATE POLICY "Aluno visualiza seus dados ou Gestor vê todos" 
    ON public.students FOR SELECT 
    TO authenticated 
    USING (user_id = auth.uid() OR public.is_gestor());

CREATE POLICY "Gestor gerencia alunos" 
    ON public.students FOR ALL 
    TO authenticated 
    USING (public.is_gestor());

-- POLÍTICAS: Protocols
CREATE POLICY "Aluno visualiza apenas protocolos publicados ou Gestor vê todos" 
    ON public.protocols FOR SELECT 
    TO authenticated 
    USING (
        (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()) AND status = 'published')
        OR public.is_gestor()
    );

CREATE POLICY "Gestor gerencia protocolos" 
    ON public.protocols FOR ALL 
    TO authenticated 
    USING (public.is_gestor());

-- POLÍTICAS: Anamneses e Respostas
CREATE POLICY "Aluno visualiza sua anamnese ou Gestor vê todos" 
    ON public.anamneses FOR SELECT 
    TO authenticated 
    USING (
        student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
        OR public.is_gestor()
    );

CREATE POLICY "Aluno edita sua anamnese ou Gestor atualiza" 
    ON public.anamneses FOR ALL 
    TO authenticated 
    USING (
        student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
        OR public.is_gestor()
    );

CREATE POLICY "Aluno ou Gestor gerenciam respostas da anamnese" 
    ON public.anamnesis_answers FOR ALL 
    TO authenticated 
    USING (
        anamnesis_id IN (
            SELECT id FROM public.anamneses 
            WHERE student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
        )
        OR public.is_gestor()
    );

-- POLÍTICAS: Notificações
CREATE POLICY "Usuário visualiza suas notificações" 
    ON public.notifications FOR SELECT 
    TO authenticated 
    USING (user_id = auth.uid() OR (user_id IS NULL AND public.is_gestor()));

CREATE POLICY "Usuário marca suas notificações" 
    ON public.notifications FOR UPDATE 
    TO authenticated 
    USING (user_id = auth.uid() OR (user_id IS NULL AND public.is_gestor()));

-- ==============================================================================
-- 12. SEED: CADASTRO DAS PERGUNTAS OFICIAIS DA ANAMNESE DE RODRIGO FREITAS
-- ==============================================================================
INSERT INTO public.anamnesis_questions (question_key, question_number, question_text, description, type, options, step, order_index, required)
VALUES
    -- ETAPA 1: Identificação & Objetivos
    ('nome_completo', 'CABECALHO', 'Nome Completo', 'Seu nome completo para cadastro e identificação', 'text', null, 1, 1, true),
    ('email', 'CABECALHO', 'E-mail', 'E-mail utilizado na contratação', 'text', null, 1, 2, true),
    ('data_nascimento', 'CABECALHO', 'Data de Nascimento', 'Informe sua data de nascimento', 'date', null, 1, 3, true),
    ('sexo', 'CABECALHO', 'Sexo', 'Selecione seu sexo biológico', 'radio', '["Feminino", "Masculino", "Prefiro não informar"]'::jsonb, 1, 4, true),
    ('q1_objetivo', '1', '1. Qual o seu objetivo?', 'Ex: alívio de dor crônica, fortalecimento, ganho de mobilidade, postura, emagrecimento, qualidade de vida.', 'textarea', null, 1, 5, true),

    -- ETAPA 2: Saúde, Medicamentos & Histórico Médico
    ('q2_doenca', '2', '2. Possui alguma doença?', 'Hipertensão, diabetes, hérnia de disco, cardiopatia, fibromialgia, etc. (Caso não possua, digite "Não")', 'textarea', null, 2, 6, true),
    ('q3_medicamento', '3', '3. Faz uso de medicamento?', 'Informe se toma algum remédio de uso contínuo ou frequente e quais são.', 'textarea', null, 2, 7, true),
    ('q4_restricao_medica', '4', '4. Tem alguma restrição médica?', 'Alguma orientação médica proibindo certos exercícios, pesos ou movimentos.', 'textarea', null, 2, 8, true),
    ('q5_cirurgia', '5', '5. Já fez alguma cirurgia? Qual?', 'Descreva quais cirurgias já realizou e há quanto tempo.', 'textarea', null, 2, 9, true),

    -- ETAPA 3: Atividade Física & Sedentarismo
    ('q_sedentario', 'EXTRA', 'Está sedentário (a)? Se sim, há quanto tempo?', 'Ex: Não estou sedentário / Sim, há 6 meses / Sim, há mais de 2 anos.', 'textarea', null, 3, 10, true),
    ('q6_pratica_atividade', '6', '6. Já praticou ou pratica algum tipo de atividade física? Qual?', 'Musculação, caminhada, pilates, natação, corrida, etc.', 'textarea', null, 3, 11, true),
    ('q7_dias_semana', '7', '7. Em média, quantos dias por semana você pratica atividade física moderada a intensa (ex. caminhada rápida)?', 'Informe o número de dias por semana (ex: 0, 1, 2, 3, 4, 5, etc.)', 'number', null, 3, 12, true),
    ('q8_minutos_atividade', '8', '8. Em média, quantos minutos de atividade física você pratica neste nível?', 'Informe a quantidade média em minutos (ex: 30, 45, 60 minutos)', 'number', null, 3, 13, true),

    -- ETAPA 4: Dores Articulares, Lesões & Sintomas
    ('q8_dor_articulacao', '8', '8. Atualmente sente algum tipo de dor na articulação? Qual o nível da dor?', '0-3 leve (incomoda, mas não atrapalha) | 4-7 moderada (incomoda e limita alguns movimentos) | 8-10 severa (insuportável). Detalhe onde sente e a intensidade.', 'textarea', null, 4, 14, true),
    ('q9_lesao', '9', '9. Já sofreu algum tipo de lesão? Ficou com restrição de movimento? Especifique.', 'Lesão em ombro, joelho, coluna, quadril, tornozelo, etc.', 'textarea', null, 4, 15, true),
    ('q10_dor_muscular_tardia', '10', '10. Sente dor muscular tardia? Especifique.', 'Como seu corpo reage após esforços físicos? Sente dores intensas nos dias seguintes?', 'textarea', null, 4, 16, true),
    ('q11_movimento_incomodo', '11', '11. Existe algum movimento que causa incômodo ou dor?', 'Ex: agachar, levantar os braços acima da cabeça, ficar muito tempo em pé, inclinar o tronco.', 'textarea', null, 4, 17, true),

    -- ETAPA 5: Rotina, Estresse, Sono & Trabalho
    ('q12_tempo_sentada', '12', '12. Maior parte do tempo sentada, com poucos movimentos.', 'Como é seu dia a dia em relação à postura e movimentação? Fica muitas horas na mesma posição?', 'textarea', null, 5, 18, true),
    ('q13_estresse', '13', '13. Considera-se uma pessoa estressada? Se SIM, qual período do dia sente um nível maior de estresse?', 'Manhã, tarde, noite, ou contínuo?', 'textarea', null, 5, 19, true),
    ('q14_sono', '14', '14. Quantas horas em média tem de sono? Horas que vai dormir e hora que acorda?', 'Ex: 7 horas por noite. Durmo às 23h e acordo às 06h.', 'textarea', null, 5, 20, true),
    ('q15_profissao_rotina', '15', '15. Qual a sua profissão? Relate sua rotina de trabalho, por exemplo:', 'Descreva sua ocupação, carga horária e se exige ficar sentado, carregar peso ou esforço repetitivo.', 'textarea', null, 5, 21, true)
ON CONFLICT (question_key) DO UPDATE SET
    question_text = EXCLUDED.question_text,
    description = EXCLUDED.description,
    step = EXCLUDED.step,
    order_index = EXCLUDED.order_index;

-- ==============================================================================
-- FIM DO SCRIPT DE MIGRAÇÃO SUPABASE
-- ==============================================================================
