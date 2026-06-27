-- ============================================================
-- PROEMPRESA - Script 04: Seed Usuarios base del sistema
-- Passwords hasheadas con bcrypt (cost 12)
-- Password para todos: "Proempresa2024!"
-- Hash: $2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2
-- ============================================================

\c bd_core_financiero

-- Insertar clientes de ejemplo para usuarios internos
INSERT INTO clientes (id, dni, nombres, apellidos, fecha_nacimiento, email, ingreso_mensual, segmento)
VALUES
  ('00000000-0000-0000-0000-000000000001', '00000001', 'Admin', 'Sistema', '1985-01-01', 'admin@proempresa.com.pe', 15000, 'CORPORATIVO'),
  ('00000000-0000-0000-0000-000000000002', '00000002', 'Carlos', 'Mendoza Rios', '1980-05-15', 'asesor@proempresa.com.pe', 4500, 'MICRO'),
  ('00000000-0000-0000-0000-000000000003', '00000003', 'Rosa', 'Vargas Lopez', '1978-03-20', 'jefe@proempresa.com.pe', 8000, 'PYME'),
  ('00000000-0000-0000-0000-000000000004', '00000004', 'Marco', 'Torres Huanca', '1975-11-10', 'riesgos@proempresa.com.pe', 7000, 'PYME'),
  ('00000000-0000-0000-0000-000000000005', '00000005', 'Elena', 'Castillo Meza', '1970-07-25', 'comite@proempresa.com.pe', 12000, 'CORPORATIVO'),
  ('00000000-0000-0000-0000-000000000006', '00000006', 'Luis', 'Paredes Salas', '1972-09-14', 'gerencia@proempresa.com.pe', 18000, 'CORPORATIVO'),
  ('00000000-0000-0000-0000-000000000007', '00000007', 'Ana', 'Quispe Condori', '1988-02-28', 'cobranza@proempresa.com.pe', 3500, 'MICRO'),
  ('00000000-0000-0000-0000-000000000008', '12345678', 'Pedro', 'Garcia Flores', '1990-06-15', 'pedro.garcia@gmail.com', 3200, 'MICRO')
ON CONFLICT (dni) DO NOTHING;

-- Insertar usuarios del sistema (personal y cliente demo)
INSERT INTO usuarios (id, email, password_hash, nombre_completo, dni, activo, cliente_id)
VALUES
  ('10000000-0000-0000-0000-000000000001', 'admin@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Administrador Sistema', '00000001', true, '00000000-0000-0000-0000-000000000001'),

  ('10000000-0000-0000-0000-000000000002', 'asesor@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Carlos Mendoza Rios', '00000002', true, '00000000-0000-0000-0000-000000000002'),

  ('10000000-0000-0000-0000-000000000003', 'jefe@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Rosa Vargas Lopez', '00000003', true, '00000000-0000-0000-0000-000000000003'),

  ('10000000-0000-0000-0000-000000000004', 'riesgos@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Marco Torres Huanca', '00000004', true, '00000000-0000-0000-0000-000000000004'),

  ('10000000-0000-0000-0000-000000000005', 'comite@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Elena Castillo Meza', '00000005', true, '00000000-0000-0000-0000-000000000005'),

  ('10000000-0000-0000-0000-000000000006', 'gerencia@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Luis Paredes Salas', '00000006', true, '00000000-0000-0000-0000-000000000006'),

  ('10000000-0000-0000-0000-000000000007', 'cobranza@proempresa.com.pe',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Ana Quispe Condori', '00000007', true, '00000000-0000-0000-0000-000000000007'),

  ('10000000-0000-0000-0000-000000000008', 'pedro.garcia@gmail.com',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TiGniYE6Wd.d7bXMt6rQ8A5OIZW2',
   'Pedro Garcia Flores', '12345678', true, '00000000-0000-0000-0000-000000000008')
ON CONFLICT (email) DO NOTHING;

-- Asignar roles
INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000001', id FROM roles WHERE nombre = 'ADMINISTRADOR'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000002', id FROM roles WHERE nombre = 'ASESOR'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000003', id FROM roles WHERE nombre = 'JEFE_REGIONAL'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000004', id FROM roles WHERE nombre = 'RIESGOS'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000005', id FROM roles WHERE nombre = 'COMITE'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000006', id FROM roles WHERE nombre = 'GERENCIA'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000007', id FROM roles WHERE nombre = 'COBRANZA'
ON CONFLICT DO NOTHING;

INSERT INTO usuarios_roles (usuario_id, rol_id)
SELECT '10000000-0000-0000-0000-000000000008', id FROM roles WHERE nombre = 'CLIENTE'
ON CONFLICT DO NOTHING;

SELECT 'Usuarios base insertados correctamente' AS status;
SELECT 'Password de todos los usuarios: Proempresa2024!' AS nota;
