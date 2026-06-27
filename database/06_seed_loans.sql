-- ============================================================
-- PROEMPRESA - Script 06: Seed 1000 Cuentas y 300 Creditos
-- Mora aproximada 13%
-- ============================================================

\c bd_core_financiero

-- ---- 1000 CUENTAS ----
DO $$
DECLARE
    r RECORD;
    i INTEGER := 1;
    num_cuenta TEXT;
    saldo_inicial DECIMAL;
    prod_ahorro INTEGER;
BEGIN
    SELECT id INTO prod_ahorro FROM productos WHERE nombre = 'Ahorro Libre' LIMIT 1;

    FOR r IN (SELECT id FROM clientes WHERE activo = true ORDER BY created_at LIMIT 500) LOOP
        -- Each client gets 1-2 accounts
        saldo_inicial := 50 + (random() * 9950);
        num_cuenta := LPAD((3000000 + i)::TEXT, 8, '0') || LPAD((i * 7 % 99999)::TEXT, 5, '0');
        num_cuenta := LEFT(num_cuenta, 13);

        INSERT INTO cuentas (numero_cuenta, cliente_id, producto_id, tipo, saldo, saldo_disponible, estado, fecha_apertura)
        VALUES (
            num_cuenta,
            r.id,
            prod_ahorro,
            'AHORRO',
            ROUND(saldo_inicial::NUMERIC, 2),
            ROUND(saldo_inicial::NUMERIC, 2),
            'ACTIVA',
            (CURRENT_DATE - INTERVAL '1 day' * (i % 730))::DATE
        ) ON CONFLICT (numero_cuenta) DO NOTHING;

        -- Second account for ~50% of clients
        IF i % 2 = 0 THEN
            saldo_inicial := 100 + (random() * 4900);
            num_cuenta := LPAD((4000000 + i)::TEXT, 8, '0') || LPAD((i * 13 % 99999)::TEXT, 5, '0');
            num_cuenta := LEFT(num_cuenta, 13);

            INSERT INTO cuentas (numero_cuenta, cliente_id, producto_id, tipo, saldo, saldo_disponible, estado, fecha_apertura)
            VALUES (
                num_cuenta,
                r.id,
                prod_ahorro,
                'AHORRO',
                ROUND(saldo_inicial::NUMERIC, 2),
                ROUND(saldo_inicial::NUMERIC, 2),
                'ACTIVA',
                (CURRENT_DATE - INTERVAL '1 day' * (i % 365))::DATE
            ) ON CONFLICT (numero_cuenta) DO NOTHING;
        END IF;

        i := i + 1;
    END LOOP;
END $$;

-- ---- 300 CREDITOS ----
-- Approx 13% in mora = 39 credits in mora
DO $$
DECLARE
    r RECORD;
    sc_id UUID;
    cr_id UUID;
    cron_id UUID;
    i INTEGER := 1;
    monto DECIMAL;
    plazo INTEGER;
    tea DECIMAL;
    cuota DECIMAL;
    tasa_m DECIMAL;
    desembolso DATE;
    primer_pago DATE;
    dias_atraso INTEGER;
    banda TEXT;
    estado_credito TEXT;
    prod_id INTEGER;
    j INTEGER;
    fec_venc DATE;
    cap DECIMAL;
    int_val DECIMAL;
    saldo_pend DECIMAL;
