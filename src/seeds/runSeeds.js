/**
 * Proempresa - Seed Runner
 * Ejecuta los seeds en orden usando Prisma.
 * Uso: node src/seeds/runSeeds.js
 */
require('dotenv').config();
const prisma = require('../config/database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 12;
// password: Proempresa2024!
const DEFAULT_PASSWORD = 'Proempresa2024!';

const NOMBRES_M = ['Juan','Carlos','Luis','Pedro','Jose','Miguel','Roberto','Fernando','Manuel','Jorge','Antonio','Francisco','Victor','Eduardo','Ricardo','Alejandro','Daniel','Diego','Mario','Hugo','Raul','Oscar','Sergio','Andres','Pablo'];
const NOMBRES_F = ['Maria','Rosa','Ana','Carmen','Elena','Patricia','Sandra','Lucia','Isabel','Claudia','Margarita','Gabriela','Sofia','Valeria','Jessica','Natalia','Andrea','Monica','Carla','Paola','Diana','Cecilia','Miriam','Veronica','Beatriz'];
const APELLIDOS1 = ['Garcia','Rodriguez','Martinez','Lopez','Gonzalez','Perez','Sanchez','Torres','Ramirez','Flores','Rivera','Cruz','Morales','Reyes','Herrera','Medina','Vargas','Castillo','Mendoza','Ramos'];
const APELLIDOS2 = ['Quispe','Mamani','Huanca','Condori','Cusi','Apaza','Vilca','Ruiz','Vega','Ortiz','Mora','Salinas','Castro','Fuentes','Leon','Cortez','Rojas','Puma','Ccoa','Yapo'];
const EMPLEADORES = ['Bodega El Buen Sabor','Transportes Lima Sur','Carpinteria Moderna','Confecciones Peru','Ferreteria El Constructor','Panaderia San Martin','Taller Automotriz','Farmacia Popular','Restaurant El Criollo','Libreria Escolar','Empresa Constructora SAC','Tienda de Abarrotes','Servicios Generales EIRL','Independiente'];

function pick(arr, i) { return arr[i % arr.length]; }
function pad(n, len = 8) { return String(n).padStart(len, '0'); }

async function seedRolesAndPermissions() {
  console.log('🔐 Seeding roles and permissions...');

  const roles = [
    { nombre: 'CLIENTE', descripcion: 'Cliente con acceso a Home Banking' },
    { nombre: 'ASESOR', descripcion: 'Asesor de negocios - aprueba creditos hasta S/ 10,000' },
    { nombre: 'ADMINISTRADOR', descripcion: 'Administrador con acceso total' },
    { nombre: 'JEFE_REGIONAL', descripcion: 'Jefe regional - aprueba creditos hasta S/ 30,000' },
    { nombre: 'RIESGOS', descripcion: 'Analista de riesgos - aprueba creditos hasta S/ 80,000' },
    { nombre: 'COMITE', descripcion: 'Comite de creditos - montos mayores a S/ 80,000' },
    { nombre: 'GERENCIA', descripcion: 'Gerencia - acceso a reportes ejecutivos' },
    { nombre: 'COBRANZA', descripcion: 'Equipo de recuperaciones y cobranza' },
  ];

  for (const r of roles) {
    await prisma.roles.upsert({
      where: { nombre: r.nombre },
      update: {},
      create: r,
    });
  }
  console.log(`  ✅ ${roles.length} roles created`);
}

async function seedProducts() {
  console.log('📦 Seeding products...');
  const productos = [
    { nombre: 'Ahorro Libre', tipo: 'AHORRO', tasa_interes_tea: 0.0350, descripcion: 'Cuenta de ahorro con libre disponibilidad' },
    { nombre: 'Ahorro Emprendedor', tipo: 'AHORRO', tasa_interes_tea: 0.0450, descripcion: 'Cuenta de ahorro para emprendedores' },
    { nombre: 'Credito Microempresa', tipo: 'CREDITO', tasa_interes_tea: 0.3200, tasa_seguro: 0.0030, monto_minimo: 500, monto_maximo: 30000, plazo_min_meses: 6, plazo_max_meses: 48, descripcion: 'Credito para microempresas' },
    { nombre: 'Credito Pequena Empresa', tipo: 'CREDITO', tasa_interes_tea: 0.2800, tasa_seguro: 0.0025, monto_minimo: 10001, monto_maximo: 80000, plazo_min_meses: 12, plazo_max_meses: 60, descripcion: 'Credito para pequenas empresas' },
    { nombre: 'Credito Mediana Empresa', tipo: 'CREDITO', tasa_interes_tea: 0.2400, tasa_seguro: 0.0020, monto_minimo: 30001, plazo_min_meses: 12, plazo_max_meses: 84, descripcion: 'Credito para medianas empresas' },
    { nombre: 'Credito Personal', tipo: 'CREDITO', tasa_interes_tea: 0.3500, tasa_seguro: 0.0035, monto_minimo: 500, monto_maximo: 20000, plazo_min_meses: 3, plazo_max_meses: 36, descripcion: 'Credito personal libre disponibilidad' },
  ];
  for (const p of productos) {
    await prisma.productos.upsert({
      where: { id: productos.indexOf(p) + 1 },
      update: {},
      create: p,
    });
  }
  console.log(`  ✅ ${productos.length} products created`);
}

async function seedSystemUsers() {
  console.log('👤 Seeding system users...');
  const hash = await bcrypt.hash(DEFAULT_PASSWORD, BCRYPT_ROUNDS);

  const systemUsers = [
    { email: 'admin@proempresa.com.pe', nombre_completo: 'Administrador Sistema', dni: '00000001', rol: 'ADMINISTRADOR' },
    { email: 'asesor@proempresa.com.pe', nombre_completo: 'Carlos Mendoza Rios', dni: '00000002', rol: 'ASESOR' },
    { email: 'jefe@proempresa.com.pe', nombre_completo: 'Rosa Vargas Lopez', dni: '00000003', rol: 'JEFE_REGIONAL' },
    { email: 'riesgos@proempresa.com.pe', nombre_completo: 'Marco Torres Huanca', dni: '00000004', rol: 'RIESGOS' },
    { email: 'comite@proempresa.com.pe', nombre_completo: 'Elena Castillo Meza', dni: '00000005', rol: 'COMITE' },
    { email: 'gerencia@proempresa.com.pe', nombre_completo: 'Luis Paredes Salas', dni: '00000006', rol: 'GERENCIA' },
    { email: 'cobranza@proempresa.com.pe', nombre_completo: 'Ana Quispe Condori', dni: '00000007', rol: 'COBRANZA' },
    { email: 'pedro.garcia@gmail.com', nombre_completo: 'Pedro Garcia Flores', dni: '12345678', rol: 'CLIENTE' },
  ];

  for (const u of systemUsers) {
    // Create client record
    const cliente = await prisma.clientes.upsert({
      where: { dni: u.dni },
      update: {},
      create: {
        dni: u.dni,
        nombres: u.nombre_completo.split(' ')[0],
        apellidos: u.nombre_completo.split(' ').slice(1).join(' '),
        fecha_nacimiento: new Date('1985-01-01'),
        email: u.email,
        ingreso_mensual: u.rol === 'CLIENTE' ? 3200 : 8000,
        segmento: 'MICRO',
      },
    });

    // Create user
    const usuario = await prisma.usuarios.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        password_hash: hash,
        nombre_completo: u.nombre_completo,
        dni: u.dni,
        activo: true,
        cliente_id: cliente.id,
      },
    });

    // Assign role
    const rol = await prisma.roles.findUnique({ where: { nombre: u.rol } });
    if (rol) {
      await prisma.usuarios_roles.upsert({
        where: { usuario_id_rol_id: { usuario_id: usuario.id, rol_id: rol.id } },
        update: {},
        create: { usuario_id: usuario.id, rol_id: rol.id },
      });
    }
  }
  console.log(`  ✅ ${systemUsers.length} system users created (password: ${DEFAULT_PASSWORD})`);
}

