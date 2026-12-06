-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: funciones, procedimientos, triggers en PL/pgSQL y vistas del bloque
-- =============================================
SET search_path TO rutas;

-- =============================================
-- 1. Horarios de hitos: no solapamiento y regla XOR con libre_acceso
-- =============================================

-- Dos horarios del mismo hito en el mismo día no pueden solaparse.
CREATE OR REPLACE FUNCTION fn_trg_horario_hito_solape()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM horario_hito h
        WHERE h.nombre_estado    = NEW.nombre_estado
          AND h.nombre_municipio = NEW.nombre_municipio
          AND h.nombre_parroquia = NEW.nombre_parroquia
          AND h.nombre_hito      = NEW.nombre_hito
          AND h.dia_semana       = NEW.dia_semana
          AND h.hora_apertura    < NEW.hora_cierre
          AND NEW.hora_apertura  < h.hora_cierre
          AND (TG_OP = 'INSERT'
               OR (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito, h.dia_semana, h.hora_apertura)
                  IS DISTINCT FROM
                  (OLD.nombre_estado, OLD.nombre_municipio, OLD.nombre_parroquia, OLD.nombre_hito, OLD.dia_semana, OLD.hora_apertura))
    ) THEN
        RAISE EXCEPTION 'El horario de % a % se solapa con otro horario del hito "%" el %.',
            NEW.hora_apertura, NEW.hora_cierre, NEW.nombre_hito, NEW.dia_semana;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_horario_hito_solape
    BEFORE INSERT OR UPDATE ON horario_hito
    FOR EACH ROW EXECUTE FUNCTION fn_trg_horario_hito_solape();

-- Un hito de libre acceso (libre_acceso = TRUE) NO puede tener horarios registrados.
CREATE OR REPLACE FUNCTION fn_trg_horario_hito_libre_acceso()
RETURNS TRIGGER AS $$
DECLARE
    v_libre BOOLEAN;
BEGIN
    SELECT libre_acceso INTO v_libre
    FROM hito
    WHERE nombre_estado    = NEW.nombre_estado
      AND nombre_municipio = NEW.nombre_municipio
      AND nombre_parroquia = NEW.nombre_parroquia
      AND nombre_hito      = NEW.nombre_hito;

    IF v_libre IS TRUE THEN
        RAISE EXCEPTION 'El hito "%" es de libre acceso y no debe tener horarios registrados.',
            NEW.nombre_hito;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_horario_hito_libre_acceso
    BEFORE INSERT OR UPDATE ON horario_hito
    FOR EACH ROW EXECUTE FUNCTION fn_trg_horario_hito_libre_acceso();

-- Un hito que NO es de libre acceso (libre_acceso = FALSE) debe tener al menos un horario.
-- Se verifica al final de la transacción (COMMIT) para poder insertar hito + horario juntos.
CREATE OR REPLACE FUNCTION fn_trg_hito_requiere_horario()
RETURNS TRIGGER AS $$
DECLARE
    v_est   VARCHAR;
    v_mun   VARCHAR;
    v_par   VARCHAR;
    v_hito  VARCHAR;
    v_libre BOOLEAN;
BEGIN
    IF TG_TABLE_NAME = 'hito' THEN
        v_est := NEW.nombre_estado; v_mun := NEW.nombre_municipio;
        v_par := NEW.nombre_parroquia; v_hito := NEW.nombre_hito;
    ELSE
        v_est := OLD.nombre_estado; v_mun := OLD.nombre_municipio;
        v_par := OLD.nombre_parroquia; v_hito := OLD.nombre_hito;
    END IF;

    SELECT libre_acceso INTO v_libre
    FROM hito
    WHERE nombre_estado = v_est AND nombre_municipio = v_mun
      AND nombre_parroquia = v_par AND nombre_hito = v_hito;

    IF FOUND AND v_libre IS FALSE AND NOT EXISTS (
        SELECT 1 FROM horario_hito
        WHERE nombre_estado = v_est AND nombre_municipio = v_mun
          AND nombre_parroquia = v_par AND nombre_hito = v_hito
    ) THEN
        RAISE EXCEPTION 'El hito "%" no es de libre acceso y debe tener al menos un horario de atención.',
            v_hito;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_hito_requiere_horario
    AFTER INSERT OR UPDATE OF libre_acceso ON hito
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_hito_requiere_horario();

