-- =============================================
-- Autor: Andrés Castellanos (C.I. 30.990.283)
-- Bloque 3: Rutas, Topología Vial y Transporte
-- Contenido: datos de prueba: rutas dinámicas (creadas por visitantes)
-- =============================================
SET search_path TO rutas;

-- Va después de 11_datos_3_actores_hector.sql porque una ruta dinámica la crea un visitante
-- (relación crea). Toma los primeros visitantes que existan, sin depender de sus cédulas.
-- Si no hay visitantes cargados, avisa y no inserta nada.
DO $$
DECLARE
    v_visitantes TEXT[][];
    v_tipo  TEXT; v_num TEXT;
    i INTEGER;
    -- nombre de la ruta, origen (estado, municipio), hitos en orden (parroquia, hito), preferencias
    rutas JSONB := '[
      {"estado":"Distrito Capital","municipio":"Libertador","nombre":"Mi tarde en el centro de Caracas",
       "duracion":120,"hora":"14:00","dificultad":1,"prefs":["a pie"],
       "pasos":[["Catedral","Plaza Bolívar"],["Catedral","Casa Natal del Libertador"],["Catedral","Capitolio Nacional"]]},
      {"estado":"Falcón","municipio":"Miranda","nombre":"Coro en bicicleta",
       "duracion":90,"hora":"07:00","dificultad":2,"prefs":["bicicleta","a pie"],
       "pasos":[["San Antonio","Casco Colonial de Coro"],["San Antonio","Catedral de Coro"]]},
      {"estado":"Bolívar","municipio":"Heres","nombre":"Angostura histórica con movilidad adaptada",
       "duracion":80,"hora":"09:30","dificultad":1,"prefs":["vehículo adaptado"],
       "pasos":[["Catedral","Plaza Bolívar de Ciudad Bolívar"],["Catedral","Casa del Congreso de Angostura"]]}
    ]';
    r JSONB; p JSONB; k INTEGER; orden INTEGER;
BEGIN
    IF (SELECT count(*) FROM visitante) = 0 THEN
        RAISE NOTICE 'No hay visitantes cargados: no se insertan rutas dinámicas';
        RETURN;
    END IF;

    i := 0;
    FOR r IN SELECT * FROM jsonb_array_elements(rutas) LOOP
        -- el creador va rotando entre los visitantes existentes
        SELECT tipo_documento, num_documento INTO v_tipo, v_num
          FROM visitante ORDER BY tipo_documento, num_documento
         OFFSET (i % (SELECT count(*) FROM visitante)) LIMIT 1;
        i := i + 1;

        INSERT INTO ruta (nombre_estado, nombre_municipio, nombre_ruta, duracion_estimada, mejor_hora_inicio, nivel_dificultad)
        VALUES (r->>'estado', r->>'municipio', r->>'nombre', (r->>'duracion')::INT, (r->>'hora')::TIME, (r->>'dificultad')::INT);

        INSERT INTO dinamica (nombre_estado, nombre_municipio, nombre_ruta, tipo_doc_creador, num_doc_creador)
        VALUES (r->>'estado', r->>'municipio', r->>'nombre', v_tipo, v_num);

        FOR k IN 0 .. jsonb_array_length(r->'prefs') - 1 LOOP
            INSERT INTO preferencia_transporte_dinamica (nombre_estado, nombre_municipio, nombre_ruta, preferencia_transporte)
            VALUES (r->>'estado', r->>'municipio', r->>'nombre', r->'prefs'->>k);
        END LOOP;

        orden := 0;
        FOR p IN SELECT * FROM jsonb_array_elements(r->'pasos') LOOP
            orden := orden + 1;
            INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden,
                                   estado_hito, municipio_hito, parroquia_hito, nombre_hito)
            VALUES (r->>'estado', r->>'municipio', r->>'nombre', orden,
                    r->>'estado', r->>'municipio', p->>0, p->>1);
        END LOOP;
    END LOOP;
END $$;