async function seedClientes(count = 500) {
  console.log(`👥 Seeding ${count} clients...`);
  let created = 0;

  for (let i = 1; i <= count; i++) {
    const sexo = i % 2;
    const nombre = sexo === 0 ? pick(NOMBRES_M, i) : pick(NOMBRES_F, i);
    const apellido = `${pick(APELLIDOS1, i)} ${pick(APELLIDOS2, i + 3)}`;
    const dni = pad(10000000 + i);
    const email = `cliente${10000000 + i}@email.com`;

    let ingreso;
    if (i <= 100) ingreso = 800 + i * 15;
    else if (i <= 250) ingreso = 2300 + i * 8;
    else if (i <= 400) ingreso = 4300 + i * 12;
    else ingreso = 8000 + i * 20;
    ingreso = Math.round(ingreso);

    const edad = 22 + (i % 40);
    const fechaNac = new Date();
    fechaNac.setFullYear(fechaNac.getFullYear() - edad);
    fechaNac.setDate(fechaNac.getDate() - (i % 365));

    const segmento = ingreso < 2000 ? 'MICRO' : ingreso < 5000 ? 'MICRO' : ingreso < 10000 ? 'PYME' : 'CORPORATIVO';

    try {
      await prisma.clientes.upsert({
        where: { dni },
        update: {},
        create: {
          dni,
          nombres: nombre,
          apellidos: apellido,
          fecha_nacimiento: fechaNac,
          direccion: `Jr. ${pick(APELLIDOS1, i)} ${100 + (i % 900)}, Lima`,
          telefono: `9${pad(10000000 + i * 7, 8)}`,
          email,
          ingreso_mensual: ingreso,
          empleador: pick(EMPLEADORES, i),
          antiguedad_laboral_meses: 3 + (i % 120),
          segmento,
          activo: true,
        },
      });
      created++;
    } catch (e) {
      // Skip duplicates
    }
  }
  console.log(`  ✅ ${created} clients created`);
}