CREATE CONSTRAINT TRIGGER trg_horario_hito_minimo
    AFTER DELETE ON horario_hito
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_hito_requiere_horario();

-- =============================================
-- 2. Participación total: clasificación de hitos y contenido de experiencias
-- =============================================

-- Todo hito debe pertenecer al menos a una categoría en CLASIFICA.
CREATE OR REPLACE FUNCTION fn_trg_hito_minimo_categoria()
RETURNS TRIGGER AS $$
DECLARE
    v_est  VARCHAR;
    v_mun  VARCHAR;
    v_par  VARCHAR;
    v_hito VARCHAR;
BEGIN
    IF TG_TABLE_NAME = 'hito' THEN
        v_est := NEW.nombre_estado; v_mun := NEW.nombre_municipio;
        v_par := NEW.nombre_parroquia; v_hito := NEW.nombre_hito;
    ELSE
        v_est := OLD.nombre_estado; v_mun := OLD.nombre_municipio;
        v_par := OLD.nombre_parroquia; v_hito := OLD.nombre_hito;
    END IF;

    IF EXISTS (
        SELECT 1 FROM hito
        WHERE nombre_estado = v_est AND nombre_municipio = v_mun
          AND nombre_parroquia = v_par AND nombre_hito = v_hito
    ) AND NOT EXISTS (
        SELECT 1 FROM clasifica
        WHERE nombre_estado = v_est AND nombre_municipio = v_mun
          AND nombre_parroquia = v_par AND nombre_hito = v_hito
    ) THEN
        RAISE EXCEPTION 'El hito "%" debe estar clasificado en al menos una categoría.', v_hito;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_hito_minimo_categoria
    AFTER INSERT ON hito
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_hito_minimo_categoria();

CREATE CONSTRAINT TRIGGER trg_clasifica_minimo_hito
    AFTER DELETE ON clasifica
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_hito_minimo_categoria();

-- Toda experiencia debe incluir al menos un hito o al menos un servicio.
CREATE OR REPLACE FUNCTION fn_trg_experiencia_minimo_contenido()
RETURNS TRIGGER AS $$
DECLARE
    v_cod INTEGER;
BEGIN
    IF TG_TABLE_NAME = 'experiencia' THEN
        v_cod := NEW.cod_experiencia;
    ELSE
        v_cod := OLD.cod_experiencia;
    END IF;

    IF EXISTS (SELECT 1 FROM experiencia WHERE cod_experiencia = v_cod)
       AND NOT EXISTS (SELECT 1 FROM incluye_hito WHERE cod_experiencia = v_cod)
       AND NOT EXISTS (SELECT 1 FROM incluye_servicio WHERE cod_experiencia = v_cod) THEN
        RAISE EXCEPTION 'La experiencia % debe incluir al menos un hito o al menos un servicio.', v_cod;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_experiencia_minimo_contenido
    AFTER INSERT ON experiencia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_experiencia_minimo_contenido();

CREATE CONSTRAINT TRIGGER trg_incluye_hito_minimo_exp
    AFTER DELETE ON incluye_hito
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_experiencia_minimo_contenido();

CREATE CONSTRAINT TRIGGER trg_incluye_servicio_minimo_exp
    AFTER DELETE ON incluye_servicio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_experiencia_minimo_contenido();

-- =============================================
-- 3. Experiencias y credenciales: cupo (ambos lados), vigencia y ciclo de vida
-- =============================================

-- Función auxiliar: devuelve los cupos disponibles de una experiencia.
CREATE OR REPLACE FUNCTION fn_cupos_disponibles(p_cod_experiencia INTEGER)
RETURNS INTEGER AS $$
DECLARE
    v_cupo_max INTEGER;
    v_ocupados INTEGER;
