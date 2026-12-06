-- =============================================
-- Autor: Andrés Castellanos (C.I. 30.990.283)
-- Bloque 3: Rutas, Topología Vial y Transporte
-- Contenido: funciones, procedimientos y triggers en PL/pgSQL
-- =============================================
SET search_path TO rutas;

-- Nombres: fn_<qué_hace>, sp_<qué_hace>, trg_<tabla>_<acción> (función del trigger: fn_trg_<tabla>_<acción>).
-- Mensajes de error claros en español: RAISE EXCEPTION '...';

-- =============================================================================
-- LOTE 1: correlativo de tramos, paradas/accesos vs. tramo, pasos sin huecos
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Decisión de modelado: el número de tramo es un correlativo asignado por el
-- sistema dentro de cada vía (1, 2, 3...). Si se omite (NULL), se asigna el
-- siguiente; si se indica, debe ser exactamente el siguiente.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_tramo_correlativo() RETURNS trigger AS $$
DECLARE
    v_siguiente INTEGER;
BEGIN
    -- Evita que dos inserciones simultáneas en la misma vía tomen el mismo número
    PERFORM pg_advisory_xact_lock(hashtext('tramo'), NEW.cod_via);

    SELECT COALESCE(MAX(num_tramo), 0) + 1 INTO v_siguiente
      FROM tramo WHERE cod_via = NEW.cod_via;

    IF NEW.num_tramo IS NULL THEN
        NEW.num_tramo := v_siguiente;
    ELSIF NEW.num_tramo <> v_siguiente THEN
        RAISE EXCEPTION 'El número de tramo de la vía % debe ser el correlativo %, no %',
            NEW.cod_via, v_siguiente, NEW.num_tramo;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tramo_correlativo
    BEFORE INSERT ON tramo
    FOR EACH ROW EXECUTE FUNCTION fn_trg_tramo_correlativo();

-- -----------------------------------------------------------------------------
-- Restricción 83: una parada situada en un tramo con cierre total por
-- mantenimiento no puede estar activa.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_parada_tramo_cerrado() RETURNS trigger AS $$
DECLARE
    v_estado_tramo VARCHAR;
BEGIN
    SELECT estado INTO v_estado_tramo
      FROM tramo WHERE cod_via = NEW.cod_via AND num_tramo = NEW.num_tramo;

    IF v_estado_tramo = 'cierre total por mantenimiento'
       AND NEW.estado_disponibilidad = 'activa' THEN
        RAISE EXCEPTION 'La parada % no puede estar activa: su tramo (vía %, tramo %) tiene cierre total por mantenimiento',
            NEW.cod_terminal, NEW.cod_via, NEW.num_tramo;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_parada_tramo_cerrado
    BEFORE INSERT OR UPDATE OF estado_disponibilidad, cod_via, num_tramo ON parada
    FOR EACH ROW EXECUTE FUNCTION fn_trg_parada_tramo_cerrado();

-- Restricción 83 (lado del tramo): al cerrar un tramo, sus paradas activas pasan
-- automáticamente a "en mantenimiento" para que la regla siga cumpliéndose.
CREATE OR REPLACE FUNCTION fn_trg_tramo_cierre_paradas() RETURNS trigger AS $$
BEGIN
    IF NEW.estado = 'cierre total por mantenimiento'
       AND OLD.estado IS DISTINCT FROM NEW.estado THEN
        UPDATE parada
           SET estado_disponibilidad = 'en mantenimiento'
         WHERE cod_via = NEW.cod_via AND num_tramo = NEW.num_tramo
           AND estado_disponibilidad = 'activa';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tramo_cierre_paradas
    AFTER UPDATE OF estado ON tramo
    FOR EACH ROW EXECUTE FUNCTION fn_trg_tramo_cierre_paradas();

-- -----------------------------------------------------------------------------
-- Restricción 84: la distancia desde el inicio del tramo está entre 0 y la
-- longitud del tramo (aplica a PARADA y a ACCEDE_POR).
-- La restricción 84 de comercio (restricción 14) es del bloque de Héctor.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_distancia_en_tramo() RETURNS trigger AS $$
DECLARE
    v_longitud NUMERIC;
BEGIN
    SELECT longitud INTO v_longitud
      FROM tramo WHERE cod_via = NEW.cod_via AND num_tramo = NEW.num_tramo;

    IF NEW.distancia_inicio < 0 OR NEW.distancia_inicio > v_longitud THEN
        RAISE EXCEPTION 'La distancia desde el inicio del tramo (%) debe estar entre 0 y la longitud del tramo (%) [vía %, tramo %]',
            NEW.distancia_inicio, v_longitud, NEW.cod_via, NEW.num_tramo;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_parada_distancia
    BEFORE INSERT OR UPDATE OF distancia_inicio, cod_via, num_tramo ON parada
    FOR EACH ROW EXECUTE FUNCTION fn_trg_distancia_en_tramo();

CREATE TRIGGER trg_accede_por_distancia
    BEFORE INSERT OR UPDATE OF distancia_inicio, cod_via, num_tramo ON accede_por
    FOR EACH ROW EXECUTE FUNCTION fn_trg_distancia_en_tramo();

-- Restricción 84 (lado del tramo): no se puede acortar un tramo por debajo de la
-- distancia de alguna de sus paradas o accesos de hitos.
CREATE OR REPLACE FUNCTION fn_trg_tramo_longitud() RETURNS trigger AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM parada
                WHERE cod_via = NEW.cod_via AND num_tramo = NEW.num_tramo
                  AND distancia_inicio > NEW.longitud)
       OR EXISTS (SELECT 1 FROM accede_por
                   WHERE cod_via = NEW.cod_via AND num_tramo = NEW.num_tramo
                     AND distancia_inicio > NEW.longitud) THEN
        RAISE EXCEPTION 'No se puede reducir la longitud del tramo a %: hay paradas o accesos de hitos ubicados más allá de esa distancia [vía %, tramo %]',
            NEW.longitud, NEW.cod_via, NEW.num_tramo;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tramo_longitud
    BEFORE UPDATE OF longitud ON tramo
    FOR EACH ROW EXECUTE FUNCTION fn_trg_tramo_longitud();

