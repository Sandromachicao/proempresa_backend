# 🏦 Backend — Financiera Proempresa Perú

API REST del **Core Bancario + Home Banking** de Financiera Proempresa Perú.  
Construida sobre Node.js · Express · Prisma ORM · PostgreSQL (Supabase) · JWT.

---

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Runtime | Node.js ≥ 18 |
| Framework | Express.js 4.x |
| ORM | Prisma 5.x |
| Base de datos | PostgreSQL 15 (Supabase) |
| Autenticación | JWT + Refresh Token (cookie HttpOnly) |
| Hashing | bcrypt (cost factor ≥ 12) |
| Documentación | Swagger / OpenAPI 3.0 |
| Logging | Winston |
| Scheduler | node-cron |
| PDF | PDFKit |

---

## Arquitectura de Capas

```
HTTP Request
    │
    ▼
Routes         ← Define endpoints y aplica middlewares
    │
    ▼
Middlewares    ← authenticate(), authorize(), rateLimiter, auditLogger
    │
    ▼
Controllers    ← Recibe request, llama al service, devuelve response
    │
    ▼
Services       ← Lógica de negocio, validaciones, orquestación
    │
    ▼
Repositories   ← Acceso a datos vía Prisma ORM
    │
    ▼
PostgreSQL     ← Base de datos bd_core_financiero
```

> **Regla**: Los controllers **no** hacen consultas directas a la BD.  
> Toda consulta pasa por Repository → Prisma → PostgreSQL.

---

## Estructura del Proyecto

```
backend-proempresa/
├── database/              ← Scripts SQL (00-07)
├── docs/                  ← Postman collection, UML
├── prisma/
│   └── schema.prisma      ← Modelo de datos
├── src/
│   ├── app.js             ← Entry point, middleware setup
│   ├── config/            ← database.js, jwt.js, swagger.js
│   ├── controllers/       ← authController, clienteController...
│   ├── middlewares/       ← authenticate, authorize, rateLimiter, auditLogger
│   ├── modules/           ← cronScheduler.js (mora diaria)
│   ├── repositories/      ← authRepo, clienteRepo, creditoRepo...
│   ├── routes/            ← authRoutes, clienteRoutes, creditoRoutes...
│   ├── seeds/             ← runSeeds.js
│   ├── services/          ← authService, creditoService, cuentaService...
│   ├── utils/             ← helpers.js, logger.js, response.js
│   └── validators/        ← validateRequest.js
├── .env.example
└── package.json
```

---

## Requisitos Previos

