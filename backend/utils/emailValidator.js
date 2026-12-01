const dns = require('dns').promises;

const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  'guerrillamail.com',
  'mailinator.com',
  'tempmail.com',
  'throwaway.email',
  'yopmail.com',
  'getnada.com',
  'sharklasers.com',
  'trashmail.com',
  'dispostable.com',
  'fakeinbox.com',
]);

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const validateEmailSyntax = (email) => {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) return false;
  const [local, domain] = trimmed.split('@');
  if (!local || !domain || local.length > 64) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
  return true;
};

const isRealEmailDomain = async (email) => {
  const normalized = String(email || '').trim().toLowerCase();
  if (!validateEmailSyntax(normalized)) {
    return { valid: false, reason: 'صيغة البريد الإلكتروني غير صحيحة' };
  }

  const domain = normalized.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { valid: false, reason: 'لا يُسمح باستخدام عناوين البريد المؤقتة' };
  }

  try {
    const mxRecords = await dns.resolveMx(domain);
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      return { valid: true, reason: null };
    }
  } catch (err) {
    if (err && (err.code === 'ENOTFOUND' || err.code === 'ENODATA')) {
      // Check A record fallback below
    } else {
      // Network/DNS timeout or local offline resolution issue: allow valid syntax
      return { valid: true, reason: null };
    }
  }

  try {
    const aRecords = await dns.resolve4(domain);
    if (Array.isArray(aRecords) && aRecords.length > 0) {
      return { valid: true, reason: null };
    }
  } catch (err) {
    if (err && (err.code === 'ENOTFOUND' || err.code === 'ENODATA')) {
      return { valid: false, reason: 'البريد الإلكتروني غير حقيقي أو النطاق غير موجود' };
    }
    return { valid: true, reason: null };
  }

  return { valid: false, reason: 'البريد الإلكتروني غير حقيقي أو النطاق غير موجود' };
};

module.exports = {
  validateEmailSyntax,
  isRealEmailDomain,
};