-- -----------------------------------------------------------------------------
-- Restricción 78: el orden de los pasos de una ruta no tiene huecos.
--   * Al insertar/mover un paso con orden > 1, debe existir el orden anterior.
--   * No se puede borrar un paso si existe otro con el orden siguiente
--     (se puede borrar siempre el último). Al borrar la ruta completa (cascada)
--     se permite, porque la ruta ya no existe.
-- Para reordenar pasos en bloque se usará un procedimiento (sp_reordenar_pasos).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_paso_ruta_sin_huecos() RETURNS trigger AS $$
BEGIN
    -- sp_mover_paso reordena varios pasos a la vez y valida el resultado final
    IF current_setting('rutas.reordenando', true) = 'on' THEN
        RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    END IF;

    IF TG_OP = 'DELETE' THEN
        -- Borrado en cascada de la ruta: se permite
        IF NOT EXISTS (SELECT 1 FROM ruta
                        WHERE nombre_estado = OLD.nombre_estado
                          AND nombre_municipio = OLD.nombre_municipio
                          AND nombre_ruta = OLD.nombre_ruta) THEN
            RETURN OLD;
        END IF;
        IF EXISTS (SELECT 1 FROM paso_ruta
                    WHERE nombre_estado = OLD.nombre_estado
                      AND nombre_municipio = OLD.nombre_municipio
                      AND nombre_ruta = OLD.nombre_ruta
                      AND orden = OLD.orden + 1) THEN
            RAISE EXCEPTION 'No se puede eliminar el paso % de la ruta "%": dejaría un hueco en el orden (elimine primero los pasos posteriores)',
                OLD.orden, OLD.nombre_ruta;
        END IF;
        RETURN OLD;
    END IF;

    IF NEW.orden > 1 AND NOT EXISTS (
            SELECT 1 FROM paso_ruta
             WHERE nombre_estado = NEW.nombre_estado
               AND nombre_municipio = NEW.nombre_municipio
               AND nombre_ruta = NEW.nombre_ruta
               AND orden = NEW.orden - 1) THEN
        RAISE EXCEPTION 'El paso % de la ruta "%" deja un hueco: no existe el paso %',
            NEW.orden, NEW.nombre_ruta, NEW.orden - 1;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_paso_ruta_sin_huecos
    BEFORE INSERT OR UPDATE OF orden ON paso_ruta
    FOR EACH ROW EXECUTE FUNCTION fn_trg_paso_ruta_sin_huecos();

CREATE TRIGGER trg_paso_ruta_sin_huecos_borrado
    BEFORE DELETE ON paso_ruta
    FOR EACH ROW EXECUTE FUNCTION fn_trg_paso_ruta_sin_huecos();

-- =============================================================================
-- LOTE 2: mínimos obligatorios (restricciones de participación total)
-- Son CONSTRAINT TRIGGER diferidos: se verifican al confirmar la transacción
-- (COMMIT), de modo que el padre y sus hijos obligatorios se puedan crear en la
-- misma transacción. La aplicación debe crear estos grupos dentro de una
-- transacción (BEGIN ... COMMIT).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Restricción 88: toda vía tiene al menos un tramo.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_via_minimo_tramo() RETURNS trigger AS $$
DECLARE
    v_cod INTEGER := CASE WHEN TG_OP = 'DELETE' THEN OLD.cod_via ELSE NEW.cod_via END;
BEGIN
    IF EXISTS (SELECT 1 FROM via WHERE cod_via = v_cod)
       AND NOT EXISTS (SELECT 1 FROM tramo WHERE cod_via = v_cod) THEN
        RAISE EXCEPTION 'La vía % debe tener al menos un tramo', v_cod;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_via_minimo_tramo
    AFTER INSERT ON via
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_via_minimo_tramo();

CREATE CONSTRAINT TRIGGER trg_tramo_minimo_por_via
    AFTER DELETE ON tramo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_via_minimo_tramo();

-- -----------------------------------------------------------------------------
-- Restricción 87 (parte tramo): todo tramo tiene al menos un modo permitido.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_tramo_minimo_modo() RETURNS trigger AS $$
DECLARE
    v_via   INTEGER := CASE WHEN TG_OP = 'DELETE' THEN OLD.cod_via   ELSE NEW.cod_via   END;
    v_tramo INTEGER := CASE WHEN TG_OP = 'DELETE' THEN OLD.num_tramo ELSE NEW.num_tramo END;
BEGIN
    IF EXISTS (SELECT 1 FROM tramo WHERE cod_via = v_via AND num_tramo = v_tramo)
       AND NOT EXISTS (SELECT 1 FROM modo_permitido_tramo
                        WHERE cod_via = v_via AND num_tramo = v_tramo) THEN
        RAISE EXCEPTION 'El tramo % de la vía % debe tener al menos un modo de recorrido permitido',
            v_tramo, v_via;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_tramo_minimo_modo
    AFTER INSERT ON tramo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_tramo_minimo_modo();

CREATE CONSTRAINT TRIGGER trg_modo_permitido_minimo
    AFTER DELETE ON modo_permitido_tramo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_tramo_minimo_modo();

-- -----------------------------------------------------------------------------
-- Restricción 87 (parte ruta dinámica): toda ruta dinámica tiene al menos una
-- preferencia de transporte.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_dinamica_minimo_preferencia() RETURNS trigger AS $$
DECLARE
    v_est VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_estado    ELSE NEW.nombre_estado    END;
    v_mun VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_municipio ELSE NEW.nombre_municipio END;
    v_rut VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_ruta      ELSE NEW.nombre_ruta      END;
BEGIN
    IF EXISTS (SELECT 1 FROM dinamica WHERE nombre_estado = v_est
                  AND nombre_municipio = v_mun AND nombre_ruta = v_rut)
       AND NOT EXISTS (SELECT 1 FROM preferencia_transporte_dinamica
                        WHERE nombre_estado = v_est AND nombre_municipio = v_mun
                          AND nombre_ruta = v_rut) THEN
        RAISE EXCEPTION 'La ruta dinámica "%" debe tener al menos una preferencia de transporte', v_rut;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_dinamica_minimo_preferencia
    AFTER INSERT ON dinamica
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_dinamica_minimo_preferencia();

CREATE CONSTRAINT TRIGGER trg_preferencia_minimo
    AFTER DELETE ON preferencia_transporte_dinamica
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_dinamica_minimo_preferencia();

