/**
 * Standardized API response helpers
 */

const success = (res, data = null, message = 'Operacion exitosa', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const created = (res, data = null, message = 'Recurso creado exitosamente') => {
  return res.status(201).json({
    success: true,
    message,
    data,
  });
};

const paginated = (res, data, pagination, message = 'Consulta exitosa') => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
};

const error = (res, message = 'Error interno del servidor', statusCode = 500, errors = null) => {
  const response = {
    success: false,
    message,
  };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

const unauthorized = (res, message = 'No autenticado. Token invalido o expirado.') => {
  return res.status(401).json({ success: false, message });
};

const forbidden = (res, message = 'Acceso denegado. No tiene permisos para esta accion.') => {
  return res.status(403).json({ success: false, message });
};

const notFound = (res, message = 'Recurso no encontrado.') => {
  return res.status(404).json({ success: false, message });
};

const conflict = (res, message = 'El recurso ya existe.') => {
  return res.status(409).json({ success: false, message });
};

const unprocessable = (res, message = 'Datos invalidos.', errors = null) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  return res.status(422).json(response);
};

const tooManyRequests = (res, message = 'Demasiadas solicitudes. Intente mas tarde.') => {
  return res.status(429).json({ success: false, message });
};

module.exports = {
  success,
  created,
  paginated,
  error,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  unprocessable,
  tooManyRequests,
};
