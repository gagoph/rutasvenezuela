-- Ejemplos de modificación (UPDATE y ALTER). Una sección por integrante.
SET search_path TO rutas;

-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: modificaciones de ejemplo
-- =============================================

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

