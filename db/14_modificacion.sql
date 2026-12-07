-- Ejemplos de modificación (UPDATE y ALTER). Una sección por integrante.
SET search_path TO rutas;

-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: modificaciones de ejemplo
-- =============================================
-- 1. Un hito entra temporalmente en restauración (R33: estado operativo permitido).
UPDATE hito
SET estado_operativo = 'en restauración'
WHERE nombre_estado    = 'Distrito Capital'
  AND nombre_municipio = 'Libertador'
  AND nombre_parroquia = 'Catedral'
  AND nombre_hito      = 'Casa Natal del Libertador';

-- 2. El Panteón Nacional extiende su horario de atención los sábados hasta las 17:00
--    (R42 y R43: apertura < cierre y sin solapamiento).
UPDATE horario_hito
SET hora_cierre = '17:00'
WHERE nombre_estado    = 'Distrito Capital'
  AND nombre_municipio = 'Libertador'
  AND nombre_parroquia = 'Altagracia'
  AND nombre_hito      = 'Panteón Nacional'
  AND dia_semana       = 'sábado'
  AND hora_apertura    = '09:00';

-- 3. Se extiende 30 minutos la Retreta de la Banda Marcial en Plaza Bolívar (R44: inicio < fin).
UPDATE evento
SET fecha_hora_fin = '2026-12-13 12:30:00',
    descripcion    = 'Concierto dominical al aire libre con repertorio tradicional venezolano y cierre con himnos regionales.'
WHERE nombre_estado     = 'Distrito Capital'
  AND nombre_municipio  = 'Libertador'
  AND nombre_parroquia  = 'Catedral'
  AND nombre_hito       = 'Plaza Bolívar'
  AND nombre_evento     = 'Retreta de la Banda Marcial Caracas'
  AND fecha_hora_inicio = '2026-12-13 10:00:00';

-- 4. Calibración de Realidad Aumentada: se amplía el radio de activación y la escala
--    del modelo 3D de la Plaza Bolívar (R37: radio y escala positivos).
UPDATE punto_anclaje
SET radio_activacion = 30.00,
    escala           = 1.150
WHERE nombre_estado    = 'Distrito Capital'
  AND nombre_municipio = 'Libertador'
  AND nombre_parroquia = 'Catedral'
  AND nombre_hito      = 'Plaza Bolívar'
  AND num_anclaje      = 1;

-- 5. Se actualiza la descripción de la categoría histórica.
UPDATE categoria
SET descripcion = 'Sitios, monumentos y recorridos vinculados a hechos y próceres clave de la historia de Venezuela.'
WHERE nombre_categoria = 'histórica';

-- ---------------------------------------------
-- ALTER: cambios de estructura y documentación en el catálogo
-- ---------------------------------------------

-- 1. Se agrega un enlace opcional al sitio web oficial de cada hito, validando formato URL.
ALTER TABLE hito ADD COLUMN sitio_web VARCHAR(200);
ALTER TABLE hito ADD CONSTRAINT ck_hito_sitio_web
    CHECK (sitio_web IS NULL OR sitio_web ~ '^https?://.+');

-- 2. Valor por defecto para la descripción de eventos culturales cuando no se indique.
ALTER TABLE evento ALTER COLUMN descripcion SET DEFAULT 'Actividad cultural abierta al público.';

-- 3. Nueva validación: la altitud respecto al suelo de un punto de anclaje RA no puede ser negativa.
ALTER TABLE punto_anclaje ADD CONSTRAINT ck_punto_anclaje_altitud_suelo
    CHECK (altitud_suelo >= 0);

-- 4. Documentación dentro de la base (visible con \d+ en psql o en Supabase).
COMMENT ON TABLE hito          IS 'Puntos de interés patrimoniales, culturales o naturales con coordenadas 3D (R33, R35, R45, R61).';
COMMENT ON TABLE punto_anclaje IS 'Anclajes geoespaciales de Realidad Aumentada asociados a hitos (R35 a R37).';
COMMENT ON TABLE experiencia   IS 'Paquetes promocionales con vigencia, cupos y guía adscrito a la ruta (R38, R46 a R51).';
COMMENT ON TABLE credencial    IS 'Pases digitales de acceso con canje único y validación por comercio o guía (R39 a R41, R52 a R60).';

