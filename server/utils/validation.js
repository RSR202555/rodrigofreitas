const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ALLOWED_STUDENT_STATUSES = new Set([
  'AGUARDANDO_PAGAMENTO',
  'PAGAMENTO_APROVADO',
  'AGUARDANDO_ANAMNESE',
  'ANAMNESE_EM_ANDAMENTO',
  'ANAMNESE_ENVIADA',
  'AGUARDANDO_ELABORACAO_PROTOCOLO',
  'PROTOCOLO_EM_ELABORACAO',
  'PROTOCOLO_PUBLICADO',
  'CONSULTORIA_ATIVA',
  'CONSULTORIA_ENCERRADA',
]);

export const ALLOWED_ANAMNESIS_STATUSES = new Set([
  'aguardando',
  'em_andamento',
  'enviada',
  'em_analise',
]);

export const ALLOWED_PROTOCOL_STATUSES = new Set([
  'draft',
  'published',
  'archived',
]);

/**
 * Validates basic email syntax and length to prevent malformed queries.
 */
export function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email.trim());
}

/**
 * Validates UUID v4/standard format.
 */
export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Validates that an external link uses http or https scheme.
 */
export function isValidHttpUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Masks an email address for safe public display (e.g. ro***@gmail.com).
 */
export function maskEmail(email) {
  if (typeof email !== 'string' || !email.includes('@')) return '';
  const [local, domain] = email.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}
