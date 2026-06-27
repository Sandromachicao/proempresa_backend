-- ============================================================
-- PROEMPRESA - Script 03: Seed Roles y Permisos
-- ============================================================

\c bd_core_financiero

-- ---- ROLES ----
INSERT INTO roles (nombre, descripcion) VALUES
('CLIENTE',       'Cliente de Proempresa con acceso a Home Banking'),
('ASESOR',        'Asesor de negocios - aprueba creditos hasta S/ 10,000'),
('ADMINISTRADOR', 'Administrador del sistema con acceso total'),
('JEFE_REGIONAL', 'Jefe regional - aprueba creditos hasta S/ 30,000'),
('RIESGOS',       'Analista de riesgos - aprueba creditos hasta S/ 80,000'),
('COMITE',        'Comite de creditos - aprueba montos mayores a S/ 80,000'),
('GERENCIA',      'Gerencia con acceso a reportes ejecutivos'),
('COBRANZA',      'Equipo de cobranza y recuperaciones')
ON CONFLICT (nombre) DO NOTHING;

-- ---- PERMISOS ----
INSERT INTO permisos (codigo, descripcion, modulo) VALUES
-- HOME BANKING
('hb.dashboard.read',         'Ver dashboard Home Banking',        'HOME_BANKING'),
('hb.cuentas.read',           'Ver cuentas propias',               'HOME_BANKING'),
('hb.cuentas.depositar',      'Realizar depositos',                'HOME_BANKING'),
('hb.cuentas.retirar',        'Realizar retiros',                  'HOME_BANKING'),
('hb.cuentas.transferir',     'Realizar transferencias',           'HOME_BANKING'),
('hb.cuentas.estado_cuenta',  'Descargar estado de cuenta',        'HOME_BANKING'),
('hb.creditos.simular',       'Simular credito',                   'HOME_BANKING'),
('hb.creditos.solicitar',     'Solicitar credito',                 'HOME_BANKING'),
('hb.creditos.read',          'Ver creditos propios',              'HOME_BANKING'),
('hb.perfil.read',            'Ver perfil propio',                 'HOME_BANKING'),
('hb.perfil.update',          'Actualizar perfil propio',          'HOME_BANKING'),
-- CORE - CLIENTES
('core.clientes.read',        'Ver clientes en Core',              'CORE_BANCARIO'),
('core.clientes.create',      'Crear cliente en Core',             'CORE_BANCARIO'),
('core.clientes.update',      'Actualizar cliente en Core',        'CORE_BANCARIO'),
('core.clientes.block',       'Bloquear/desbloquear cliente',      'CORE_BANCARIO'),
-- CORE - CUENTAS
('core.cuentas.read',         'Ver todas las cuentas',             'CORE_BANCARIO'),
('core.cuentas.create',       'Abrir nueva cuenta',                'CORE_BANCARIO'),
('core.cuentas.operaciones',  'Realizar operaciones en cuenta',    'CORE_BANCARIO'),
-- CORE - CREDITOS
('core.creditos.read',        'Ver todas las solicitudes',         'CORE_BANCARIO'),
('core.creditos.evaluar',     'Evaluar solicitudes de credito',    'CORE_BANCARIO'),
('core.creditos.aprobar',     'Aprobar/rechazar solicitudes',      'CORE_BANCARIO'),
('core.creditos.desembolsar', 'Ejecutar desembolso de credito',    'CORE_BANCARIO'),
-- CORE - RECUPERACIONES
('core.recuperaciones.read',  'Ver cartera en mora',               'CORE_BANCARIO'),
('core.recuperaciones.gestionar', 'Registrar gestiones cobranza',  'CORE_BANCARIO'),
-- CORE - REPORTES
('core.reportes.read',        'Ver reportes ejecutivos',           'CORE_BANCARIO'),
('core.reportes.exportar',    'Exportar reportes',                 'CORE_BANCARIO'),
-- ADMIN
('admin.usuarios.read',       'Ver usuarios del sistema',          'ADMIN'),
('admin.usuarios.roles',      'Asignar/revocar roles',             'ADMIN'),
('admin.auditoria.read',      'Ver logs de auditoria',             'ADMIN'),
('admin.sistema.configurar',  'Configurar parametros del sistema', 'ADMIN')
ON CONFLICT (codigo) DO NOTHING;

-- ---- ASIGNACION ROLES <-> PERMISOS ----

-- CLIENTE
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'CLIENTE' AND p.codigo IN (
    'hb.dashboard.read','hb.cuentas.read','hb.cuentas.depositar',
    'hb.cuentas.retirar','hb.cuentas.transferir','hb.cuentas.estado_cuenta',
    'hb.creditos.simular','hb.creditos.solicitar','hb.creditos.read',
    'hb.perfil.read','hb.perfil.update'
) ON CONFLICT DO NOTHING;

-- ASESOR
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'ASESOR' AND p.codigo IN (
    'core.clientes.read','core.clientes.create','core.clientes.update',
    'core.cuentas.read','core.cuentas.create','core.cuentas.operaciones',
    'core.creditos.read','core.creditos.evaluar','core.creditos.aprobar',
    'core.creditos.desembolsar','hb.creditos.simular'
) ON CONFLICT DO NOTHING;

-- ADMINISTRADOR (all)
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'ADMINISTRADOR'
ON CONFLICT DO NOTHING;

-- JEFE_REGIONAL
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'JEFE_REGIONAL' AND p.codigo IN (
    'core.clientes.read','core.cuentas.read',
    'core.creditos.read','core.creditos.evaluar','core.creditos.aprobar',
    'core.creditos.desembolsar','core.reportes.read',
    'core.recuperaciones.read'
) ON CONFLICT DO NOTHING;

-- RIESGOS
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'RIESGOS' AND p.codigo IN (
    'core.clientes.read','core.cuentas.read',
    'core.creditos.read','core.creditos.evaluar','core.creditos.aprobar',
    'core.creditos.desembolsar','core.reportes.read',
    'core.recuperaciones.read'
) ON CONFLICT DO NOTHING;

-- COMITE
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'COMITE' AND p.codigo IN (
    'core.clientes.read','core.creditos.read',
    'core.creditos.evaluar','core.creditos.aprobar',
    'core.creditos.desembolsar','core.reportes.read'
) ON CONFLICT DO NOTHING;

-- GERENCIA
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'GERENCIA' AND p.codigo IN (
    'core.clientes.read','core.cuentas.read','core.creditos.read',
    'core.reportes.read','core.reportes.exportar',
    'core.recuperaciones.read','admin.auditoria.read'
) ON CONFLICT DO NOTHING;

-- COBRANZA
INSERT INTO roles_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'COBRANZA' AND p.codigo IN (
    'core.clientes.read','core.creditos.read',
    'core.recuperaciones.read','core.recuperaciones.gestionar'
) ON CONFLICT DO NOTHING;

SELECT 'Roles y permisos insertados correctamente' AS status;