-- =============================================
-- Autor: Andrés Castellanos (C.I. 30.990.283)
-- Bloque 3: Rutas, Topología Vial y Transporte
-- Contenido: modificaciones de ejemplo
-- =============================================

-- ALTER: se agrega una columna opcional para anotar observaciones del estado físico de cada tramo
ALTER TABLE tramo ADD COLUMN observaciones VARCHAR(200);

-- UPDATE: ajuste de tarifa de las paradas de autobús urbano (+10 %)
UPDATE parada SET tarifa_basica = ROUND(tarifa_basica * 1.10, 2)
 WHERE modalidad = 'autobús urbano';

-- UPDATE: un tramo entra en mantenimiento; sus paradas activas pasan solas a "en mantenimiento"
-- (trigger trg_tramo_cierre_paradas) y se anota la causa.
UPDATE tramo SET estado = 'cierre total por mantenimiento',
                 observaciones = 'Reparación de la calzada'
 WHERE cod_via = 7 AND num_tramo = 1;

-- UPDATE: se corrige la dificultad de una ruta
UPDATE ruta SET nivel_dificultad = 3
 WHERE nombre_estado = 'Mérida' AND nombre_municipio = 'Libertador' AND nombre_ruta = 'Ruta del Teleférico';

-- Reordenamiento de pasos con el procedimiento (sin dejar huecos): la parada del Capitolio
-- pasa de la posición 3 a la 5.
CALL sp_mover_paso('Distrito Capital', 'Libertador', 'Centro Histórico', 3, 5);

-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: modificaciones de ejemplo
-- =============================================
-- OJO: todo lo de esta sección es de DEMOSTRACIÓN. Son cambios inventados sobre los
-- datos de prueba (archivos 11 y 13) para mostrar scripts de modificación (UPDATE y
-- ALTER) y los triggers del bloque 1 en acción. La app no usa este archivo: cuando
-- alguien edita algo en las pantallas, la app hace sus propios UPDATE.
--
-- Datos de prueba que esta sección espera encontrar:
--   visitante   ('cédula', '18456789')    María Fernanda Rodríguez
--   visitante   ('pasaporte', 'C4F7K21')  Lukas Schneider, contraseña 'Lukas2026'
--   guia        ('0457-DC', 'GL-2023-1182')  José Gregorio Pérez
--   comercio    'J-40123456-7'  Café Casco Histórico, C.A., con horario el sábado desde las 08:00
--   institucion 'G-20004567-1'  Fundación Centro Histórico de Caracas
--   incidencia  2  activa, severidad 'medio'
--   incidencia  3  preliminar (la reportó un visitante), con fecha estimada de hoy en adelante
--   recorrido   de María Fernanda iniciado el 2026-12-06 09:00, todavía sin fecha de fin

-- ---------------------------------------------
-- UPDATE: historias de la plataforma
-- ---------------------------------------------

-- 1. Una institución confirma una incidencia que reportó un visitante:
--    pasa de 'preliminar' a 'activo' (R21, R23, R24 y R31).
UPDATE incidencia
SET estado          = 'activo',
    rif_inst_conf   = 'G-20004567-1',
    fecha_hora_conf = (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0)
WHERE num_reporte = 3;

-- 2. Días después, la misma institución la cierra: pasa a 'resuelto' (R22, R23 y R31).
UPDATE incidencia
SET estado          = 'resuelto',
    rif_inst_cier   = 'G-20004567-1',
    fecha_hora_cier = (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0)
WHERE num_reporte = 3;

-- 3. Una incidencia activa empeora: la institución sube su severidad.
UPDATE incidencia
SET severidad = 'crítico'
WHERE num_reporte = 2;

