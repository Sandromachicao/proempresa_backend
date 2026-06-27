-- ============================================================
-- PROEMPRESA - Script 07: Vistas para Reportes
-- ============================================================

\c bd_core_financiero

-- Vista: Cartera en Mora por Banda
CREATE OR REPLACE VIEW vw_cartera_mora AS
SELECT
    c.banda_mora,
    COUNT(c.id)                           AS cantidad_creditos,
    SUM(c.saldo_capital)                  AS saldo_total,
    ROUND(AVG(c.dias_mora)::NUMERIC, 2)   AS dias_mora_promedio,
    ROUND((SUM(c.saldo_capital) / NULLIF((SELECT SUM(saldo_capital) FROM creditos WHERE estado = 'ACTIVO'), 0) * 100)::NUMERIC, 2) AS porcentaje_cartera
FROM creditos c
WHERE c.estado IN ('ACTIVO','JUDICIAL','CASTIGADO')
  AND c.banda_mora != 'Normal'
GROUP BY c.banda_mora
ORDER BY
    CASE c.banda_mora
        WHEN 'Preventiva' THEN 1
        WHEN 'Temprana'   THEN 2
        WHEN 'Tardia'     THEN 3
        WHEN 'Judicial'   THEN 4
        WHEN 'Castigo'    THEN 5
        ELSE 6
    END;

-- Vista: Desembolsos por periodo
CREATE OR REPLACE VIEW vw_desembolsos_periodo AS
SELECT
    DATE_TRUNC('month', fecha_desembolso) AS mes,
    COUNT(id)                             AS cantidad,
    SUM(monto)                            AS monto_total,
    AVG(monto)                            AS monto_promedio,
    SUM(cuota_mensual)                    AS cuotas_mensuales_total
FROM creditos
GROUP BY DATE_TRUNC('month', fecha_desembolso)
ORDER BY mes DESC;

-- Vista: Clientes activos con resumen de productos
CREATE OR REPLACE VIEW vw_clientes_activos AS
SELECT
    cl.id,
    cl.dni,
    cl.nombres || ' ' || cl.apellidos     AS nombre_completo,
    cl.email,
    cl.telefono,
    cl.ingreso_mensual,
    cl.segmento,
    COUNT(DISTINCT cu.id)                  AS num_cuentas,
    COALESCE(SUM(cu.saldo), 0)             AS saldo_total_cuentas,
    COUNT(DISTINCT cr.id)                  AS num_creditos_activos,
    COALESCE(SUM(cr.saldo_capital), 0)     AS deuda_total
FROM clientes cl
LEFT JOIN cuentas cu  ON cu.cliente_id = cl.id AND cu.estado = 'ACTIVA'
LEFT JOIN creditos cr ON cr.cliente_id = cl.id AND cr.estado = 'ACTIVO'
WHERE cl.activo = true
GROUP BY cl.id, cl.dni, cl.nombres, cl.apellidos, cl.email, cl.telefono, cl.ingreso_mensual, cl.segmento;

-- Vista: Dashboard ejecutivo KPIs
CREATE OR REPLACE VIEW vw_dashboard_kpis AS
SELECT
    (SELECT COUNT(*) FROM clientes WHERE activo = true)            AS clientes_activos,
    (SELECT COUNT(*) FROM cuentas WHERE estado = 'ACTIVA')         AS cuentas_activas,
    (SELECT COALESCE(SUM(saldo),0) FROM cuentas WHERE estado='ACTIVA') AS captaciones_total,
    (SELECT COUNT(*) FROM creditos WHERE estado = 'ACTIVO')        AS creditos_activos,
    (SELECT COALESCE(SUM(saldo_capital),0) FROM creditos WHERE estado='ACTIVO') AS cartera_total,
    (SELECT COALESCE(SUM(saldo_capital),0) FROM creditos WHERE estado='ACTIVO' AND banda_mora != 'Normal') AS cartera_mora,
    (SELECT ROUND((
        COALESCE(SUM(saldo_capital) FILTER (WHERE banda_mora != 'Normal'), 0) /
        NULLIF(SUM(saldo_capital), 0) * 100
    )::NUMERIC, 2) FROM creditos WHERE estado = 'ACTIVO')         AS tasa_mora_pct,
    (SELECT COUNT(*) FROM solicitudes_credito WHERE estado = 'PENDIENTE') AS solicitudes_pendientes,
    (SELECT COALESCE(SUM(monto),0) FROM creditos
     WHERE fecha_desembolso >= DATE_TRUNC('month', CURRENT_DATE)) AS desembolsos_mes_actual;

-- Vista: Cuotas vencidas por cliente
CREATE OR REPLACE VIEW vw_cuotas_vencidas AS
SELECT
    cl.dni,
    cl.nombres || ' ' || cl.apellidos     AS cliente,
    cl.telefono,
    cr.id                                  AS credito_id,
    cr.banda_mora,
    cr.dias_mora,
    COUNT(cu.id)                           AS cuotas_vencidas,
    SUM(cu.cuota_total - cu.monto_pagado)  AS monto_en_mora
FROM cuotas cu
JOIN cronogramas cron  ON cron.id = cu.cronograma_id
JOIN creditos cr       ON cr.id = cron.credito_id
JOIN clientes cl       ON cl.id = cr.cliente_id
WHERE cu.estado = 'VENCIDA'
GROUP BY cl.dni, cl.nombres, cl.apellidos, cl.telefono, cr.id, cr.banda_mora, cr.dias_mora
ORDER BY cr.dias_mora DESC;

-- Vista: Solicitudes por estado y ruta
CREATE OR REPLACE VIEW vw_solicitudes_pipeline AS
SELECT
    sc.estado,
    sc.ruta_aprobacion,
    COUNT(sc.id)                          AS cantidad,
    COALESCE(SUM(sc.monto_solicitado), 0) AS monto_total,
    ROUND(AVG(sc.monto_solicitado)::NUMERIC, 2) AS monto_promedio
FROM solicitudes_credito sc
GROUP BY sc.estado, sc.ruta_aprobacion
ORDER BY sc.estado, sc.ruta_aprobacion;

-- Vista: Movimientos recientes (ultimas 24h)
CREATE OR REPLACE VIEW vw_movimientos_recientes AS
SELECT
    m.id,
    m.tipo,
    m.monto,
    m.canal,
    m.created_at,
    c.numero_cuenta,
    cl.nombres || ' ' || cl.apellidos AS cliente
FROM movimientos m
JOIN cuentas c   ON c.id = m.cuenta_id
JOIN clientes cl ON cl.id = c.cliente_id
WHERE m.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY m.created_at DESC;

SELECT 'Vistas creadas correctamente' AS status;