BEGIN
    FOR r IN (SELECT c.id AS cliente_id, c.ingreso_mensual
              FROM clientes c
              WHERE c.activo = true
              ORDER BY c.created_at
              LIMIT 300) LOOP

        -- Vary product and amount by client index
        IF i <= 100 THEN
            monto := 1000 + (i * 80);       -- 1000-9000 ASESOR
            SELECT id, tasa_interes_tea INTO prod_id, tea FROM productos WHERE nombre = 'Credito Microempresa';
            plazo := 12 + (i % 24);
        ELSIF i <= 200 THEN
            monto := 10001 + (i * 150);     -- 10001-25000 JEFE_REGIONAL
            SELECT id, tasa_interes_tea INTO prod_id, tea FROM productos WHERE nombre = 'Credito Pequena Empresa';
            plazo := 24 + (i % 24);
        ELSE
            monto := 30001 + (i * 200);     -- 30001-50000 RIESGOS
            SELECT id, tasa_interes_tea INTO prod_id, tea FROM productos WHERE nombre = 'Credito Mediana Empresa';
            plazo := 36 + (i % 24);
        END IF;

        tasa_m := tea / 12;
        cuota := ROUND((monto * (tasa_m * POWER(1 + tasa_m, plazo)) / (POWER(1 + tasa_m, plazo) - 1))::NUMERIC, 2);
        desembolso := (CURRENT_DATE - INTERVAL '1 day' * (90 + i * 2))::DATE;
        primer_pago := desembolso + INTERVAL '1 month';

        -- ~13% en mora (i > 260)
        IF i > 260 THEN
            dias_atraso := 15 + ((i - 260) * 5); -- 15 to 200+ dias
            IF dias_atraso <= 30 THEN banda := 'Preventiva'; estado_credito := 'ACTIVO';
            ELSIF dias_atraso <= 60 THEN banda := 'Temprana'; estado_credito := 'ACTIVO';
            ELSIF dias_atraso <= 120 THEN banda := 'Tardia'; estado_credito := 'ACTIVO';
            ELSIF dias_atraso <= 179 THEN banda := 'Judicial'; estado_credito := 'JUDICIAL';
            ELSE banda := 'Castigo'; estado_credito := 'CASTIGADO';
            END IF;
        ELSE
            dias_atraso := 0;
            banda := 'Normal';
            estado_credito := 'ACTIVO';
        END IF;

        -- Create solicitud
        INSERT INTO solicitudes_credito (cliente_id, producto_id, monto_solicitado, plazo_meses,
            proposito, ingreso_mensual, antiguedad_laboral, estado, ruta_aprobacion,
            aprobador_id, fecha_aprobacion)
        VALUES (
            r.cliente_id, prod_id, monto, plazo,
            'Capital de trabajo', r.ingreso_mensual, 24 + (i % 60),
            'DESEMBOLSADA',
            CASE WHEN monto <= 10000 THEN 'ASESOR'
                 WHEN monto <= 30000 THEN 'JEFE_REGIONAL'
                 WHEN monto <= 80000 THEN 'RIESGOS'
                 ELSE 'COMITE' END,
            '10000000-0000-0000-0000-000000000001',
            desembolso
        ) RETURNING id INTO sc_id;

        -- Create evaluacion
        INSERT INTO evaluaciones_credito (solicitud_id, ingreso_mensual, antiguedad_meses,
            historial_score, indice_endeudamiento, puntaje_total, clasificacion,
            rds_porcentaje, rds_clasificacion, resultado)
        VALUES (sc_id, r.ingreso_mensual, 24 + (i % 60), 70, 25, 72, 'ALTO', 28, 'Verde', 'APROBADO');

        -- Create credito
        INSERT INTO creditos (solicitud_id, cliente_id, producto_id, monto, plazo_meses,
            tea, cuota_mensual, saldo_capital, estado, fecha_desembolso, fecha_primer_pago,
            dias_mora, banda_mora, desembolsado_por)
        VALUES (
            sc_id, r.cliente_id, prod_id, monto, plazo, tea, cuota,
            ROUND((monto * 0.6)::NUMERIC, 2),   -- ~60% remaining capital
            estado_credito, desembolso, primer_pago,
            dias_atraso, banda,
            '10000000-0000-0000-0000-000000000001'
        ) RETURNING id INTO cr_id;

        -- Create cronograma
        INSERT INTO cronogramas (credito_id) VALUES (cr_id) RETURNING id INTO cron_id;

        -- Create cuotas (simplified - first 6 paid, rest pending/overdue)
        saldo_pend := monto;
        FOR j IN 1..plazo LOOP
            int_val := ROUND((saldo_pend * tasa_m)::NUMERIC, 2);
            cap := ROUND((cuota - int_val)::NUMERIC, 2);
            saldo_pend := GREATEST(0, saldo_pend - cap);
            fec_venc := primer_pago + INTERVAL '1 month' * (j - 1);

            INSERT INTO cuotas (cronograma_id, numero_cuota, fecha_vencimiento,
                capital, interes, cuota_total, saldo_pendiente, estado, monto_pagado, fecha_pago)
            VALUES (
                cron_id, j, fec_venc, cap, int_val, cuota, saldo_pend,
                CASE WHEN j <= 6 THEN 'PAGADA'
                     WHEN fec_venc < CURRENT_DATE AND dias_atraso > 0 THEN 'VENCIDA'
                     ELSE 'PENDIENTE' END,
                CASE WHEN j <= 6 THEN cuota ELSE 0 END,
                CASE WHEN j <= 6 THEN fec_venc ELSE NULL END
            );
        END LOOP;

        -- Record mora transitions for delinquent credits
        IF dias_atraso > 0 THEN
            INSERT INTO recuperaciones (credito_id, banda_anterior, banda_nueva, dias_mora, saldo_mora, tipo_transicion)
            VALUES (cr_id, 'Normal', banda, dias_atraso, monto * 0.6, 'AUTOMATICA');
        END IF;

        i := i + 1;
    END LOOP;
END $$;

SELECT COUNT(*) AS total_cuentas FROM cuentas;
SELECT COUNT(*) AS total_creditos FROM creditos;
SELECT COUNT(*) AS creditos_mora FROM creditos WHERE banda_mora != 'Normal';
SELECT ROUND((COUNT(*) FILTER (WHERE banda_mora != 'Normal')::DECIMAL / COUNT(*)) * 100, 2) AS tasa_mora_pct FROM creditos;
