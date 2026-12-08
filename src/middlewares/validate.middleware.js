// validate(schema, source) devuelve un middleware que valida una parte del pedido (por defecto el body).
// Es genérico: sirve para cualquier schema y para body, params o query.
export const validate = (schema, source = 'body') => (req, res, next) => {
  // "?? {}" cubre el caso de un pedido sin body (en Express 5, req.body queda undefined)
  const result = schema.safeParse(req[source] ?? {});

  if (!result.success) {
    // Juntamos los mensajes de todos los campos inválidos en un solo texto claro
    const messages = result.error.issues.map((issue) => issue.message);
    return res.status(400).json({ error: `Datos inválidos: ${messages.join('; ')}` });
  }

  // Para el body, dejamos los datos ya validados y limpios: sin campos desconocidos (id, _id...)
  if (source === 'body') req.body = result.data;

  next(); // todo bien: sigue hacia el controller
};