-- -----------------------------------------------------------------------------
-- Restricción 85: toda ruta es fija o dinámica, pero no ambas.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_ruta_fija_o_dinamica() RETURNS trigger AS $$
DECLARE
    v_est VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_estado    ELSE NEW.nombre_estado    END;
    v_mun VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_municipio ELSE NEW.nombre_municipio END;
    v_rut VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_ruta      ELSE NEW.nombre_ruta      END;
    v_tipos INTEGER;
BEGIN
    -- Si la ruta ya no existe (borrado en cascada), no hay nada que verificar
    IF NOT EXISTS (SELECT 1 FROM ruta WHERE nombre_estado = v_est
                      AND nombre_municipio = v_mun AND nombre_ruta = v_rut) THEN
        RETURN NULL;
    END IF;

    SELECT (SELECT count(*) FROM fija
             WHERE nombre_estado = v_est AND nombre_municipio = v_mun AND nombre_ruta = v_rut)
         + (SELECT count(*) FROM dinamica
             WHERE nombre_estado = v_est AND nombre_municipio = v_mun AND nombre_ruta = v_rut)
      INTO v_tipos;

    IF v_tipos = 0 THEN
        RAISE EXCEPTION 'La ruta "%" debe ser fija o dinámica', v_rut;
    ELSIF v_tipos > 1 THEN
        RAISE EXCEPTION 'La ruta "%" no puede ser fija y dinámica a la vez', v_rut;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_ruta_fija_o_dinamica
    AFTER INSERT ON ruta
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_ruta_fija_o_dinamica();

CREATE CONSTRAINT TRIGGER trg_fija_tipo_ruta
    AFTER INSERT OR DELETE ON fija
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_ruta_fija_o_dinamica();

CREATE CONSTRAINT TRIGGER trg_dinamica_tipo_ruta
    AFTER INSERT OR DELETE ON dinamica
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_ruta_fija_o_dinamica();

-- -----------------------------------------------------------------------------
-- Restricción 86: toda ruta tiene al menos dos pasos (origen y destino).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_ruta_minimo_pasos() RETURNS trigger AS $$
DECLARE
    v_est VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_estado    ELSE NEW.nombre_estado    END;
    v_mun VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_municipio ELSE NEW.nombre_municipio END;
    v_rut VARCHAR := CASE WHEN TG_OP = 'DELETE' THEN OLD.nombre_ruta      ELSE NEW.nombre_ruta      END;
BEGIN
    IF EXISTS (SELECT 1 FROM ruta WHERE nombre_estado = v_est
                  AND nombre_municipio = v_mun AND nombre_ruta = v_rut)
       AND (SELECT count(*) FROM paso_ruta
             WHERE nombre_estado = v_est AND nombre_municipio = v_mun
               AND nombre_ruta = v_rut) < 2 THEN
        RAISE EXCEPTION 'La ruta "%" debe tener al menos dos pasos (origen y destino)', v_rut;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_ruta_minimo_pasos
    AFTER INSERT ON ruta
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_ruta_minimo_pasos();

CREATE CONSTRAINT TRIGGER trg_paso_ruta_minimo
    AFTER DELETE ON paso_ruta
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_ruta_minimo_pasos();

-- -----------------------------------------------------------------------------
-- Restricción 82: todo nodo es inicio o fin de al menos un tramo.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_verificar_nodo_usado(p_cod_nodo INTEGER) RETURNS void AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM nodo WHERE cod_nodo = p_cod_nodo)
       AND NOT EXISTS (SELECT 1 FROM tramo
                        WHERE cod_nodo_inicio = p_cod_nodo OR cod_nodo_fin = p_cod_nodo) THEN
        RAISE EXCEPTION 'El nodo % debe ser inicio o fin de al menos un tramo', p_cod_nodo;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_trg_nodo_en_tramo() RETURNS trigger AS $$
BEGIN
    IF TG_TABLE_NAME = 'nodo' THEN
        PERFORM fn_verificar_nodo_usado(NEW.cod_nodo);
    ELSE
        -- tramo borrado o con nodos cambiados: se revisan los nodos que dejó
        PERFORM fn_verificar_nodo_usado(OLD.cod_nodo_inicio);
        PERFORM fn_verificar_nodo_usado(OLD.cod_nodo_fin);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_nodo_en_tramo
    AFTER INSERT ON nodo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_nodo_en_tramo();

CREATE CONSTRAINT TRIGGER trg_tramo_libera_nodos
    AFTER DELETE OR UPDATE OF cod_nodo_inicio, cod_nodo_fin ON tramo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_nodo_en_tramo();

-- =============================================================================
-- LOTE 3: restricciones 80 y 81, y reordenamiento de pasos
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Restricción 80: el primer paso de toda ruta es un hito, y el estado y municipio
-- de origen de la ruta son los de la parroquia de ese hito.
-- (Que el primer paso sea un hito lo garantiza ck_paso_ruta_primero_hito.)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_paso_ruta_origen() RETURNS trigger AS $$
BEGIN
    IF NEW.orden = 1 AND NEW.nombre_hito IS NOT NULL
       AND (NEW.estado_hito <> NEW.nombre_estado OR NEW.municipio_hito <> NEW.nombre_municipio) THEN
        RAISE EXCEPTION 'El primer paso de la ruta "%" es el hito "%" (%, %), pero la ruta tiene origen en % / %: el origen debe coincidir con el estado y municipio del hito',
            NEW.nombre_ruta, NEW.nombre_hito, NEW.estado_hito, NEW.municipio_hito,
            NEW.nombre_estado, NEW.nombre_municipio;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_paso_ruta_origen
    BEFORE INSERT OR UPDATE OF orden, estado_hito, municipio_hito, nombre_hito ON paso_ruta
    FOR EACH ROW EXECUTE FUNCTION fn_trg_paso_ruta_origen();

-- -----------------------------------------------------------------------------
-- Restricción 81: todo hito que forma parte del paso de alguna ruta tiene al
-- menos un acceso a la red de vías (ACCEDE_POR). Diferido: el acceso puede
-- registrarse en la misma transacción que el paso.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_trg_hito_con_acceso() RETURNS trigger AS $$
DECLARE
    v_est VARCHAR; v_mun VARCHAR; v_par VARCHAR; v_hit VARCHAR;