async function seedCuentas() {
  console.log('🏦 Seeding accounts...');
  const clientes = await prisma.clientes.findMany({ take: 500, orderBy: { created_at: 'asc' } });
  const producto = await prisma.productos.findFirst({ where: { tipo: 'AHORRO' } });
  let created = 0;

  for (let i = 0; i < clientes.length; i++) {
    const c = clientes[i];
    const numeroCuenta = pad(30000000 + i, 8) + pad((i * 7) % 99999, 5);
    const saldo = Math.round((50 + Math.random() * 9950) * 100) / 100;

    try {
      await prisma.cuentas.create({
        data: {
          numero_cuenta: numeroCuenta.slice(0, 13),
          cliente_id: c.id,
          producto_id: producto.id,
          saldo,
          saldo_disponible: saldo,
          estado: 'ACTIVA',
          fecha_apertura: new Date(Date.now() - (i % 730) * 86400000),
        },
      });
      created++;
    } catch (e) {}

    // Second account for ~50% of clients
    if (i % 2 === 0) {
      const numeroCuenta2 = pad(40000000 + i, 8) + pad((i * 13) % 99999, 5);
      const saldo2 = Math.round((100 + Math.random() * 4900) * 100) / 100;
      try {
        await prisma.cuentas.create({
          data: {
            numero_cuenta: numeroCuenta2.slice(0, 13),
            cliente_id: c.id,
            producto_id: producto.id,
            saldo: saldo2,
            saldo_disponible: saldo2,
            estado: 'ACTIVA',
            fecha_apertura: new Date(Date.now() - (i % 365) * 86400000),
          },
        });
        created++;
      } catch (e) {}
    }
  }
  console.log(`  ✅ ${created} accounts created`);
}