- Node.js ≥ 18
- npm ≥ 9
- Cuenta en [Supabase](https://supabase.com) con proyecto creado
- PostgreSQL (puede ser local o Supabase)

---

## Instalación

```bash
# 1. Clonar / navegar al directorio
cd backend-proempresa

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con sus credenciales de Supabase

# 4. Generar cliente Prisma
npx prisma generate

# 5. Ejecutar migraciones (aplica schema.prisma)
npx prisma db push

# 6. Cargar datos seed
npm run seed
```

---

## Variables de Entorno

Copiar `.env.example` a `.env` y completar:

| Variable | Descripción | Ejemplo |
|----------|------------|---------|
| `DATABASE_URL` | Cadena de conexión PostgreSQL (Supabase) | `postgresql://postgres:...` |
| `DIRECT_URL` | URL directa para migraciones | `postgresql://postgres:...` |
| `JWT_SECRET` | Clave secreta JWT (≥ 32 chars) | `mi_clave_super_secreta...` |
| `JWT_EXPIRES_IN` | Expiración del access token | `15m` |
| `REFRESH_TOKEN_SECRET` | Clave del refresh token | `otra_clave_secreta...` |
| `REFRESH_TOKEN_EXPIRES_IN` | Expiración del refresh token | `7d` |
| `ALLOWED_ORIGIN` | URL del frontend (CORS) | `http://localhost:5173` |
| `PORT` | Puerto del servidor | `3001` |
| `BCRYPT_ROUNDS` | Rounds de bcrypt | `12` |
| `SMTP_HOST` | Servidor SMTP | `smtp.gmail.com` |
| `SMTP_USER` | Usuario SMTP | `noreply@proempresa.com.pe` |
| `SMTP_PASS` | Contraseña SMTP | `app_password` |

---

## Scripts SQL

Ejecutar en orden sobre la BD `bd_core_financiero`:

```bash
# Desde psql o Supabase SQL Editor:
\i database/00_create_database.sql   # Crear BD
\i database/01_tables.sql            # Crear tablas
\i database/02_constraints.sql       # Índices y restricciones
\i database/03_seed_roles.sql        # Roles y permisos
\i database/04_seed_users.sql        # Usuarios base del sistema
\i database/05_seed_products.sql     # Productos + 500 clientes
\i database/06_seed_loans.sql        # 1000 cuentas + 300 créditos
\i database/07_views_reports.sql     # Vistas para reportes
```

> Alternativamente, usar `npm run seed` para cargar datos vía Prisma.

---

## Iniciar el Servidor

```bash
# Desarrollo (con hot-reload)
npm run dev

# Producción
npm start
```

Servidor disponible en: `http://localhost:3001`

---

## Documentación API

Una vez iniciado el servidor:

- **Swagger UI**: `http://localhost:3001/api/v1/docs`
- **OpenAPI JSON**: `http://localhost:3001/api/v1/docs.json`
- **Health check**: `http://localhost:3001/health`

---

## Endpoints Principales

### Autenticación
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Registro de cliente |
| POST | `/api/v1/auth/login` | Login → JWT + Refresh Token |
| POST | `/api/v1/auth/refresh` | Renovar access token |
| POST | `/api/v1/auth/logout` | Cerrar sesión |
| PUT | `/api/v1/auth/change-password` | Cambiar contraseña |

### Home Banking (CLIENTE)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/v1/dashboard/cliente` | Dashboard del cliente |
| GET | `/api/v1/cuentas/mis-cuentas` | Lista de cuentas |
| POST | `/api/v1/cuentas/:id/depositar` | Depósito |
| POST | `/api/v1/cuentas/:id/retirar` | Retiro |
| POST | `/api/v1/cuentas/:id/transferir` | Transferencia |
| GET | `/api/v1/cuentas/:id/estado-cuenta` | Estado de cuenta PDF |
| POST | `/api/v1/creditos/simular` | Simulador de crédito |
| POST | `/api/v1/creditos/solicitar` | Solicitar crédito |

### Core Bancario (STAFF)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/v1/clientes` | Listar clientes (paginado) |
| POST | `/api/v1/clientes` | Crear cliente |
| GET | `/api/v1/creditos/solicitudes` | Ver todas las solicitudes |
| PUT | `/api/v1/creditos/solicitudes/:id/aprobar` | Aprobar solicitud |
| PUT | `/api/v1/creditos/solicitudes/:id/rechazar` | Rechazar solicitud |
| POST | `/api/v1/creditos/solicitudes/:id/desembolsar` | Desembolsar crédito |
| GET | `/api/v1/recuperaciones/mora/kpis` | KPIs de mora |
| GET | `/api/v1/reportes/dashboard` | Dashboard ejecutivo |

---

## RBAC — Roles del Sistema

| Rol | Descripción | Nivel de aprobación |
|-----|------------|---------------------|
| `CLIENTE` | Acceso a Home Banking | — |
| `ASESOR` | Gestión de clientes/cuentas | Hasta S/ 10,000 |
| `JEFE_REGIONAL` | Supervisor operativo | S/ 10,001–30,000 |
| `RIESGOS` | Análisis de riesgo crediticio | S/ 30,001–80,000 |
| `COMITE` | Comité de créditos | > S/ 80,000 |
| `ADMINISTRADOR` | Acceso total + RBAC | Ilimitado |
| `GERENCIA` | Solo lectura + reportes | — |
| `COBRANZA` | Recuperaciones y mora | — |

---

## Cuentas Demo

| Email | Rol | Password |
|-------|-----|---------|
| admin@proempresa.com.pe | ADMINISTRADOR | Proempresa2024! |
| asesor@proempresa.com.pe | ASESOR | Proempresa2024! |
| jefe@proempresa.com.pe | JEFE_REGIONAL | Proempresa2024! |
| riesgos@proempresa.com.pe | RIESGOS | Proempresa2024! |
| comite@proempresa.com.pe | COMITE | Proempresa2024! |
| gerencia@proempresa.com.pe | GERENCIA | Proempresa2024! |
| cobranza@proempresa.com.pe | COBRANZA | Proempresa2024! |
| pedro.garcia@gmail.com | CLIENTE | Proempresa2024! |

---

## Proceso de Mora Automático

Un job programado (node-cron) se ejecuta diariamente a la 1:00 AM (Lima):

1. Evalúa todas las cuotas con `fecha_vencimiento <= hoy` y estado `PENDIENTE`
2. Calcula días de atraso
3. Asigna banda: Preventiva → Temprana → Tardía → Judicial → Castigo
4. Transición automática a **Judicial** a los 121 días
5. Transición automática a **Castigo** a los 180 días
6. Notifica al área de COBRANZA

---

## Seguridad Implementada

- ✅ JWT con expiración 15 min + Refresh Token rotativo (7 días, cookie HttpOnly)
- ✅ bcrypt rounds ≥ 12
- ✅ RBAC con roles y permisos en BD
- ✅ Rate limiting: 100 req/15min (general), 10 req/15min (auth)
- ✅ Helmet (CSP, XSS, HSTS, etc.)
- ✅ CORS restringido por origen
- ✅ Validación de entrada con express-validator
- ✅ Consultas parametrizadas vía Prisma (no concatenación SQL)
- ✅ Auditoría asíncrona en tabla `auditoria`
- ✅ Bloqueo de cuenta tras 5 intentos fallidos (15 min)
