-- ============================================================
-- PROEMPRESA - Script 05: Seed Productos y 500 Clientes
-- ============================================================

\c bd_core_financiero

-- ---- PRODUCTOS ----
INSERT INTO productos (nombre, tipo, tasa_interes_tea, tasa_seguro, descripcion, monto_minimo, monto_maximo, plazo_min_meses, plazo_max_meses) VALUES
('Ahorro Libre', 'AHORRO', 0.0350, 0, 'Cuenta de ahorro con libre disponibilidad y tasa 3.5% TEA', 0, NULL, NULL, NULL),
('Ahorro Emprendedor', 'AHORRO', 0.0450, 0, 'Cuenta de ahorro para emprendedores con tasa 4.5% TEA', 0, NULL, NULL, NULL),
('Credito Microempresa', 'CREDITO', 0.3200, 0.0030, 'Credito para microempresas hasta S/ 30,000', 500, 30000, 6, 48),
('Credito Pequena Empresa', 'CREDITO', 0.2800, 0.0025, 'Credito para pequenas empresas hasta S/ 80,000', 10001, 80000, 12, 60),
('Credito Mediana Empresa', 'CREDITO', 0.2400, 0.0020, 'Credito para medianas empresas sin limite', 30001, 300000, 12, 84),
('Credito Personal', 'CREDITO', 0.3500, 0.0035, 'Credito personal de libre disponibilidad', 500, 20000, 3, 36),
('Credito Vehicular', 'CREDITO', 0.2200, 0.0040, 'Credito para compra de vehiculo', 10000, 150000, 12, 60),
('Ahorro Plazo Fijo', 'AHORRO', 0.0600, 0, 'Deposito a plazo fijo con tasa preferencial 6% TEA', 1000, NULL, 3, 24)
ON CONFLICT DO NOTHING;

-- ---- FUNCION PARA GENERAR 500 CLIENTES ----
DO $$
DECLARE
    nombres_m TEXT[] := ARRAY['Juan','Carlos','Luis','Pedro','Jose','Miguel','Roberto','Fernando','Manuel','Jorge',
                               'Antonio','Francisco','Victor','Eduardo','Ricardo','Alejandro','Daniel','Diego','Mario','Hugo'];
    nombres_f TEXT[] := ARRAY['Maria','Rosa','Ana','Carmen','Elena','Patricia','Sandra','Lucia','Isabel','Claudia',
                               'Margarita','Gabriela','Sofia','Valeria','Jessica','Natalia','Andrea','Monica','Carla','Paola'];
    apellidos1 TEXT[] := ARRAY['Garcia','Rodriguez','Martinez','Lopez','Gonzalez','Perez','Sanchez','Torres','Ramirez','Flores',
                                'Rivera','Cruz','Morales','Reyes','Herrera','Medina','Vargas','Castillo','Mendoza','Ramos'];
    apellidos2 TEXT[] := ARRAY['Quispe','Mamani','Huanca','Condori','Cusi','Apaza','Vilca','Ccoa','Yapo','Puma',
                                'Ruiz','Vega','Ortiz','Mora','Salinas','Castro','Fuentes','Leon','Cortez','Rojas'];
    empleadores TEXT[] := ARRAY['Bodega El Buen Sabor','Transportes Lima Sur','Carpinteria Moderna','Confecciones Peru',
                                 'Ferreteria El Constructor','Panaderia San Martin','Taller Automotriz','Farmacia Popular',
                                 'Restaurant El Criollo','Libreria Escolar','Empresa Constructora SAC','Tienda de Abarrotes',
                                 'Servicios Generales EIRL','Comercio Electronico','Independiente'];
    i INTEGER;
    dni_base BIGINT := 10000000;
    nombre_completo TEXT;
    sexo INTEGER;
    ingreso DECIMAL;
    antig INTEGER;
    fecha_nac DATE;
    edad INTEGER;
BEGIN
    FOR i IN 1..500 LOOP
        sexo := (i % 2);
        IF sexo = 0 THEN
            nombre_completo := nombres_m[1 + (i % array_length(nombres_m, 1))];
        ELSE
            nombre_completo := nombres_f[1 + (i % array_length(nombres_f, 1))];
        END IF;

        -- Distribute income across segments
        IF i <= 100 THEN
            ingreso := 800 + (i * 15);   -- 800-2300 (micro bajos)
        ELSIF i <= 250 THEN
            ingreso := 2300 + (i * 8);   -- 2300-4300 (micro medios)
        ELSIF i <= 400 THEN
            ingreso := 4300 + (i * 12);  -- 4300-8100 (pequena)
        ELSE
            ingreso := 8000 + (i * 20);  -- 8000-18000 (mediana/grande)
        END IF;

        antig := 3 + (i % 120); -- 3-122 months
        edad := 22 + (i % 40);  -- 22-61 years old
        fecha_nac := (CURRENT_DATE - INTERVAL '1 year' * edad - INTERVAL '1 day' * (i % 365))::DATE;

        INSERT INTO clientes (
            dni, nombres, apellidos, fecha_nacimiento, direccion, telefono, email,
            ingreso_mensual, empleador, antiguedad_laboral_meses, segmento, activo
        ) VALUES (
            LPAD((dni_base + i)::TEXT, 8, '0'),
            nombre_completo,
            apellidos1[1 + (i % array_length(apellidos1, 1))] || ' ' || apellidos2[1 + ((i+3) % array_length(apellidos2, 1))],
            fecha_nac,
            'Jr. ' || apellidos1[1 + (i % array_length(apellidos1,1))] || ' ' || (100 + i % 900)::TEXT || ', Lima',
            '9' || LPAD((10000000 + i * 7)::TEXT, 8, '0'),
            'cliente' || (dni_base + i) || '@email.com',
            ROUND(ingreso::NUMERIC, 2),
            empleadores[1 + (i % array_length(empleadores, 1))],
            antig,
            CASE WHEN ingreso < 2000 THEN 'MICRO'
                 WHEN ingreso < 5000 THEN 'MICRO'
                 WHEN ingreso < 10000 THEN 'PYME'
                 ELSE 'CORPORATIVO' END,
            true
        ) ON CONFLICT (dni) DO NOTHING;
    END LOOP;
END $$;

SELECT COUNT(*) AS total_clientes FROM clientes;
SELECT 'Clientes insertados correctamente' AS status;
