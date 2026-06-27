const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Financiera Proempresa - API REST',
      version: '1.0.0',
      description: 'API REST del Core Bancario y Home Banking de Financiera Proempresa Peru',
      contact: {
        name: 'Equipo de Desarrollo Proempresa',
        email: 'dev@proempresa.com.pe',
        url: 'https://www.proempresa.com.pe',
      },
      license: {
        name: 'Privado - Uso Interno',
      },
    },
    servers: [
      {
        url: 'http://localhost:3001/api/v1',
        description: 'Servidor de Desarrollo',
      },
      {
        url: 'https://api.proempresa.com.pe/api/v1',
        description: 'Servidor de Produccion',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Token de acceso. Expira en 15 minutos.',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error description' },
            errors: { type: 'array', items: { type: 'object' } },
          },
        },
        Success: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            total: { type: 'integer' },
            page: { type: 'integer' },
            limit: { type: 'integer' },
            totalPages: { type: 'integer' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Autenticacion y gestion de sesiones' },
      { name: 'Clientes', description: 'Gestion de clientes' },
      { name: 'Cuentas', description: 'Gestion de cuentas de ahorro' },
      { name: 'Creditos', description: 'Gestion del ciclo de creditos' },
      { name: 'Transferencias', description: 'Operaciones de transferencia' },
      { name: 'Recuperaciones', description: 'Gestion de mora y cobranza' },
      { name: 'Reportes', description: 'Reportes ejecutivos y operativos' },
      { name: 'Admin', description: 'Administracion del sistema' },
      { name: 'Notificaciones', description: 'Sistema de notificaciones' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;
