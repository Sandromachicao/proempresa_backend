-- ============================================================
-- PROEMPRESA - Script 00: Crear Base de Datos
-- Ejecutar con usuario postgres o superusuario
-- ============================================================

-- Terminar conexiones existentes
SELECT pg_terminate_backend(pg_stat_activity.pid)
FROM pg_stat_activity
WHERE pg_stat_activity.datname = 'bd_core_financiero'
  AND pid <> pg_backend_pid();

-- Crear base de datos
CREATE DATABASE bd_core_financiero
    WITH
    OWNER = postgres
    ENCODING = 'UTF8'
    LC_COLLATE = 'es_PE.UTF-8'
    LC_CTYPE = 'es_PE.UTF-8'
    TEMPLATE = template0
    CONNECTION LIMIT = 100;

COMMENT ON DATABASE bd_core_financiero IS 'Base de datos Core Bancario Financiera Proempresa Peru';

-- Conectar a la BD
\c bd_core_financiero

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For ILIKE optimization

COMMENT ON EXTENSION "uuid-ossp" IS 'Generacion de UUIDs';
COMMENT ON EXTENSION "pgcrypto" IS 'Funciones criptograficas';
COMMENT ON EXTENSION "pg_trgm" IS 'Busqueda fuzzy de texto';
