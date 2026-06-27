-- ============================================================
-- PROEMPRESA - Script 01: Crear Tablas
-- Ejecutar en bd_core_financiero
-- ============================================================

\c bd_core_financiero

-- ROLES
CREATE TABLE IF NOT EXISTS roles (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(50)  UNIQUE NOT NULL,
    descripcion VARCHAR(255),
    activo      BOOLEAN      DEFAULT TRUE,
    created_at  TIMESTAMPTZ  DEFAULT NOW()
);

-- PERMISOS
CREATE TABLE IF NOT EXISTS permisos (
    id          SERIAL PRIMARY KEY,
    codigo      VARCHAR(100) UNIQUE NOT NULL,
    descripcion VARCHAR(255),
    modulo      VARCHAR(50)  NOT NULL,
    created_at  TIMESTAMPTZ  DEFAULT NOW()
);

-- ROLES_PERMISOS
CREATE TABLE IF NOT EXISTS roles_permisos (
    id         SERIAL PRIMARY KEY,
    rol_id     INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permiso_id INTEGER NOT NULL REFERENCES permisos(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(rol_id, permiso_id)
);

-- USUARIOS
CREATE TABLE IF NOT EXISTS usuarios (
    id                UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    email             VARCHAR(255) UNIQUE NOT NULL,
    password_hash     VARCHAR(255) NOT NULL,
    nombre_completo   VARCHAR(200) NOT NULL,
    dni               VARCHAR(8)   UNIQUE NOT NULL,
    telefono          VARCHAR(15),
    activo            BOOLEAN      DEFAULT TRUE,
    bloqueado         BOOLEAN      DEFAULT FALSE,
    intentos_fallidos INTEGER      DEFAULT 0,
    bloqueado_hasta   TIMESTAMPTZ,
    ultimo_login      TIMESTAMPTZ,
    cliente_id        UUID         UNIQUE,
    created_at        TIMESTAMPTZ  DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  DEFAULT NOW()
);

-- USUARIOS_ROLES
CREATE TABLE IF NOT EXISTS usuarios_roles (
    id         SERIAL PRIMARY KEY,
    usuario_id UUID    NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    rol_id     INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(usuario_id, rol_id)
);

-- REFRESH_TOKENS
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token      TEXT        UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revocado   BOOLEAN     DEFAULT FALSE,
    ip         VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CLIENTES
CREATE TABLE IF NOT EXISTS clientes (
    id                      UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    dni                     VARCHAR(8)   UNIQUE NOT NULL,
    nombres                 VARCHAR(100) NOT NULL,
    apellidos               VARCHAR(100) NOT NULL,
    fecha_nacimiento        DATE         NOT NULL,
    direccion               VARCHAR(300),
    telefono                VARCHAR(15),
    email                   VARCHAR(255) UNIQUE NOT NULL,
    ingreso_mensual         DECIMAL(12,2) NOT NULL DEFAULT 0,
    empleador               VARCHAR(200),
    antiguedad_laboral_meses INTEGER     DEFAULT 0,
    segmento                VARCHAR(20)  DEFAULT 'MICRO',
    activo                  BOOLEAN      DEFAULT TRUE,
    bloqueado               BOOLEAN      DEFAULT FALSE,
    motivo_bloqueo          VARCHAR(300),
    created_at              TIMESTAMPTZ  DEFAULT NOW(),
    updated_at              TIMESTAMPTZ  DEFAULT NOW()
);

-- PRODUCTOS
CREATE TABLE IF NOT EXISTS productos (
    id               SERIAL       PRIMARY KEY,
    nombre           VARCHAR(100) NOT NULL,
    tipo             VARCHAR(20)  NOT NULL CHECK (tipo IN ('AHORRO','CREDITO')),
    tasa_interes_tea DECIMAL(6,4) NOT NULL DEFAULT 0,
    tasa_seguro      DECIMAL(6,4) NOT NULL DEFAULT 0,
    descripcion      TEXT,
    monto_minimo     DECIMAL(12,2),
    monto_maximo     DECIMAL(12,2),
    plazo_min_meses  INTEGER,
    plazo_max_meses  INTEGER,
    activo           BOOLEAN      DEFAULT TRUE,
    created_at       TIMESTAMPTZ  DEFAULT NOW()
);

-- CUENTAS
CREATE TABLE IF NOT EXISTS cuentas (
    id               UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_cuenta    VARCHAR(13)  UNIQUE NOT NULL,
    cliente_id       UUID         NOT NULL REFERENCES clientes(id),
    producto_id      INTEGER      NOT NULL REFERENCES productos(id),
    tipo             VARCHAR(20)  DEFAULT 'AHORRO',
    moneda           VARCHAR(3)   DEFAULT 'PEN',
    saldo            DECIMAL(14,2) DEFAULT 0,
    saldo_disponible DECIMAL(14,2) DEFAULT 0,
    estado           VARCHAR(20)  DEFAULT 'ACTIVA' CHECK (estado IN ('ACTIVA','INACTIVA','BLOQUEADA','CERRADA')),
    fecha_apertura   DATE         DEFAULT CURRENT_DATE,
    created_at       TIMESTAMPTZ  DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  DEFAULT NOW()
);

-- MOVIMIENTOS
CREATE TABLE IF NOT EXISTS movimientos (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    cuenta_id       UUID         NOT NULL REFERENCES cuentas(id),
    tipo            VARCHAR(30)  NOT NULL,
    monto           DECIMAL(14,2) NOT NULL,
    saldo_anterior  DECIMAL(14,2) NOT NULL,
    saldo_posterior DECIMAL(14,2) NOT NULL,
    descripcion     VARCHAR(300),
    referencia      VARCHAR(100),
    canal           VARCHAR(30)  DEFAULT 'HOME_BANKING',
    usuario_id      UUID,
    created_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- TRANSFERENCIAS
CREATE TABLE IF NOT EXISTS transferencias (
    id                UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    cuenta_origen_id  UUID         NOT NULL REFERENCES cuentas(id),
    cuenta_destino_id UUID         NOT NULL REFERENCES cuentas(id),
    monto             DECIMAL(14,2) NOT NULL,
    descripcion       VARCHAR(300),
    tipo              VARCHAR(20)  DEFAULT 'PROPIA',
    estado            VARCHAR(20)  DEFAULT 'COMPLETADA',
    usuario_id        UUID,
    created_at        TIMESTAMPTZ  DEFAULT NOW()
);

-- SOLICITUDES_CREDITO
CREATE TABLE IF NOT EXISTS solicitudes_credito (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    cliente_id          UUID         NOT NULL REFERENCES clientes(id),
    producto_id         INTEGER      NOT NULL REFERENCES productos(id),
    monto_solicitado    DECIMAL(12,2) NOT NULL,
    plazo_meses         INTEGER      NOT NULL,
    proposito           VARCHAR(300),
    ingreso_mensual     DECIMAL(12,2) NOT NULL,
    empleador           VARCHAR(200),
    antiguedad_laboral  INTEGER      DEFAULT 0,
    estado              VARCHAR(30)  DEFAULT 'PENDIENTE',
    ruta_aprobacion     VARCHAR(20),
    aprobador_id        UUID,
    motivo_rechazo      VARCHAR(500),
    observaciones       TEXT,
    fecha_aprobacion    TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  DEFAULT NOW()
);

-- EVALUACIONES_CREDITO
CREATE TABLE IF NOT EXISTS evaluaciones_credito (
    id                   UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    solicitud_id         UUID         NOT NULL REFERENCES solicitudes_credito(id),
    evaluador_id         UUID,
    ingreso_mensual      DECIMAL(12,2) NOT NULL,
    antiguedad_meses     INTEGER      NOT NULL,
    historial_score      DECIMAL(5,2) NOT NULL,
    indice_endeudamiento DECIMAL(5,2) NOT NULL,
    puntaje_total        DECIMAL(5,2) NOT NULL,
    clasificacion        VARCHAR(10)  NOT NULL CHECK (clasificacion IN ('BAJO','MEDIO','ALTO')),
    rds_porcentaje       DECIMAL(5,2) NOT NULL,
    rds_clasificacion    VARCHAR(10)  NOT NULL CHECK (rds_clasificacion IN ('Verde','Amarillo','Rojo')),
    resultado            VARCHAR(20)  NOT NULL,
    observaciones        TEXT,
    created_at           TIMESTAMPTZ  DEFAULT NOW()
);

-- COMITE_CREDITO
CREATE TABLE IF NOT EXISTS comite_credito (
    id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    solicitud_id UUID        NOT NULL REFERENCES solicitudes_credito(id),
    votante_id   UUID        NOT NULL,
    voto         VARCHAR(20) NOT NULL CHECK (voto IN ('APROBAR','RECHAZAR','SOLICITAR_INFO')),
    comentarios  TEXT,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- CREDITOS
CREATE TABLE IF NOT EXISTS creditos (
    id                   UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    solicitud_id         UUID         NOT NULL REFERENCES solicitudes_credito(id),
    cliente_id           UUID         NOT NULL REFERENCES clientes(id),
    producto_id          INTEGER      NOT NULL REFERENCES productos(id),
    cuenta_desembolso_id UUID,
    monto                DECIMAL(12,2) NOT NULL,
    plazo_meses          INTEGER      NOT NULL,
    tea                  DECIMAL(6,4) NOT NULL,
    cuota_mensual        DECIMAL(12,2) NOT NULL,
    saldo_capital        DECIMAL(12,2) NOT NULL,
    saldo_interes        DECIMAL(12,2) DEFAULT 0,
    total_pagado         DECIMAL(12,2) DEFAULT 0,
    estado               VARCHAR(20)  DEFAULT 'ACTIVO',
    fecha_desembolso     DATE         NOT NULL,
    fecha_primer_pago    DATE         NOT NULL,
    fecha_ultimo_pago    DATE,
    dias_mora            INTEGER      DEFAULT 0,
    banda_mora           VARCHAR(20)  DEFAULT 'Normal',
    desembolsado_por     UUID,
    created_at           TIMESTAMPTZ  DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  DEFAULT NOW()
);

-- CRONOGRAMAS
CREATE TABLE IF NOT EXISTS cronogramas (
    id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    credito_id UUID        NOT NULL REFERENCES creditos(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CUOTAS
CREATE TABLE IF NOT EXISTS cuotas (
    id                UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    cronograma_id     UUID         NOT NULL REFERENCES cronogramas(id),
    numero_cuota      INTEGER      NOT NULL,
    fecha_vencimiento DATE         NOT NULL,
    capital           DECIMAL(12,2) NOT NULL,
    interes           DECIMAL(12,2) NOT NULL,
    seguro            DECIMAL(12,2) DEFAULT 0,
    cuota_total       DECIMAL(12,2) NOT NULL,
    saldo_pendiente   DECIMAL(12,2) NOT NULL,
    estado            VARCHAR(20)  DEFAULT 'PENDIENTE',
    monto_pagado      DECIMAL(12,2) DEFAULT 0,
    fecha_pago        DATE,
    dias_mora         INTEGER      DEFAULT 0,
    interes_mora      DECIMAL(12,2) DEFAULT 0,
    created_at        TIMESTAMPTZ  DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  DEFAULT NOW()
);

-- RECUPERACIONES
CREATE TABLE IF NOT EXISTS recuperaciones (
    id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    credito_id     UUID         NOT NULL REFERENCES creditos(id),
    banda_anterior VARCHAR(20),
    banda_nueva    VARCHAR(20)  NOT NULL,
    dias_mora      INTEGER      NOT NULL,
    saldo_mora     DECIMAL(12,2) NOT NULL,
    tipo_transicion VARCHAR(20) DEFAULT 'AUTOMATICA',
    usuario_id     UUID,
    observaciones  VARCHAR(500),
    created_at     TIMESTAMPTZ  DEFAULT NOW()
);

-- GESTIONES_COBRANZA
CREATE TABLE IF NOT EXISTS gestiones_cobranza (
    id               UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    credito_id       UUID         NOT NULL,
    tipo_gestion     VARCHAR(30)  NOT NULL CHECK (tipo_gestion IN ('LLAMADA','CORREO','VISITA','COMPROMISO_PAGO')),
    resultado        VARCHAR(200),
    monto_compromiso DECIMAL(12,2),
    fecha_compromiso DATE,
    observaciones    TEXT,
    usuario_id       UUID         NOT NULL,
    created_at       TIMESTAMPTZ  DEFAULT NOW()
);

-- AUDITORIA
CREATE TABLE IF NOT EXISTS auditoria (
    id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID,
    accion     VARCHAR(100) NOT NULL,
    entidad    VARCHAR(50),
    entidad_id VARCHAR(100),
    resultado  VARCHAR(10)  DEFAULT 'EXITO',
    detalle    TEXT,
    ip         VARCHAR(45),
    user_agent VARCHAR(500),
    created_at TIMESTAMPTZ  DEFAULT NOW()
);

-- NOTIFICACIONES
CREATE TABLE IF NOT EXISTS notificaciones (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id  UUID        NOT NULL REFERENCES usuarios(id),
    tipo        VARCHAR(50) NOT NULL,
    titulo      VARCHAR(200) NOT NULL,
    mensaje     TEXT        NOT NULL,
    leida       BOOLEAN     DEFAULT FALSE,
    datos_extra JSONB,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- FK usuarios -> clientes (deferred to avoid circular)
ALTER TABLE usuarios ADD CONSTRAINT fk_usuarios_clientes
    FOREIGN KEY (cliente_id) REFERENCES clientes(id);

COMMENT ON TABLE clientes IS 'Personas naturales con productos en Proempresa';
COMMENT ON TABLE creditos IS 'Creditos activos y su estado actual';
COMMENT ON TABLE cuotas IS 'Cronograma de pagos por credito';
COMMENT ON TABLE recuperaciones IS 'Historial de transiciones de banda de mora';
COMMENT ON TABLE auditoria IS 'Registro de operaciones sensibles del sistema';
