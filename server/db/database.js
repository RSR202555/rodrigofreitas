import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.resolve(dbDir, 'database.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency and performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'aluno', -- 'gestor' | 'aluno'
      phone TEXT,
      cpf TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      cpf TEXT,
      status TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
      access_active INTEGER NOT NULL DEFAULT 1,
      access_token TEXT UNIQUE,
      mfitt_link TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'paid' | 'failed' | 'refunded'
      mp_preference_id TEXT,
      mp_payment_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT REFERENCES orders(id) ON DELETE CASCADE,
      student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
      mp_payment_id TEXT UNIQUE,
      payment_method TEXT,
      status TEXT NOT NULL, -- 'approved' | 'pending' | 'rejected' | 'refunded'
      amount REAL NOT NULL,
      raw_data TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS anamneses (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'aguardando', -- 'aguardando' | 'em_andamento' | 'enviada' | 'em_analise'
      current_step INTEGER NOT NULL DEFAULT 1,
      started_at TEXT,
      submitted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS anamnesis_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_key TEXT UNIQUE NOT NULL,
      question_number TEXT,
      question_text TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL DEFAULT 'text', -- 'text' | 'textarea' | 'radio' | 'select' | 'scale' | 'number'
      options TEXT, -- JSON string array of options
      step INTEGER NOT NULL DEFAULT 1,
      order_index INTEGER NOT NULL DEFAULT 0,
      required INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS anamnesis_answers (
      id TEXT PRIMARY KEY,
      anamnesis_id TEXT NOT NULL REFERENCES anamneses(id) ON DELETE CASCADE,
      question_key TEXT NOT NULL,
      question_text TEXT NOT NULL,
      answer_value TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(anamnesis_id, question_key)
    );

    CREATE TABLE IF NOT EXISTS protocols (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      orientations TEXT,
      recommendations TEXT,
      start_date TEXT,
      end_date TEXT,
      complement_files TEXT,
      status TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'published' | 'archived'
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      read INTEGER NOT NULL DEFAULT 0,
      metadata TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      target_type TEXT,
      target_id TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_students_email ON students(email);
    CREATE INDEX IF NOT EXISTS idx_students_token ON students(access_token);
    CREATE INDEX IF NOT EXISTS idx_orders_student ON orders(student_id);
    CREATE INDEX IF NOT EXISTS idx_anamnesis_student ON anamneses(student_id);
    CREATE INDEX IF NOT EXISTS idx_protocols_student ON protocols(student_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
  `);

  seedDefaultData();
}

/**
 * Inserts default admin user and official questions from Rodrigo Freitas' Anamnese
 */
function seedDefaultData() {
  const adminEmail = process.env.ADMIN_EMAIL || 'rodrigo@aliviador.com.br';
  const adminName = process.env.ADMIN_NAME || 'Rodrigo Freitas';
  const adminPass = process.env.ADMIN_INITIAL_PASSWORD || 'admin123';

  const existingAdmin = db.prepare('SELECT id FROM profiles WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(adminPass, salt);
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO profiles (id, name, email, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'gestor', ?, ?)
    `).run('admin-rodrigo', adminName, adminEmail, hash, now, now);
    console.log(`[SEED] Admin inicial cadastrado: ${adminEmail} / ${adminPass}`);
  }

  // Seed official Anamnese questions from Rodrigo Freitas' document
  const questionCount = db.prepare('SELECT COUNT(*) as count FROM anamnesis_questions').get().count;
  if (questionCount === 0) {
    const officialQuestions = [
      // ETAPA 1: Dados Pessoais & Objetivos
      {
        question_key: 'nome_completo',
        question_number: 'CABECALHO',
        question_text: 'Nome Completo',
        description: 'Seu nome completo para cadastro e identificação',
        type: 'text',
        step: 1,
        order_index: 1,
        required: 1,
      },
      {
        question_key: 'email',
        question_number: 'CABECALHO',
        question_text: 'E-mail',
        description: 'E-mail utilizado na contratação',
        type: 'text',
        step: 1,
        order_index: 2,
        required: 1,
      },
      {
        question_key: 'data_nascimento',
        question_number: 'CABECALHO',
        question_text: 'Data de Nascimento',
        description: 'Informe sua data de nascimento',
        type: 'date',
        step: 1,
        order_index: 3,
        required: 1,
      },
      {
        question_key: 'sexo',
        question_number: 'CABECALHO',
        question_text: 'Sexo',
        description: 'Selecione seu sexo biológico',
        type: 'radio',
        options: JSON.stringify(['Feminino', 'Masculino', 'Prefiro não informar']),
        step: 1,
        order_index: 4,
        required: 1,
      },
      {
        question_key: 'q1_objetivo',
        question_number: '1',
        question_text: '1. Qual o seu objetivo?',
        description: 'Ex: alívio de dor crônica, fortalecimento, ganho de mobilidade, postura, emagrecimento, qualidade de vida.',
        type: 'textarea',
        step: 1,
        order_index: 5,
        required: 1,
      },

      // ETAPA 2: Saúde, Medicamentos & Histórico Médico
      {
        question_key: 'q2_doenca',
        question_number: '2',
        question_text: '2. Possui alguma doença?',
        description: 'Hipertensão, diabetes, hérnia de disco, cardiopatia, fibromialgia, etc. (Caso não possua, digite "Não")',
        type: 'textarea',
        step: 2,
        order_index: 6,
        required: 1,
      },
      {
        question_key: 'q3_medicamento',
        question_number: '3',
        question_text: '3. Faz uso de medicamento?',
        description: 'Informe se toma algum remédio de uso contínuo ou frequente e quais são.',
        type: 'textarea',
        step: 2,
        order_index: 7,
        required: 1,
      },
      {
        question_key: 'q4_restricao_medica',
        question_number: '4',
        question_text: '4. Tem alguma restrição médica?',
        description: 'Alguma orientação médica proibindo certos exercícios, pesos ou movimentos.',
        type: 'textarea',
        step: 2,
        order_index: 8,
        required: 1,
      },
      {
        question_key: 'q5_cirurgia',
        question_number: '5',
        question_text: '5. Já fez alguma cirurgia? Qual?',
        description: 'Descreva quais cirurgias já realizou e há quanto tempo.',
        type: 'textarea',
        step: 2,
        order_index: 9,
        required: 1,
      },

      // ETAPA 3: Atividade Física & Sedentarismo
      {
        question_key: 'q_sedentario',
        question_number: 'EXTRA',
        question_text: 'Está sedentário (a)? Se sim, há quanto tempo?',
        description: 'Ex: Não estou sedentário / Sim, há 6 meses / Sim, há mais de 2 anos.',
        type: 'textarea',
        step: 3,
        order_index: 10,
        required: 1,
      },
      {
        question_key: 'q6_pratica_atividade',
        question_number: '6',
        question_text: '6. Já praticou ou pratica algum tipo de atividade física? Qual?',
        description: 'Musculação, caminhada, pilates, natação, corrida, etc.',
        type: 'textarea',
        step: 3,
        order_index: 11,
        required: 1,
      },
      {
        question_key: 'q7_dias_semana',
        question_number: '7',
        question_text: '7. Em média, quantos dias por semana você pratica atividade física moderada a intensa (ex. caminhada rápida)?',
        description: 'Informe o número de dias por semana (ex: 0, 1, 2, 3, 4, 5, etc.)',
        type: 'number',
        step: 3,
        order_index: 12,
        required: 1,
      },
      {
        question_key: 'q8_minutos_atividade',
        question_number: '8',
        question_text: '8. Em média, quantos minutos de atividade física você pratica neste nível?',
        description: 'Informe a quantidade média em minutos (ex: 30, 45, 60 minutos)',
        type: 'number',
        step: 3,
        order_index: 13,
        required: 1,
      },

      // ETAPA 4: Dores Articulares, Lesões & Sintomas
      {
        question_key: 'q8_dor_articulacao',
        question_number: '8',
        question_text: '8. Atualmente sente algum tipo de dor na articulação? Qual o nível da dor?',
        description: '0-3 leve (incomoda, mas não atrapalha) | 4-7 moderada (incomoda e limita alguns movimentos) | 8-10 severa (insuportável). Detalhe onde sente e a intensidade.',
        type: 'textarea',
        step: 4,
        order_index: 14,
        required: 1,
      },
      {
        question_key: 'q9_lesao',
        question_number: '9',
        question_text: '9. Já sofreu algum tipo de lesão? Ficou com restrição de movimento? Especifique.',
        description: 'Lesão em ombro, joelho, coluna, quadril, tornozelo, etc.',
        type: 'textarea',
        step: 4,
        order_index: 15,
        required: 1,
      },
      {
        question_key: 'q10_dor_muscular_tardia',
        question_number: '10',
        question_text: '10. Sente dor muscular tardia? Especifique.',
        description: 'Como seu corpo reage após esforços físicos? Sente dores intensas nos dias seguintes?',
        type: 'textarea',
        step: 4,
        order_index: 16,
        required: 1,
      },
      {
        question_key: 'q11_movimento_incomodo',
        question_number: '11',
        question_text: '11. Existe algum movimento que causa incômodo ou dor?',
        description: 'Ex: agachar, levantar os braços acima da cabeça, ficar muito tempo em pé, inclinar o tronco.',
        type: 'textarea',
        step: 4,
        order_index: 17,
        required: 1,
      },

      // ETAPA 5: Rotina, Estresse, Sono & Trabalho
      {
        question_key: 'q12_tempo_sentada',
        question_number: '12',
        question_text: '12. Maior parte do tempo sentada, com poucos movimentos.',
        description: 'Como é seu dia a dia em relação à postura e movimentação? Fica muitas horas na mesma posição?',
        type: 'textarea',
        step: 5,
        order_index: 18,
        required: 1,
      },
      {
        question_key: 'q13_estresse',
        question_number: '13',
        question_text: '13. Considera-se uma pessoa estressada? Se SIM, qual período do dia sente um nível maior de estresse?',
        description: 'Manhã, tarde, noite, ou contínuo?',
        type: 'textarea',
        step: 5,
        order_index: 19,
        required: 1,
      },
      {
        question_key: 'q14_sono',
        question_number: '14',
        question_text: '14. Quantas horas em média tem de sono? Horas que vai dormir e hora que acorda?',
        description: 'Ex: 7 horas por noite. Durmo às 23h e acordo às 06h.',
        type: 'textarea',
        step: 5,
        order_index: 20,
        required: 1,
      },
      {
        question_key: 'q15_profissao_rotina',
        question_number: '15',
        question_text: '15. Qual a sua profissão? Relate sua rotina de trabalho, por exemplo:',
        description: 'Descreva sua ocupação, carga horária e se exige ficar sentado, carregar peso ou esforço repetitivo.',
        type: 'textarea',
        step: 5,
        order_index: 21,
        required: 1,
      },
    ];

    const insertStmt = db.prepare(`
      INSERT INTO anamnesis_questions (question_key, question_number, question_text, description, type, options, step, order_index, required)
      VALUES (@question_key, @question_number, @question_text, @description, @type, @options, @step, @order_index, @required)
    `);

    const insertMany = db.transaction((questions) => {
      for (const q of questions) {
        insertStmt.run({
          question_key: q.question_key,
          question_number: q.question_number,
          question_text: q.question_text,
          description: q.description || '',
          type: q.type,
          options: q.options || null,
          step: q.step,
          order_index: q.order_index,
          required: q.required ?? 1,
        });
      }
    });

    insertMany(officialQuestions);
    console.log(`[SEED] Perguntas oficiais da Anamnese de Rodrigo Freitas cadastradas com sucesso (${officialQuestions.length} perguntas).`);
  }
}

export default db;