BEGIN
    IF TG_TABLE_NAME = 'paso_ruta' THEN
        IF NEW.nombre_hito IS NULL THEN RETURN NULL; END IF;
        v_est := NEW.estado_hito; v_mun := NEW.municipio_hito;
        v_par := NEW.parroquia_hito; v_hit := NEW.nombre_hito;
    ELSE
        v_est := OLD.nombre_estado; v_mun := OLD.nombre_municipio;
        v_par := OLD.nombre_parroquia; v_hit := OLD.nombre_hito;
    END IF;

    IF EXISTS (SELECT 1 FROM paso_ruta
                WHERE estado_hito = v_est AND municipio_hito = v_mun
                  AND parroquia_hito = v_par AND nombre_hito = v_hit)
       AND NOT EXISTS (SELECT 1 FROM accede_por
                        WHERE nombre_estado = v_est AND nombre_municipio = v_mun
                          AND nombre_parroquia = v_par AND nombre_hito = v_hit) THEN
        RAISE EXCEPTION 'El hito "%" forma parte de una ruta y debe tener al menos un acceso a la red de vías', v_hit;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_paso_ruta_hito_acceso
    AFTER INSERT OR UPDATE OF estado_hito, municipio_hito, parroquia_hito, nombre_hito ON paso_ruta
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_hito_con_acceso();

CREATE CONSTRAINT TRIGGER trg_accede_por_hito_en_ruta
    AFTER DELETE ON accede_por
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_hito_con_acceso();

-- -----------------------------------------------------------------------------
-- sp_mover_paso: mueve un paso de una ruta a otra posición y recorre los demás,
-- sin dejar huecos (restricción 78). Se usa desde la pantalla de edición de rutas.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_mover_paso(
    p_estado VARCHAR, p_municipio VARCHAR, p_ruta VARCHAR,
    p_orden_actual INTEGER, p_orden_nuevo INTEGER)
LANGUAGE plpgsql AS $$
DECLARE
    v_total INTEGER;
BEGIN
    SELECT count(*) INTO v_total FROM paso_ruta
     WHERE nombre_estado = p_estado AND nombre_municipio = p_municipio AND nombre_ruta = p_ruta;

    IF v_total = 0 THEN
        RAISE EXCEPTION 'La ruta "%" no tiene pasos o no existe', p_ruta;
    END IF;
    IF p_orden_actual < 1 OR p_orden_actual > v_total OR p_orden_nuevo < 1 OR p_orden_nuevo > v_total THEN
        RAISE EXCEPTION 'Los órdenes deben estar entre 1 y % (la ruta "%" tiene % pasos)', v_total, p_ruta, v_total;
    END IF;
    IF p_orden_actual = p_orden_nuevo THEN
        RETURN;
    END IF;

    -- El paso que quedaría de primero debe ser un hito (restricción 80)
    IF EXISTS (SELECT 1 FROM paso_ruta
                WHERE nombre_estado = p_estado AND nombre_municipio = p_municipio
                  AND nombre_ruta = p_ruta AND nombre_hito IS NULL
                  AND orden = CASE WHEN p_orden_nuevo = 1 THEN p_orden_actual
                                   WHEN p_orden_actual = 1 THEN 2 END) THEN
        RAISE EXCEPTION 'No se puede mover: el primer paso de la ruta "%" debe ser un hito, no una parada', p_ruta;
    END IF;

    PERFORM set_config('rutas.reordenando', 'on', true);   -- solo dentro de esta transacción

    -- 1) Se apartan todos los pasos de la ruta (evita choques con la llave primaria)
    UPDATE paso_ruta SET orden = orden + 100000
     WHERE nombre_estado = p_estado AND nombre_municipio = p_municipio AND nombre_ruta = p_ruta;

    -- 2) Se asigna la nueva posición a cada paso
    UPDATE paso_ruta SET orden = (orden - 100000) +
        CASE
            WHEN orden - 100000 = p_orden_actual THEN p_orden_nuevo - p_orden_actual
            WHEN p_orden_actual < p_orden_nuevo
                 AND orden - 100000 BETWEEN p_orden_actual + 1 AND p_orden_nuevo THEN -1
            WHEN p_orden_actual > p_orden_nuevo
                 AND orden - 100000 BETWEEN p_orden_nuevo AND p_orden_actual - 1 THEN 1
            ELSE 0
        END
     WHERE nombre_estado = p_estado AND nombre_municipio = p_municipio AND nombre_ruta = p_ruta;

    PERFORM set_config('rutas.reordenando', 'off', true);
END;
$$;

-- =============================================================================
-- LOTE 4: consultas, valor agregado y reportes de la parte de Andrés
-- Las funciones leen tablas de otros bloques (HITO, COMERCIO, EVENTO,
-- EVALUACION, INCIDENCIA, CREDENCIAL...), por eso se ejecutan después de 01 y 03.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Vista de desnivel por tramo: elevación del nodo final menos la del nodo inicial
-- (decisión 12: el desnivel no se almacena, se deriva).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_desnivel_tramo AS
SELECT t.cod_via, t.num_tramo, t.longitud,
       ni.elevacion AS elevacion_inicio,
       nf.elevacion AS elevacion_fin,
       nf.elevacion - ni.elevacion AS desnivel
  FROM tramo t
  JOIN nodo ni ON ni.cod_nodo = t.cod_nodo_inicio
  JOIN nodo nf ON nf.cod_nodo = t.cod_nodo_fin;

-- -----------------------------------------------------------------------------
-- fn_hito_disponible: un hito está disponible en una fecha y hora si su estado
-- operativo es "disponible" y es de libre acceso o tiene un horario de visita que
-- cubre esa hora en ese día de la semana.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_dia_semana(p_fecha DATE) RETURNS VARCHAR AS $$
    SELECT (ARRAY['lunes','martes','miércoles','jueves','viernes','sábado','domingo'])
           [EXTRACT(ISODOW FROM p_fecha)::int];
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION fn_hito_disponible(
    p_estado VARCHAR, p_municipio VARCHAR, p_parroquia VARCHAR, p_hito VARCHAR,
    p_fecha DATE, p_hora TIME) RETURNS BOOLEAN AS $$
    SELECT h.estado_operativo = 'disponible'
       AND (h.libre_acceso OR EXISTS (
              SELECT 1 FROM horario_hito x
               WHERE x.nombre_estado = h.nombre_estado AND x.nombre_municipio = h.nombre_municipio
                 AND x.nombre_parroquia = h.nombre_parroquia AND x.nombre_hito = h.nombre_hito
                 AND x.dia_semana = fn_dia_semana(p_fecha)
                 AND p_hora BETWEEN x.hora_apertura AND x.hora_cierre))
      FROM hito h
     WHERE h.nombre_estado = p_estado AND h.nombre_municipio = p_municipio
       AND h.nombre_parroquia = p_parroquia AND h.nombre_hito = p_hito;
$$ LANGUAGE sql STABLE;

-- -----------------------------------------------------------------------------
-- REQ-CON-03: servicios (comercios) a lo largo de una ruta y tiempo estimado de
-- llegada desde el inicio.
-- Versión liviana (pendiente de acuerdo con la profesora, ver documento de
-- prioridades): no busca el camino más corto; suma los tramos de los pasos
-- consecutivos de la ruta, en orden, y usa una velocidad fija según el modo.
--   metros = metros de los tramos recorridos antes + distancia_inicio del comercio
--   minutos = metros / velocidad del modo
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_servicios_en_ruta(
    p_estado VARCHAR, p_municipio VARCHAR, p_ruta VARCHAR,
    p_categoria VARCHAR DEFAULT NULL,        -- tipología (categoria_com); NULL = todas
    p_modo VARCHAR DEFAULT 'a pie')
RETURNS TABLE (rif VARCHAR, razon_social VARCHAR, categoria_com VARCHAR,
               cod_via INTEGER, num_tramo INTEGER,
               metros_desde_inicio NUMERIC, minutos_estimados NUMERIC)
AS $$
    WITH velocidad AS (   -- metros por minuto
        SELECT CASE p_modo WHEN 'a pie' THEN 83.3 WHEN 'bicicleta' THEN 250.0
                           WHEN 'transporte público' THEN 333.3 WHEN 'vehículo adaptado' THEN 416.7
                           ELSE 83.3 END AS m_min
    ),
    pasos AS (            -- tramo asociado a cada paso (parada: su tramo; hito: su primer acceso)
        SELECT p.orden,
               COALESCE(pa.cod_via,   ac.cod_via)   AS cod_via,
               COALESCE(pa.num_tramo, ac.num_tramo) AS num_tramo
          FROM paso_ruta p
          LEFT JOIN parada pa ON pa.cod_terminal = p.cod_parada
          LEFT JOIN LATERAL (
                SELECT a.cod_via, a.num_tramo FROM accede_por a
                 WHERE a.nombre_estado = p.estado_hito AND a.nombre_municipio = p.municipio_hito
                   AND a.nombre_parroquia = p.parroquia_hito AND a.nombre_hito = p.nombre_hito
                 ORDER BY a.cod_via, a.num_tramo LIMIT 1) ac ON p.nombre_hito IS NOT NULL
         WHERE p.nombre_estado = p_estado AND p.nombre_municipio = p_municipio AND p.nombre_ruta = p_ruta
    ),
    secuencia AS (        -- se quitan los repetidos consecutivos (mismo tramo en pasos seguidos)
        SELECT orden, cod_via, num_tramo,
               LAG(cod_via)   OVER (ORDER BY orden) AS via_ant,
               LAG(num_tramo) OVER (ORDER BY orden) AS tramo_ant
          FROM pasos WHERE cod_via IS NOT NULL
    ),
    recorrido AS (
        SELECT s.orden, s.cod_via, s.num_tramo,
               COALESCE(SUM(t.longitud) OVER (ORDER BY s.orden
                        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS metros_antes
          FROM secuencia s JOIN tramo t ON t.cod_via = s.cod_via AND t.num_tramo = s.num_tramo
         WHERE (s.cod_via, s.num_tramo) IS DISTINCT FROM (s.via_ant, s.tramo_ant)
    )
    SELECT DISTINCT ON (c.rif)
           c.rif::VARCHAR, c.razon_social::VARCHAR, c.categoria_com::VARCHAR,
           c.cod_via, c.num_tramo,
           (r.metros_antes + c.distancia_inicio)::NUMERIC,
           ROUND((r.metros_antes + c.distancia_inicio) / v.m_min, 1)
      FROM recorrido r
      JOIN comercio c ON c.cod_via = r.cod_via AND c.num_tramo = r.num_tramo
      CROSS JOIN velocidad v
     WHERE p_categoria IS NULL OR c.categoria_com ILIKE p_categoria
     ORDER BY c.rif, r.orden;
$$ LANGUAGE sql STABLE;

-- -----------------------------------------------------------------------------
-- REQ-CON-06: paradas y puntos de transbordo de una ruta (las que son pasos de la
-- ruta y las cercanas a sus hitos), con su equipamiento y si sus vías adyacentes
-- están plenamente operativas (sin cierre total ni incidencias activas).
-- Vías adyacentes = tramos que comparten un nodo con el tramo de la parada
-- (decisión 17), incluido el propio tramo.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_paradas_en_ruta(
    p_estado VARCHAR, p_municipio VARCHAR, p_ruta VARCHAR)
RETURNS TABLE (orden INTEGER, cod_terminal VARCHAR, nombre VARCHAR, modalidad VARCHAR,
               tarifa_basica NUMERIC, hora_apertura TIME, hora_cierre TIME,
               nivel_accesibilidad VARCHAR, estado_disponibilidad VARCHAR,
               equipamiento TEXT, origen TEXT, vias_operativas BOOLEAN, motivo TEXT)
AS $$
    WITH candidatas AS (
        SELECT p.orden, p.cod_parada AS cod_terminal, 'paso de la ruta'::TEXT AS origen
          FROM paso_ruta p
         WHERE p.nombre_estado = p_estado AND p.nombre_municipio = p_municipio
           AND p.nombre_ruta = p_ruta AND p.cod_parada IS NOT NULL
        UNION ALL
        SELECT p.orden, ca.cod_terminal, 'cercana al hito ' || p.nombre_hito
          FROM paso_ruta p
          JOIN cercana_a ca ON ca.nombre_estado = p.estado_hito AND ca.nombre_municipio = p.municipio_hito
                           AND ca.nombre_parroquia = p.parroquia_hito AND ca.nombre_hito = p.nombre_hito
         WHERE p.nombre_estado = p_estado AND p.nombre_municipio = p_municipio
           AND p.nombre_ruta = p_ruta AND p.nombre_hito IS NOT NULL
    ),
    unicas AS (
        SELECT DISTINCT ON (cod_terminal) * FROM candidatas
         ORDER BY cod_terminal, (origen <> 'paso de la ruta'), orden   -- gana el origen "paso de la ruta"
    )
    SELECT u.orden, pa.cod_terminal::VARCHAR, pa.nombre::VARCHAR, pa.modalidad::VARCHAR,
           pa.tarifa_basica, pa.hora_apertura, pa.hora_cierre,
           pa.nivel_accesibilidad::VARCHAR, pa.estado_disponibilidad::VARCHAR,
           (SELECT string_agg(e.equipamiento, ', ' ORDER BY e.equipamiento)
              FROM equipamiento_parada e WHERE e.cod_terminal = pa.cod_terminal),
           u.origen,
           (cierre.hay IS NOT TRUE AND inc.hay IS NOT TRUE),
           NULLIF(concat_ws('; ',
                  CASE WHEN cierre.hay THEN 'cierre total por mantenimiento en una vía adyacente' END,
                  CASE WHEN inc.hay THEN 'incidencia activa en una vía adyacente (reporte ' || inc.reportes || ')' END), '')
      FROM unicas u
      JOIN parada pa ON pa.cod_terminal = u.cod_terminal
      JOIN tramo tp ON tp.cod_via = pa.cod_via AND tp.num_tramo = pa.num_tramo
      LEFT JOIN LATERAL (
            SELECT bool_or(ta.estado = 'cierre total por mantenimiento') AS hay
              FROM tramo ta
             WHERE ta.cod_nodo_inicio IN (tp.cod_nodo_inicio, tp.cod_nodo_fin)
                OR ta.cod_nodo_fin    IN (tp.cod_nodo_inicio, tp.cod_nodo_fin)
                OR (ta.cod_via = tp.cod_via AND ta.num_tramo = tp.num_tramo)) cierre ON TRUE
      LEFT JOIN LATERAL (
            SELECT TRUE AS hay, string_agg(i.num_reporte::TEXT, ', ') AS reportes
              FROM incidencia i
              JOIN tramo ta ON ta.cod_via = i.cod_via AND ta.num_tramo = i.num_tramo
             WHERE i.estado = 'activo'
               AND (ta.cod_nodo_inicio IN (tp.cod_nodo_inicio, tp.cod_nodo_fin)
                 OR ta.cod_nodo_fin    IN (tp.cod_nodo_inicio, tp.cod_nodo_fin)
                 OR (ta.cod_via = tp.cod_via AND ta.num_tramo = tp.num_tramo))
            HAVING count(*) > 0) inc ON TRUE
     ORDER BY u.orden, pa.cod_terminal;
$$ LANGUAGE sql STABLE;

-- -----------------------------------------------------------------------------
-- REQ-CON-08: recomendación inteligente de rutas fijas.
-- Reglas: duración <= tiempo disponible; clasificada en alguna categoría elegida o
-- con hitos de esas categorías; todos sus hitos disponibles a la hora y fecha de
-- inicio; si el visitante tiene accesibilidad física, se excluyen rutas con
-- escalinatas en los tramos de acceso de sus hitos o de sus paradas, y las que
-- tengan paradas con accesibilidad nula.
-- Orden: cercanía de la mejor hora de inicio a la hora elegida y calificación.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_recomendar_rutas(
    p_minutos INTEGER,
    p_categorias VARCHAR[],
    p_hora TIME,
    p_fecha DATE DEFAULT CURRENT_DATE,
    p_tipo_documento VARCHAR DEFAULT NULL,
    p_num_documento VARCHAR DEFAULT NULL)
RETURNS TABLE (nombre_estado VARCHAR, nombre_municipio VARCHAR, nombre_ruta VARCHAR,
               duracion_estimada INTEGER, mejor_hora_inicio TIME,
               minutos_de_diferencia INTEGER, calificacion_promedio NUMERIC)
AS $$
    WITH movilidad AS (
        SELECT EXISTS (SELECT 1 FROM accesibilidad_visitante av
                        WHERE av.tipo_documento = p_tipo_documento
                          AND av.num_documento = p_num_documento
                          AND av.tipo = 'física') AS fisica
    )
    SELECT r.nombre_estado::VARCHAR, r.nombre_municipio::VARCHAR, r.nombre_ruta::VARCHAR,
           r.duracion_estimada, r.mejor_hora_inicio,
           ABS(EXTRACT(EPOCH FROM (r.mejor_hora_inicio - p_hora)) / 60)::INTEGER,
           (SELECT ROUND(AVG(ev.calificacion), 2)
              FROM evaluacion ev
              JOIN recorrido rc ON rc.tipo_documento = ev.tipo_doc_rec
                               AND rc.num_documento = ev.num_doc_rec
                               AND rc.fecha_hora_inicio = ev.fecha_hora_ini_rec
             WHERE rc.nombre_estado = r.nombre_estado AND rc.nombre_municipio = r.nombre_municipio
               AND rc.nombre_ruta = r.nombre_ruta)
      FROM ruta r
      JOIN fija f ON (f.nombre_estado, f.nombre_municipio, f.nombre_ruta)
                   = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
      CROSS JOIN movilidad m
     WHERE r.duracion_estimada <= p_minutos
       -- categoría de la ruta o de alguno de sus hitos
       AND (p_categorias IS NULL OR cardinality(p_categorias) = 0
            OR EXISTS (SELECT 1 FROM clasifica_ruta cr
                        WHERE (cr.nombre_estado, cr.nombre_municipio, cr.nombre_ruta)
                            = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                          AND cr.nombre_categoria = ANY (p_categorias))
            OR EXISTS (SELECT 1 FROM paso_ruta p
                        JOIN clasifica cl ON cl.nombre_estado = p.estado_hito
                         AND cl.nombre_municipio = p.municipio_hito
                         AND cl.nombre_parroquia = p.parroquia_hito AND cl.nombre_hito = p.nombre_hito
                        WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                            = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                          AND cl.nombre_categoria = ANY (p_categorias)))
       -- todos los hitos de la ruta disponibles a la hora de inicio
       AND NOT EXISTS (SELECT 1 FROM paso_ruta p
                        WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                            = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                          AND p.nombre_hito IS NOT NULL
                          AND fn_hito_disponible(p.estado_hito, p.municipio_hito, p.parroquia_hito,
                                                 p.nombre_hito, p_fecha, p_hora) IS NOT TRUE)
       -- limitaciones de movilidad (accesibilidad física)
       AND (NOT m.fisica OR (
            NOT EXISTS (SELECT 1 FROM paso_ruta p
                          JOIN accede_por a ON a.nombre_estado = p.estado_hito
                           AND a.nombre_municipio = p.municipio_hito
                           AND a.nombre_parroquia = p.parroquia_hito AND a.nombre_hito = p.nombre_hito
                          JOIN tramo t ON t.cod_via = a.cod_via AND t.num_tramo = a.num_tramo
                         WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                             = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                           AND t.estructura = 'escalinata')
            AND NOT EXISTS (SELECT 1 FROM paso_ruta p
                              JOIN parada pa ON pa.cod_terminal = p.cod_parada
                              JOIN tramo t ON t.cod_via = pa.cod_via AND t.num_tramo = pa.num_tramo
                             WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                                 = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                               AND (t.estructura = 'escalinata' OR pa.nivel_accesibilidad = 'nula'))))
     ORDER BY 6 ASC, 7 DESC NULLS LAST, r.nombre_ruta;
$$ LANGUAGE sql STABLE;

-- -----------------------------------------------------------------------------
-- REQ-FVA-01: agenda cultural en ruta. Dada una ruta y una fecha: eventos de los
-- hitos de la ruta ese día, hitos no disponibles ese día (por estado operativo o
-- por no tener horario ese día de la semana) y paradas en mantenimiento o fuera
-- de servicio.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_agenda_cultural(
    p_estado VARCHAR, p_municipio VARCHAR, p_ruta VARCHAR, p_fecha DATE)
RETURNS TABLE (tipo TEXT, orden INTEGER, elemento VARCHAR, detalle TEXT,
               hora_inicio TIMESTAMP, hora_fin TIMESTAMP)
AS $$
    WITH pasos AS (
        SELECT * FROM paso_ruta p
         WHERE p.nombre_estado = p_estado AND p.nombre_municipio = p_municipio AND p.nombre_ruta = p_ruta
    )
    SELECT 'evento'::TEXT, p.orden, p.nombre_hito::VARCHAR,
           e.nombre_evento::TEXT, e.fecha_hora_inicio, e.fecha_hora_fin
      FROM pasos p
      JOIN evento e ON e.nombre_estado = p.estado_hito AND e.nombre_municipio = p.municipio_hito
                   AND e.nombre_parroquia = p.parroquia_hito AND e.nombre_hito = p.nombre_hito
     WHERE e.fecha_hora_inicio::DATE <= p_fecha AND e.fecha_hora_fin::DATE >= p_fecha
    UNION ALL
    SELECT 'hito no disponible', p.orden, p.nombre_hito::VARCHAR,
           CASE WHEN h.estado_operativo <> 'disponible' THEN 'estado operativo: ' || h.estado_operativo
                ELSE 'sin horario de visita el ' || fn_dia_semana(p_fecha) END,
           NULL::TIMESTAMP, NULL::TIMESTAMP
      FROM pasos p
      JOIN hito h ON h.nombre_estado = p.estado_hito AND h.nombre_municipio = p.municipio_hito
                 AND h.nombre_parroquia = p.parroquia_hito AND h.nombre_hito = p.nombre_hito
     WHERE h.estado_operativo <> 'disponible'
        OR (NOT h.libre_acceso AND NOT EXISTS (
              SELECT 1 FROM horario_hito x
               WHERE x.nombre_estado = h.nombre_estado AND x.nombre_municipio = h.nombre_municipio
                 AND x.nombre_parroquia = h.nombre_parroquia AND x.nombre_hito = h.nombre_hito
                 AND x.dia_semana = fn_dia_semana(p_fecha)))
    UNION ALL
    SELECT 'parada no disponible', p.orden, pa.nombre::VARCHAR,
           'estado: ' || pa.estado_disponibilidad, NULL::TIMESTAMP, NULL::TIMESTAMP
      FROM pasos p
      JOIN parada pa ON pa.cod_terminal = p.cod_parada
     WHERE pa.estado_disponibilidad <> 'activa'
     ORDER BY 2, 1, 5;
$$ LANGUAGE sql STABLE;

-- -----------------------------------------------------------------------------
-- REQ-REP-01: estado de la infraestructura e incidencias.
-- Una fila por incidencia activa (sobre un hito o un tramo) y por cada hito en
-- restauración o tramo con cierre total que no tenga incidencia. Los tramos no
-- tienen delimitación territorial: el filtro por estado/municipio/parroquia aplica
-- solo a los hitos. Rutas afectadas: las que pasan por el hito, o por una parada
-- o un hito con acceso en el tramo.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_reporte_infraestructura AS
WITH inc AS (
    SELECT i.*,
           COALESCE((SELECT MAX(pr.nueva_fecha) FROM prorroga_incidencia pr
                      WHERE pr.num_reporte = i.num_reporte), i.fecha_estimada_resolucion) AS fecha_vigente,
           (SELECT count(*) FROM prorroga_incidencia pr WHERE pr.num_reporte = i.num_reporte) AS prorrogas,
           COALESCE(
               (SELECT v.nombres || ' ' || v.apellidos || ' (visitante)' FROM visitante v
                 WHERE v.tipo_documento = i.tipo_doc_rep AND v.num_documento = i.num_doc_rep),
               (SELECT g.nombres || ' ' || g.apellidos || ' (guía)' FROM guia g
                 WHERE g.num_rtn = i.rtn_rep AND g.cod_licencia = i.licencia_rep),
               (SELECT n.denominacion_oficial || ' (institución)' FROM institucion n
                 WHERE n.rif = i.rif_inst_rep)) AS reportante
      FROM incidencia i
     WHERE i.estado = 'activo'
)
SELECT 'hito'::TEXT AS tipo_elemento,
       h.nombre_estado::VARCHAR AS nombre_estado, h.nombre_municipio::VARCHAR AS nombre_municipio,
       h.nombre_parroquia::VARCHAR AS nombre_parroquia, h.nombre_hito::VARCHAR AS elemento,
       NULL::INTEGER AS cod_via, NULL::INTEGER AS num_tramo,
       h.estado_operativo::VARCHAR AS estado_elemento,
       inc.num_reporte, inc.severidad::VARCHAR AS severidad,
       inc.fecha_hora_deteccion::DATE AS fecha_deteccion,
       inc.fecha_vigente AS fecha_estimada_vigente, inc.prorrogas AS cantidad_prorrogas,
       inc.reportante,
       (SELECT count(DISTINCT (p.nombre_estado, p.nombre_municipio, p.nombre_ruta))
          FROM paso_ruta p
         WHERE (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
             = (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito)) AS rutas_afectadas
  FROM hito h
  LEFT JOIN inc ON (inc.estado_hito, inc.municipio_hito, inc.parroquia_hito, inc.nombre_hito)
                 = (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito)
 WHERE h.estado_operativo = 'en restauración' OR inc.num_reporte IS NOT NULL
UNION ALL
SELECT 'tramo', NULL, NULL, NULL,
       ('Vía ' || t.cod_via || COALESCE(' ' || v.nombre, '') || ', tramo ' || t.num_tramo)::VARCHAR,
       t.cod_via, t.num_tramo, t.estado::VARCHAR,
       inc.num_reporte, inc.severidad::VARCHAR, inc.fecha_hora_deteccion::DATE,
       inc.fecha_vigente, inc.prorrogas, inc.reportante,
       (SELECT count(DISTINCT (p.nombre_estado, p.nombre_municipio, p.nombre_ruta))
          FROM paso_ruta p
         WHERE EXISTS (SELECT 1 FROM parada pa WHERE pa.cod_terminal = p.cod_parada
                          AND pa.cod_via = t.cod_via AND pa.num_tramo = t.num_tramo)
            OR EXISTS (SELECT 1 FROM accede_por a
                        WHERE (a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito)
                            = (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
                          AND a.cod_via = t.cod_via AND a.num_tramo = t.num_tramo))
  FROM tramo t
  JOIN via v ON v.cod_via = t.cod_via
  LEFT JOIN inc ON inc.cod_via = t.cod_via AND inc.num_tramo = t.num_tramo
 WHERE t.estado = 'cierre total por mantenimiento' OR inc.num_reporte IS NOT NULL;

-- -----------------------------------------------------------------------------
-- REQ-REP-03: rendimiento comercial, conversión de promociones y liquidación de
-- credenciales. Una fila por experiencia promovida y una por servicio reservado
-- (agrupado por su detalle). beneficiarios_atendidos = suma de beneficiarios de las
-- credenciales canjeadas; monto_recaudado = suma de los montos de las credenciales
-- no canceladas.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_reporte_rendimiento_comercial AS
WITH base AS (
    SELECT c.rif, c.razon_social, 'experiencia'::TEXT AS tipo, e.titulo::TEXT AS concepto,
           e.fecha_activacion, e.fecha_vencimiento, e.porcentaje_descuento,
           k.cod_verificacion, k.estado, k.cantidad_beneficiarios, k.monto_abonado
      FROM comercio c
      JOIN experiencia e ON e.rif_promotor = c.rif
      LEFT JOIN credencial k ON k.titulo_exp = e.titulo AND k.fecha_act_exp = e.fecha_activacion
    UNION ALL
    SELECT c.rif, c.razon_social, 'servicio',
           COALESCE((SELECT string_agg(d.detalle, ', ' ORDER BY d.detalle)
                       FROM detalle_reserva_servicio d WHERE d.cod_verificacion = k.cod_verificacion),
                    '(sin detalle)'),
           NULL, NULL, NULL,
           k.cod_verificacion, k.estado, k.cantidad_beneficiarios, k.monto_abonado
      FROM comercio c
      JOIN credencial k ON k.rif_servicio = c.rif
)
SELECT rif, razon_social, tipo, concepto, fecha_activacion, fecha_vencimiento, porcentaje_descuento,
       count(cod_verificacion)                                          AS credenciales_emitidas,
       count(*) FILTER (WHERE estado = 'canjeado')                      AS canjeadas,
       count(*) FILTER (WHERE estado = 'cancelado')                     AS canceladas,
       count(*) FILTER (WHERE estado = 'vencido')                       AS vencidas,
       COALESCE(sum(cantidad_beneficiarios) FILTER (WHERE estado = 'canjeado'), 0) AS beneficiarios_atendidos,
       COALESCE(sum(monto_abonado) FILTER (WHERE estado <> 'cancelado'), 0)        AS monto_recaudado
  FROM base
 GROUP BY rif, razon_social, tipo, concepto, fecha_activacion, fecha_vencimiento, porcentaje_descuento;

-- =============================================================================
-- Esquema fijo en las funciones y el procedimiento del bloque 3: así funcionan igual cuando se llaman
-- desde el editor SQL, desde psql o con un rol que no tenga search_path = rutas (triggers incluidos).
-- Solo se tocan los nombres de este archivo; las funciones de los otros bloques no se modifican.
-- =============================================================================
DO $$
DECLARE
    f RECORD;
BEGIN
    FOR f IN
        SELECT p.oid::regprocedure AS firma, p.prokind
          FROM pg_proc p
         WHERE p.pronamespace = 'rutas'::regnamespace
           AND p.proname IN (
               'fn_trg_tramo_correlativo', 'fn_trg_parada_tramo_cerrado', 'fn_trg_tramo_cierre_paradas',
               'fn_trg_distancia_en_tramo', 'fn_trg_tramo_longitud', 'fn_trg_paso_ruta_sin_huecos',
               'fn_trg_via_minimo_tramo', 'fn_trg_tramo_minimo_modo', 'fn_trg_dinamica_minimo_preferencia',
               'fn_trg_ruta_fija_o_dinamica', 'fn_trg_ruta_minimo_pasos', 'fn_verificar_nodo_usado',
               'fn_trg_nodo_en_tramo', 'fn_trg_paso_ruta_origen', 'fn_trg_hito_con_acceso', 'sp_mover_paso',
               'fn_dia_semana', 'fn_hito_disponible', 'fn_servicios_en_ruta', 'fn_paradas_en_ruta',
               'fn_recomendar_rutas', 'fn_agenda_cultural')
    LOOP
        IF f.prokind = 'p' THEN
            EXECUTE format('ALTER PROCEDURE %s SET search_path = rutas', f.firma);
        ELSE
            EXECUTE format('ALTER FUNCTION %s SET search_path = rutas', f.firma);
        END IF;
    END LOOP;
END $$;