-- 4. María Fernanda termina el recorrido que tenía en curso.
--    Desde ahora ese recorrido ya se puede evaluar (R25 y R27).
UPDATE recorrido
SET fecha_hora_fin = '2026-12-06 13:30'
WHERE tipo_documento = 'cédula' AND num_documento = '18456789'
  AND fecha_hora_inicio = '2026-12-06 09:00';

-- 5. José Gregorio sube su tarifa un 10 % y cambia su zona asignada (R5: la tarifa sigue > 0).
UPDATE guia
SET tarifa_horaria = ROUND(tarifa_horaria * 1.10, 2),
    zona           = 'Casco Histórico de Caracas y Parque Nacional Waraira Repano'
WHERE num_rtn = '0457-DC' AND cod_licencia = 'GL-2023-1182';

-- 6. El Café Casco Histórico abre el sábado hasta las 16:00 (R12 y R13: sin solaparse).
UPDATE horario_comercio
SET hora_cierr = '16:00'
WHERE rif = 'J-40123456-7' AND dia_semana = 'sábado' AND hora_apert = '08:00';

-- 7. María Fernanda cambia su correo.
UPDATE visitante
SET correo = 'mariafernanda.rodriguez@correo.com.ve'
WHERE tipo_documento = 'cédula' AND num_documento = '18456789';

-- 8. Lukas cambia su contraseña con el procedimiento (comprueba la actual y cifra la nueva).
--    CALL no acepta una subconsulta como argumento: primero se busca su id_usuario.
DO $$
DECLARE
    v_id_usuario INTEGER;
BEGIN
    SELECT id_usuario INTO v_id_usuario
    FROM visitante
    WHERE tipo_documento = 'pasaporte' AND num_documento = 'C4F7K21';

    -- Si todavía no están cargados los datos de prueba, solo avisa y sigue.
    IF v_id_usuario IS NULL THEN
        RAISE NOTICE 'No existe el visitante C4F7K21 (¿faltan los datos de prueba?): se omite el cambio de contraseña.';
    ELSE
        CALL sp_cambiar_contrasena(v_id_usuario, 'Lukas2026', 'Berlin2026');
    END IF;
END;
$$;

-- ---------------------------------------------
-- ALTER: cambios de estructura
-- ---------------------------------------------

-- 1. Si la app no manda la fecha de una evaluación, se usa la de hoy (en Caracas: el servidor
--    de Supabase está en UTC y de noche CURRENT_DATE ya sería mañana).
ALTER TABLE evaluacion ALTER COLUMN fecha_emision
    SET DEFAULT (now() AT TIME ZONE 'America/Caracas')::DATE;

-- 2. Si no se indica cuándo se detectó una incidencia, se usa el momento del reporte (hora de Caracas).
ALTER TABLE incidencia ALTER COLUMN fecha_hora_deteccion
    SET DEFAULT (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0);

-- 3. Nueva validación: el correo del visitante debe tener forma de correo (algo@algo.algo).
--    Se agrega después de cargar los datos: PostgreSQL revisa las filas que ya existen.
ALTER TABLE visitante ADD CONSTRAINT ck_visitante_correo
    CHECK (correo ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');

-- 4. Documentación dentro de la base (se ve con \d+ en psql o en el panel de Supabase).
COMMENT ON TABLE usuario     IS 'Categoría (unión) de los cuatro actores; guarda la contraseña cifrada con bcrypt (Decisión 38).';
COMMENT ON TABLE incidencia  IS 'Incidencias sobre un hito o un tramo; ciclo preliminar → activo → resuelto (R19 a R24).';
COMMENT ON TABLE evaluacion  IS 'Reseña de un recorrido completado o de una visita (R26 y R27).';
COMMENT ON COLUMN comercio.distancia_inicio IS 'Metros desde el nodo inicial del tramo; entre 0 y la longitud del tramo (R14).';
