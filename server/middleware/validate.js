// Сообщения Joi на русском языке; {#label} – название поля, заданное в схеме через label()
const messages = {
  'any.required': 'Не заполнено поле «{#label}»',
  'string.empty': 'Не заполнено поле «{#label}»',
  'string.base': 'Неверный тип поля «{#label}»',
  'number.base': 'Неверный тип поля «{#label}»',
  'string.min': 'Поле «{#label}»: не меньше {#limit} символов',
  'string.max': 'Поле «{#label}»: не больше {#limit} символов',
  'string.email': 'Некорректный email',
  'string.pattern.base': 'Неверный формат поля «{#label}»',
  'string.pattern.name': 'Поле «{#label}» должно содержать {#name}',
  'number.integer': 'Недопустимое значение поля «{#label}»',
  'number.positive': 'Недопустимое значение поля «{#label}»',
  'any.only': 'Недопустимое значение поля «{#label}»',
  'any.invalid': 'Недопустимое значение поля «{#label}»'
};

// Проверка тела запроса, параметров маршрута или строки запроса по схеме Joi.
// stripUnknown удаляет поля, которых нет в схеме, – защита от подмены роли и других лишних полей
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source] ?? {}, {
      stripUnknown: true,
      messages,
      errors: { wrap: { label: false } }
    });
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    // В Express 5 объект req.query доступен только для чтения, поэтому он не перезаписывается
    if (source !== 'query') {
      req[source] = value;
    }
    next();
  };
}

module.exports = { validate };
