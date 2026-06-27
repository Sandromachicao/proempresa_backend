const clienteRepository = require('../repositories/clienteRepository');
const { success, created, notFound, conflict, paginated } = require('../utils/response');
const { buildPaginationMeta } = require('../utils/helpers');
const { audit } = require('../middlewares/auditLogger');

const getAll = async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const { data, total } = await clienteRepository.findAll({ q, page, limit });
    return paginated(res, data, buildPaginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const cliente = await clienteRepository.findById(req.params.id);
    if (!cliente) return notFound(res, 'Cliente no encontrado.');
    return success(res, cliente);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const { dni, email } = req.body;

    const [byDni, byEmail] = await Promise.all([
      clienteRepository.findByDni(dni),
      clienteRepository.findByEmail(email),
    ]);

    if (byDni || byEmail) return conflict(res, 'Ya existe un cliente con ese DNI o correo.');

    const cliente = await clienteRepository.create(req.body);
    await audit({ usuario_id: req.user.id, accion: 'CREAR_CLIENTE', entidad: 'clientes', entidad_id: cliente.id });
    return created(res, cliente, 'Cliente creado exitosamente.');
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const cliente = await clienteRepository.findById(req.params.id);
    if (!cliente) return notFound(res, 'Cliente no encontrado.');
    const updated = await clienteRepository.update(req.params.id, req.body);
    await audit({ usuario_id: req.user.id, accion: 'ACTUALIZAR_CLIENTE', entidad: 'clientes', entidad_id: req.params.id });
    return success(res, updated, 'Cliente actualizado.');
  } catch (err) { next(err); }
};

const block = async (req, res, next) => {
  try {
    const { motivo } = req.body;
    const cliente = await clienteRepository.findById(req.params.id);
    if (!cliente) return notFound(res, 'Cliente no encontrado.');
    const updated = await clienteRepository.block(req.params.id, motivo);
    await audit({ usuario_id: req.user.id, accion: 'BLOQUEAR_CLIENTE', entidad: 'clientes', entidad_id: req.params.id, detalle: motivo });
    return success(res, updated, 'Cliente bloqueado.');
  } catch (err) { next(err); }
};

const unblock = async (req, res, next) => {
  try {
    const cliente = await clienteRepository.findById(req.params.id);
    if (!cliente) return notFound(res, 'Cliente no encontrado.');
    const updated = await clienteRepository.unblock(req.params.id);
    await audit({ usuario_id: req.user.id, accion: 'DESBLOQUEAR_CLIENTE', entidad: 'clientes', entidad_id: req.params.id });
    return success(res, updated, 'Cliente desbloqueado.');
  } catch (err) { next(err); }
};

const getMyProfile = async (req, res, next) => {
  try {
    if (!req.user.cliente_id) return notFound(res, 'Perfil de cliente no encontrado.');
    const cliente = await clienteRepository.findById(req.user.cliente_id);
    if (!cliente) return notFound(res, 'Cliente no encontrado.');
    return success(res, cliente);
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, block, unblock, getMyProfile };