BEGIN
    SELECT cupo_maximo INTO v_cupo_max
    FROM experiencia
    WHERE cod_experiencia = p_cod_experiencia;

    IF v_cupo_max IS NULL THEN
        RAISE EXCEPTION 'La experiencia % no existe.', p_cod_experiencia;
    END IF;

    SELECT COALESCE(SUM(cantidad_personas), 0) INTO v_ocupados
    FROM credencial
    WHERE cod_experiencia = p_cod_experiencia
      AND estado <> 'cancelada';

    RETURN v_cupo_max - v_ocupados;
END;
$$ LANGUAGE plpgsql STABLE;

-- Lado 1 (credencial): valida vigencia, fecha de vencimiento, cupo y concurrencia.
CREATE OR REPLACE FUNCTION fn_trg_credencial_cupo_experiencia()
RETURNS TRIGGER AS $$
DECLARE
    v_cupo_max  INTEGER;
    v_estado    VARCHAR(15);
    v_vence     DATE;
    v_ocupados  INTEGER;
BEGIN
    IF NEW.cod_experiencia IS NULL OR NEW.estado = 'cancelada' THEN
        RETURN NEW;
    END IF;

    -- Evita condiciones de carrera si dos visitantes reservan el último cupo al mismo tiempo
    PERFORM pg_advisory_xact_lock(hashtext('experiencia_cupo'), NEW.cod_experiencia);

    SELECT cupo_maximo, estado, fecha_vencimiento
    INTO v_cupo_max, v_estado, v_vence
    FROM experiencia
    WHERE cod_experiencia = NEW.cod_experiencia;

    IF v_estado IN ('inactiva', 'vencida') THEN
        RAISE EXCEPTION 'No se puede emitir la credencial: la experiencia % está %.',
            NEW.cod_experiencia, v_estado;
    END IF;

    IF v_vence < CURRENT_DATE THEN
        RAISE EXCEPTION 'No se puede emitir la credencial: la experiencia % venció el %.',
            NEW.cod_experiencia, v_vence;
    END IF;

    SELECT COALESCE(SUM(cantidad_personas), 0) INTO v_ocupados
    FROM credencial
    WHERE cod_experiencia = NEW.cod_experiencia
      AND estado <> 'cancelada'
      AND (TG_OP = 'INSERT' OR cod_credencial <> OLD.cod_credencial);

    IF (v_ocupados + NEW.cantidad_personas) > v_cupo_max THEN
        RAISE EXCEPTION 'Cupo excedido en la experiencia %: disponibles %, solicitados %.',
            NEW.cod_experiencia, (v_cupo_max - v_ocupados), NEW.cantidad_personas;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_credencial_cupo_experiencia
    BEFORE INSERT OR UPDATE OF cod_experiencia, cantidad_personas, estado ON credencial
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_cupo_experiencia();

-- Lado 2 (experiencia): no se puede bajar cupo_maximo por debajo de los cupos ya reservados.
CREATE OR REPLACE FUNCTION fn_trg_experiencia_reducir_cupo()
RETURNS TRIGGER AS $$
DECLARE
    v_ocupados INTEGER;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('experiencia_cupo'), NEW.cod_experiencia);

    SELECT COALESCE(SUM(cantidad_personas), 0) INTO v_ocupados
    FROM credencial
    WHERE cod_experiencia = NEW.cod_experiencia
      AND estado <> 'cancelada';

    IF NEW.cupo_maximo < v_ocupados THEN
        RAISE EXCEPTION 'No se puede reducir el cupo de la experiencia % a %: ya hay % personas reservadas.',
            NEW.cod_experiencia, NEW.cupo_maximo, v_ocupados;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_experiencia_reducir_cupo
    BEFORE UPDATE OF cupo_maximo ON experiencia
    FOR EACH ROW EXECUTE FUNCTION fn_trg_experiencia_reducir_cupo();

