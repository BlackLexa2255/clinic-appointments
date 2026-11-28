const rateLimit = require('express-rate-limit');

// Ограничение числа запросов с одного IP-адреса за 15 минут; в автотестах отключено
function limiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: { error: 'Слишком много запросов, попробуйте позже' }
  });
}

// Все запросы к API – 300; вход и регистрация – 20 (защита от перебора паролей)
module.exports = { apiLimiter: limiter(300), authLimiter: limiter(20) };
