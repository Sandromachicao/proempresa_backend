-- ============================================================
-- PROEMPRESA - Script 02: Indices y Restricciones adicionales
-- ============================================================

\c bd_core_financiero

-- ---- INDICES DE BUSQUEDA ----

-- Usuarios
CREATE INDEX IF NOT EXISTS idx_usuarios_email      ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_dni        ON usuarios(dni);
CREATE INDEX IF NOT EXISTS idx_usuarios_cliente_id ON usuarios(cliente_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_activo     ON usuarios(activo);

-- Clientes
CREATE INDEX IF NOT EXISTS idx_clientes_dni     ON clientes(dni);
CREATE INDEX IF NOT EXISTS idx_clientes_email   ON clientes(email);
CREATE INDEX IF NOT EXISTS idx_clientes_activo  ON clientes(activo);
CREATE INDEX IF NOT EXISTS idx_clientes_nombre  ON clientes USING gin(to_tsvector('spanish', nombres || ' ' || apellidos));

-- Cuentas
CREATE INDEX IF NOT EXISTS idx_cuentas_cliente_id    ON cuentas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_numero_cuenta ON cuentas(numero_cuenta);
CREATE INDEX IF NOT EXISTS idx_cuentas_estado        ON cuentas(estado);

-- Movimientos
CREATE INDEX IF NOT EXISTS idx_movimientos_cuenta_id  ON movimientos(cuenta_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_created_at ON movimientos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movimientos_tipo       ON movimientos(tipo);

-- Solicitudes credito
CREATE INDEX IF NOT EXISTS idx_solicitudes_cliente_id ON solicitudes_credito(cliente_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_estado     ON solicitudes_credito(estado);
CREATE INDEX IF NOT EXISTS idx_solicitudes_ruta       ON solicitudes_credito(ruta_aprobacion);
CREATE INDEX IF NOT EXISTS idx_solicitudes_created_at ON solicitudes_credito(created_at DESC);

-- Creditos
CREATE INDEX IF NOT EXISTS idx_creditos_cliente_id  ON creditos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_creditos_estado      ON creditos(estado);
CREATE INDEX IF NOT EXISTS idx_creditos_banda_mora  ON creditos(banda_mora);
CREATE INDEX IF NOT EXISTS idx_creditos_dias_mora   ON creditos(dias_mora);
CREATE INDEX IF NOT EXISTS idx_creditos_fecha_desembolso ON creditos(fecha_desembolso);

-- Cuotas
CREATE INDEX IF NOT EXISTS idx_cuotas_cronograma_id     ON cuotas(cronograma_id);
CREATE INDEX IF NOT EXISTS idx_cuotas_estado            ON cuotas(estado);
CREATE INDEX IF NOT EXISTS idx_cuotas_fecha_vencimiento ON cuotas(fecha_vencimiento);

-- Auditoria
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario_id ON auditoria(usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_accion     ON auditoria(accion);
CREATE INDEX IF NOT EXISTS idx_auditoria_created_at ON auditoria(created_at DESC);

-- Notificaciones
CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario_id ON notificaciones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notificaciones_leida      ON notificaciones(leida);

-- Refresh tokens
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_usuario_id ON refresh_tokens(usuario_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_revocado   ON refresh_tokens(revocado);

-- ---- RESTRICCIONES ADICIONALES ----

-- Validar formato DNI
ALTER TABLE clientes ADD CONSTRAINT chk_clientes_dni
    CHECK (dni ~ '^\d{8}$');

ALTER TABLE usuarios ADD CONSTRAINT chk_usuarios_dni
    CHECK (dni ~ '^\d{8}$');

-- Validar montos positivos en creditos
ALTER TABLE creditos ADD CONSTRAINT chk_creditos_monto
    CHECK (monto > 0);

ALTER TABLE cuotas ADD CONSTRAINT chk_cuotas_total
    CHECK (cuota_total > 0);

-- Validar que saldo_disponible no supere saldo
ALTER TABLE cuentas ADD CONSTRAINT chk_cuentas_saldo
    CHECK (saldo_disponible <= saldo);

-- Validar plazo positivo
ALTER TABLE creditos ADD CONSTRAINT chk_creditos_plazo
    CHECK (plazo_meses > 0 AND plazo_meses <= 360);

-- Validar TEA positiva
ALTER TABLE creditos ADD CONSTRAINT chk_creditos_tea
    CHECK (tea > 0);

-- Validar ingreso positivo en solicitudes
ALTER TABLE solicitudes_credito ADD CONSTRAINT chk_solicitud_ingreso
    CHECK (ingreso_mensual > 0);

-- Estado valido en creditos
ALTER TABLE creditos ADD CONSTRAINT chk_creditos_estado
    CHECK (estado IN ('ACTIVO','CANCELADO','CASTIGADO','JUDICIAL'));

-- Estado valido en cuotas
ALTER TABLE cuotas ADD CONSTRAINT chk_cuotas_estado
    CHECK (estado IN ('PENDIENTE','PAGADA','VENCIDA','PARCIAL'));

-- Banda mora valida
ALTER TABLE creditos ADD CONSTRAINT chk_creditos_banda_mora
    CHECK (banda_mora IN ('Normal','Preventiva','Temprana','Tardia','Judicial','Castigo'));