-- Ciclo de vida de credencial: una credencial canjeada, vencida o cancelada no puede reactivarse.
CREATE OR REPLACE FUNCTION fn_trg_credencial_transicion_estado()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.estado IN ('canjeada', 'vencida', 'cancelada') AND NEW.estado IS DISTINCT FROM OLD.estado THEN
        RAISE EXCEPTION 'La credencial "%" ya está "%" y no puede cambiar a "%".',
            OLD.cod_credencial, OLD.estado, NEW.estado;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_credencial_transicion_estado
    BEFORE UPDATE OF estado ON credencial
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_transicion_estado();

-- Procedimiento para que un guía o comercio valide/canjee una credencial.
CREATE OR REPLACE PROCEDURE sp_validar_credencial(p_cod_credencial VARCHAR)
LANGUAGE plpgsql
AS $$
DECLARE
    v_estado     VARCHAR(15);
    v_vence_cred TIMESTAMP;
    v_cod_exp    INTEGER;
    v_vence_exp  DATE;
BEGIN
    SELECT estado, fecha_vencimiento, cod_experiencia
    INTO v_estado, v_vence_cred, v_cod_exp
    FROM credencial
    WHERE cod_credencial = p_cod_credencial
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La credencial "%" no existe.', p_cod_credencial;
    END IF;

    IF v_estado <> 'emitida' THEN
        RAISE EXCEPTION 'La credencial "%" no puede canjearse porque su estado actual es "%".',
            p_cod_credencial, v_estado;
    END IF;

    IF v_vence_cred < CURRENT_TIMESTAMP THEN
        RAISE EXCEPTION 'La credencial "%" venció el %.', p_cod_credencial, v_vence_cred;
    END IF;

    IF v_cod_exp IS NOT NULL THEN
        SELECT fecha_vencimiento INTO v_vence_exp
        FROM experiencia
        WHERE cod_experiencia = v_cod_exp;

        IF v_vence_exp < CURRENT_DATE THEN
            RAISE EXCEPTION 'La credencial "%" no puede canjearse: su experiencia venció el %.',
                p_cod_credencial, v_vence_exp;
        END IF;
    END IF;

    UPDATE credencial
    SET estado = 'canjeada',
        fecha_canje = CURRENT_TIMESTAMP
    WHERE cod_credencial = p_cod_credencial;
END;
$$;

-- =============================================
-- 4. Vistas del Bloque 2
-- =============================================

-- Vista de experiencias con precio final y cupos disponibles
CREATE OR REPLACE VIEW vw_experiencias_disponibles AS
SELECT
    e.cod_experiencia,
    e.nombre,
    e.precio,
    e.descuento,
    ROUND(e.precio * (1 - e.descuento / 100.0), 2) AS precio_final,
    e.cupo_maximo,
    COALESCE(SUM(c.cantidad_personas) FILTER (WHERE c.estado <> 'cancelada'), 0) AS cupos_ocupados,
    e.cupo_maximo - COALESCE(SUM(c.cantidad_personas) FILTER (WHERE c.estado <> 'cancelada'), 0) AS cupos_disponibles,
    e.fecha_activacion,
    e.fecha_vencimiento,
    e.estado
FROM experiencia e
LEFT JOIN credencial c ON c.cod_experiencia = e.cod_experiencia
GROUP BY e.cod_experiencia;

-- Vista de hitos con sus categorías agrupadas
CREATE OR REPLACE VIEW vw_hitos_catalogo AS
SELECT
    h.nombre_estado,
    h.nombre_municipio,
    h.nombre_parroquia,
    h.nombre_hito,
    h.estado_operativo,
    h.libre_acceso,
    h.latitud,
    h.longitud,
    STRING_AGG(cl.nombre_categoria, ', ' ORDER BY cl.nombre_categoria) AS categorias
FROM hito h
LEFT JOIN clasifica cl
    ON cl.nombre_estado    = h.nombre_estado
   AND cl.nombre_municipio = h.nombre_municipio
   AND cl.nombre_parroquia = h.nombre_parroquia
   AND cl.nombre_hito      = h.nombre_hito
GROUP BY h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito;