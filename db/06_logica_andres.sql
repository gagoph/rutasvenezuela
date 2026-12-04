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