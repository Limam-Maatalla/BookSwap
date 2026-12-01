const crypto = require('crypto');

const generateNumericOtp = (digits = 6) => {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return crypto.randomInt(min, max + 1).toString();
};

const hashToken = (value) => {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
};

module.exports = {
  generateNumericOtp,
  hashToken,
};