async function seedCreditos() {
  console.log('💳 Seeding 300 credits (~13% in mora)...');
  const clientes = await prisma.clientes.findMany({ take: 300, orderBy: { created_at: 'asc' } });
  const productos = await prisma.productos.findMany({ where: { tipo: 'CREDITO' } });
  const adminUser = await prisma.usuarios.findFirst({ where: { email: 'admin@proempresa.com.pe' } });

  const getMora = (i) => {
    if (i <= 260) return { dias: 0, banda: 'Normal', estado: 'ACTIVO' };
    const dias = 15 + (i - 260) * 5;
    if (dias <= 30) return { dias, banda: 'Preventiva', estado: 'ACTIVO' };
    if (dias <= 60) return { dias, banda: 'Temprana', estado: 'ACTIVO' };
    if (dias <= 120) return { dias, banda: 'Tardia', estado: 'ACTIVO' };
    if (dias <= 179) return { dias, banda: 'Judicial', estado: 'JUDICIAL' };
    return { dias, banda: 'Castigo', estado: 'CASTIGADO' };
  };

  let created = 0;
  for (let i = 1; i <= clientes.length; i++) {
    const cliente = clientes[i - 1];
    let producto, monto, plazo;

    if (i <= 100) {
      producto = productos.find(p => p.nombre === 'Credito Microempresa') || productos[2];
      monto = 1000 + i * 80;
      plazo = 12 + (i % 24);
    } else if (i <= 200) {
      producto = productos.find(p => p.nombre === 'Credito Pequena Empresa') || productos[3];
      monto = 10001 + i * 150;
      plazo = 24 + (i % 24);
    } else {
      producto = productos.find(p => p.nombre === 'Credito Mediana Empresa') || productos[4];
      monto = 30001 + i * 200;
      plazo = 36 + (i % 24);
    }

    const tea = Number(producto.tasa_interes_tea);
    const tasaM = tea / 12;
    const cuota = Math.round((monto * (tasaM * Math.pow(1 + tasaM, plazo)) / (Math.pow(1 + tasaM, plazo) - 1)) * 100) / 100;
    const desembolso = new Date(Date.now() - (90 + i * 2) * 86400000);
    const primerPago = new Date(desembolso);
    primerPago.setMonth(primerPago.getMonth() + 1);
    const { dias, banda, estado } = getMora(i);

    try {
      const rutaAprobacion = monto <= 10000 ? 'ASESOR' : monto <= 30000 ? 'JEFE_REGIONAL' : monto <= 80000 ? 'RIESGOS' : 'COMITE';

      const solicitud = await prisma.solicitudes_credito.create({
        data: {
          cliente_id: cliente.id,
          producto_id: producto.id,
          monto_solicitado: monto,
          plazo_meses: plazo,
          proposito: 'Capital de trabajo',
          ingreso_mensual: Number(cliente.ingreso_mensual),
          antiguedad_laboral: 24 + (i % 60),
          estado: 'DESEMBOLSADA',
          ruta_aprobacion: rutaAprobacion,
          aprobador_id: adminUser?.id,
          fecha_aprobacion: desembolso,
        },
      });

      await prisma.evaluaciones_credito.create({
        data: {
          solicitud_id: solicitud.id,
          ingreso_mensual: Number(cliente.ingreso_mensual),
          antiguedad_meses: 24 + (i % 60),
          historial_score: 70,
          indice_endeudamiento: 25,
          puntaje_total: 72,
          clasificacion: 'ALTO',
          rds_porcentaje: 28,
          rds_clasificacion: 'Verde',
          resultado: 'APROBADO',
        },
      });

      const credito = await prisma.creditos.create({
        data: {
          solicitud_id: solicitud.id,
          cliente_id: cliente.id,
          producto_id: producto.id,
          monto,
          plazo_meses: plazo,
          tea,
          cuota_mensual: cuota,
          saldo_capital: Math.round(monto * 0.6 * 100) / 100,
          estado,
          fecha_desembolso: desembolso,
          fecha_primer_pago: primerPago,
          dias_mora: dias,
          banda_mora: banda,
          desembolsado_por: adminUser?.id,
        },
      });

      const cronograma = await prisma.cronogramas.create({ data: { credito_id: credito.id } });

      // Generate installments
      let saldoPend = monto;
      const cuotasData = [];
      for (let j = 1; j <= plazo; j++) {
        const intVal = Math.round(saldoPend * tasaM * 100) / 100;
        const cap = Math.round((cuota - intVal) * 100) / 100;
        saldoPend = Math.max(0, Math.round((saldoPend - cap) * 100) / 100);
        const fecVenc = new Date(primerPago);
        fecVenc.setMonth(fecVenc.getMonth() + (j - 1));

        cuotasData.push({
          cronograma_id: cronograma.id,
          numero_cuota: j,
          fecha_vencimiento: fecVenc,
          capital: cap,
          interes: intVal,
          cuota_total: cuota,
          saldo_pendiente: saldoPend,
          estado: j <= 6 ? 'PAGADA' : fecVenc < new Date() && dias > 0 ? 'VENCIDA' : 'PENDIENTE',
          monto_pagado: j <= 6 ? cuota : 0,
          fecha_pago: j <= 6 ? fecVenc : null,
        });
      }
      await prisma.cuotas.createMany({ data: cuotasData });

      if (dias > 0) {
        await prisma.recuperaciones.create({
          data: {
            credito_id: credito.id,
            banda_anterior: 'Normal',
            banda_nueva: banda,
            dias_mora: dias,
            saldo_mora: Math.round(monto * 0.6 * 100) / 100,
            tipo_transicion: 'AUTOMATICA',
          },
        });
      }

      created++;
    } catch (e) {
      console.error(`  ⚠ Error seeding credit ${i}:`, e.message);
    }
  }
  console.log(`  ✅ ${created} credits created`);
}

async function main() {
  console.log('\n🚀 Starting Proempresa database seeds...\n');
  const startTime = Date.now();

  try {
    await seedRolesAndPermissions();
    await seedProducts();
    await seedSystemUsers();
    await seedClientes(500);
    await seedCuentas();
    await seedCreditos();

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n✨ Seed completed in ${elapsed}s`);
    console.log('📧 Demo credentials (password: Proempresa2024!):');
    console.log('   admin@proempresa.com.pe   → ADMINISTRADOR');
    console.log('   asesor@proempresa.com.pe  → ASESOR');
    console.log('   jefe@proempresa.com.pe    → JEFE_REGIONAL');
    console.log('   gerencia@proempresa.com.pe → GERENCIA');
    console.log('   cobranza@proempresa.com.pe → COBRANZA');
    console.log('   pedro.garcia@gmail.com    → CLIENTE');
  } catch (e) {
    console.error('❌ Seed error:', e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
