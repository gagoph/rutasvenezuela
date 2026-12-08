-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: funciones, procedimientos, triggers en PL/pgSQL y vistas del bloque
-- =============================================
SET search_path TO rutas;

-- Función auxiliar para obtener el día de la semana en español (coincide con los CHECK de horarios)
CREATE OR REPLACE FUNCTION fn_dia_semana_es(p_fecha DATE)
RETURNS VARCHAR AS $$
    SELECT CASE EXTRACT(DOW FROM p_fecha)
        WHEN 0 THEN 'domingo'
        WHEN 1 THEN 'lunes'
        WHEN 2 THEN 'martes'
        WHEN 3 THEN 'miércoles'
        WHEN 4 THEN 'jueves'
        WHEN 5 THEN 'viernes'
        WHEN 6 THEN 'sábado'
    END;
$$ LANGUAGE sql IMMUTABLE;

-- =============================================
-- 1. Territorio: participación total (Restricción 62)
-- =============================================

-- R62: Todo estado tiene al menos un municipio.
CREATE OR REPLACE FUNCTION fn_trg_estado_minimo_municipio()
RETURNS TRIGGER AS $$
DECLARE
    v_est VARCHAR := CASE WHEN TG_TABLE_NAME = 'estado' THEN NEW.nombre_estado ELSE OLD.nombre_estado END;
BEGIN
    IF EXISTS (SELECT 1 FROM estado WHERE nombre_estado = v_est)
       AND NOT EXISTS (SELECT 1 FROM municipio WHERE nombre_estado = v_est) THEN
        RAISE EXCEPTION 'El estado "%" debe tener al menos un municipio.', v_est;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_estado_minimo_municipio
    AFTER INSERT ON estado
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_estado_minimo_municipio();

CREATE CONSTRAINT TRIGGER trg_municipio_minimo_estado
    AFTER DELETE ON municipio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_estado_minimo_municipio();

-- R62: Todo municipio tiene al menos una parroquia.
CREATE OR REPLACE FUNCTION fn_trg_municipio_minimo_parroquia()
RETURNS TRIGGER AS $$
DECLARE
    v_est VARCHAR := CASE WHEN TG_TABLE_NAME = 'municipio' THEN NEW.nombre_estado    ELSE OLD.nombre_estado    END;
    v_mun VARCHAR := CASE WHEN TG_TABLE_NAME = 'municipio' THEN NEW.nombre_municipio ELSE OLD.nombre_municipio END;
BEGIN
    IF EXISTS (SELECT 1 FROM municipio WHERE nombre_estado = v_est AND nombre_municipio = v_mun)
       AND NOT EXISTS (SELECT 1 FROM parroquia WHERE nombre_estado = v_est AND nombre_municipio = v_mun) THEN
        RAISE EXCEPTION 'El municipio "%" (%) debe tener al menos una parroquia.', v_mun, v_est;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_municipio_minimo_parroquia
    AFTER INSERT ON municipio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_municipio_minimo_parroquia();

CREATE CONSTRAINT TRIGGER trg_parroquia_minimo_municipio
    AFTER DELETE ON parroquia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_municipio_minimo_parroquia();

-- =============================================
-- 2. Hitos: horarios (R43, R45) y clasificación mínima (R61)
-- =============================================

-- R43: Dos horarios del mismo hito en el mismo día no pueden solaparse.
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

-- R45 (lado 1): Un hito de libre acceso NO puede tener horarios registrados.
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

-- R45 (lado 2): Un hito que NO es de libre acceso debe tener al menos un horario.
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

-- R61: Todo hito debe pertenecer al menos a una categoría en CLASIFICA.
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

-- =============================================
-- 3. Experiencias: hitos en ruta (R50), guía adscrito (R51), contenido mínimo (R49) y detalles (R63)
-- =============================================

-- R50 (lado 1 - incluye_hito): todo hito incluido en una experiencia debe ser paso de su ruta.
CREATE OR REPLACE FUNCTION fn_trg_r50_incluye_hito()
RETURNS TRIGGER AS $$
DECLARE
    v_est_ruta VARCHAR;
    v_mun_ruta VARCHAR;
    v_nom_ruta VARCHAR;
BEGIN
    -- Si la fila fue borrada o reemplazada antes del COMMIT (p. ej. por CASCADE), no validar.
    IF NOT EXISTS (
        SELECT 1 FROM incluye_hito
        WHERE titulo           = NEW.titulo
          AND fecha_activacion = NEW.fecha_activacion
          AND nombre_estado    = NEW.nombre_estado
          AND nombre_municipio = NEW.nombre_municipio
          AND nombre_parroquia = NEW.nombre_parroquia
          AND nombre_hito      = NEW.nombre_hito
    ) THEN
        RETURN NULL;
    END IF;

    SELECT estado_ruta, municipio_ruta, nombre_ruta
    INTO v_est_ruta, v_mun_ruta, v_nom_ruta
    FROM experiencia
    WHERE titulo = NEW.titulo AND fecha_activacion = NEW.fecha_activacion;

    IF FOUND AND NOT EXISTS (
        SELECT 1 FROM paso_ruta pr
        WHERE pr.nombre_estado    = v_est_ruta
          AND pr.nombre_municipio = v_mun_ruta
          AND pr.nombre_ruta      = v_nom_ruta
          AND pr.estado_hito      = NEW.nombre_estado
          AND pr.municipio_hito   = NEW.nombre_municipio
          AND pr.parroquia_hito   = NEW.nombre_parroquia
          AND pr.nombre_hito      = NEW.nombre_hito
    ) THEN
        RAISE EXCEPTION 'El hito "%" no forma parte de los pasos de la ruta "%" de la experiencia "%".',
            NEW.nombre_hito, v_nom_ruta, NEW.titulo;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_r50_incluye_hito
    AFTER INSERT OR UPDATE ON incluye_hito
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_r50_incluye_hito();

-- R50 (lado 2 - experiencia): si se cambia la ruta de una experiencia, sus hitos incluidos deben seguir siendo pasos.
CREATE OR REPLACE FUNCTION fn_trg_r50_experiencia_ruta()
RETURNS TRIGGER AS $$
DECLARE
    v_est_ruta VARCHAR;
    v_mun_ruta VARCHAR;
    v_nom_ruta VARCHAR;
    v_hito     VARCHAR;
BEGIN
    SELECT estado_ruta, municipio_ruta, nombre_ruta
    INTO v_est_ruta, v_mun_ruta, v_nom_ruta
    FROM experiencia
    WHERE titulo = NEW.titulo AND fecha_activacion = NEW.fecha_activacion;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT ih.nombre_hito INTO v_hito
    FROM incluye_hito ih
    WHERE ih.titulo           = NEW.titulo
      AND ih.fecha_activacion = NEW.fecha_activacion
      AND NOT EXISTS (
          SELECT 1 FROM paso_ruta pr
          WHERE pr.nombre_estado    = v_est_ruta
            AND pr.nombre_municipio = v_mun_ruta
            AND pr.nombre_ruta      = v_nom_ruta
            AND pr.estado_hito      = ih.nombre_estado
            AND pr.municipio_hito   = ih.nombre_municipio
            AND pr.parroquia_hito   = ih.nombre_parroquia
            AND pr.nombre_hito      = ih.nombre_hito
      )
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'No se puede asignar la ruta "%" a la experiencia "%": el hito incluido "%" no es paso de esa ruta.',
            v_nom_ruta, NEW.titulo, v_hito;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_r50_experiencia_ruta
    AFTER UPDATE OF estado_ruta, municipio_ruta, nombre_ruta ON experiencia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_r50_experiencia_ruta();

-- R50 (lado 3 - paso_ruta): no se puede eliminar o modificar un paso si deja un hito incluido fuera de su ruta.
CREATE OR REPLACE FUNCTION fn_trg_r50_paso_ruta()
RETURNS TRIGGER AS $$
DECLARE
    v_exp VARCHAR;
BEGIN
    IF OLD.nombre_hito IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT e.titulo INTO v_exp
    FROM experiencia e
    JOIN incluye_hito ih
      ON ih.titulo           = e.titulo
     AND ih.fecha_activacion = e.fecha_activacion
    WHERE e.estado_ruta       = OLD.nombre_estado
      AND e.municipio_ruta    = OLD.nombre_municipio
      AND e.nombre_ruta       = OLD.nombre_ruta
      AND ih.nombre_estado    = OLD.estado_hito
      AND ih.nombre_municipio = OLD.municipio_hito
      AND ih.nombre_parroquia = OLD.parroquia_hito
      AND ih.nombre_hito      = OLD.nombre_hito
      AND NOT EXISTS (
          SELECT 1 FROM paso_ruta pr
          WHERE pr.nombre_estado    = e.estado_ruta
            AND pr.nombre_municipio = e.municipio_ruta
            AND pr.nombre_ruta      = e.nombre_ruta
            AND pr.estado_hito      = ih.nombre_estado
            AND pr.municipio_hito   = ih.nombre_municipio
            AND pr.parroquia_hito   = ih.nombre_parroquia
            AND pr.nombre_hito      = ih.nombre_hito
      )
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'No se puede quitar el hito "%" de la ruta "%": está incluido en la experiencia "%".',
            OLD.nombre_hito, OLD.nombre_ruta, v_exp;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_r50_paso_ruta
    AFTER DELETE OR UPDATE ON paso_ruta
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_r50_paso_ruta();

-- R51 (lado 1 - experiencia): el guía que dirige la experiencia debe estar adscrito a su ruta.
CREATE OR REPLACE FUNCTION fn_trg_r51_experiencia_guia()
RETURNS TRIGGER AS $$
DECLARE
    v_exp experiencia%ROWTYPE;
BEGIN
    SELECT * INTO v_exp
    FROM experiencia
    WHERE titulo = NEW.titulo AND fecha_activacion = NEW.fecha_activacion;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM adscrito a
        WHERE a.num_rtn          = v_exp.num_rtn_guia
          AND a.cod_licencia     = v_exp.cod_licencia_guia
          AND a.nombre_estado    = v_exp.estado_ruta
          AND a.nombre_municipio = v_exp.municipio_ruta
          AND a.nombre_ruta      = v_exp.nombre_ruta
    ) THEN
        RAISE EXCEPTION 'El guía % (licencia %) no está adscrito a la ruta "%" (% - %).',
            v_exp.num_rtn_guia, v_exp.cod_licencia_guia, v_exp.nombre_ruta, v_exp.estado_ruta, v_exp.municipio_ruta;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_r51_experiencia_guia
    AFTER INSERT OR UPDATE OF num_rtn_guia, cod_licencia_guia, estado_ruta, municipio_ruta, nombre_ruta ON experiencia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_r51_experiencia_guia();

-- R51 (lado 2 - adscrito): no se puede eliminar o cambiar la adscripción si el guía dirige una experiencia en esa ruta.
CREATE OR REPLACE FUNCTION fn_trg_r51_adscrito()
RETURNS TRIGGER AS $$
DECLARE
    v_exp VARCHAR;
BEGIN
    SELECT e.titulo INTO v_exp
    FROM experiencia e
    WHERE e.num_rtn_guia      = OLD.num_rtn
      AND e.cod_licencia_guia = OLD.cod_licencia
      AND e.estado_ruta       = OLD.nombre_estado
      AND e.municipio_ruta    = OLD.nombre_municipio
      AND e.nombre_ruta       = OLD.nombre_ruta
      AND NOT EXISTS (
          SELECT 1 FROM adscrito a
          WHERE a.num_rtn          = e.num_rtn_guia
            AND a.cod_licencia     = e.cod_licencia_guia
            AND a.nombre_estado    = e.estado_ruta
            AND a.nombre_municipio = e.municipio_ruta
            AND a.nombre_ruta      = e.nombre_ruta
      )
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'No se puede eliminar la adscripción del guía % (%) en la ruta "%": dirige la experiencia "%".',
            OLD.num_rtn, OLD.cod_licencia, OLD.nombre_ruta, v_exp;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_r51_adscrito
    AFTER DELETE OR UPDATE ON adscrito
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_r51_adscrito();

-- R49: Toda experiencia debe incluir al menos un hito o al menos un servicio.
CREATE OR REPLACE FUNCTION fn_trg_experiencia_minimo_contenido()
RETURNS TRIGGER AS $$
DECLARE
    v_tit VARCHAR := CASE WHEN TG_TABLE_NAME = 'experiencia' THEN NEW.titulo           ELSE OLD.titulo           END;
    v_fec DATE    := CASE WHEN TG_TABLE_NAME = 'experiencia' THEN NEW.fecha_activacion ELSE OLD.fecha_activacion END;
BEGIN
    IF EXISTS (SELECT 1 FROM experiencia WHERE titulo = v_tit AND fecha_activacion = v_fec)
       AND NOT EXISTS (SELECT 1 FROM incluye_hito WHERE titulo = v_tit AND fecha_activacion = v_fec)
       AND NOT EXISTS (SELECT 1 FROM incluye_servicio WHERE titulo = v_tit AND fecha_activacion = v_fec) THEN
        RAISE EXCEPTION 'La experiencia "%" (%) debe incluir al menos un hito o al menos un servicio.', v_tit, v_fec;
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

-- R63: Todo servicio incluido tiene al menos un detalle.
CREATE OR REPLACE FUNCTION fn_trg_incluye_servicio_minimo_detalle()
RETURNS TRIGGER AS $$
DECLARE
    v_tit VARCHAR := CASE WHEN TG_TABLE_NAME = 'incluye_servicio' THEN NEW.titulo           ELSE OLD.titulo           END;
    v_fec DATE    := CASE WHEN TG_TABLE_NAME = 'incluye_servicio' THEN NEW.fecha_activacion ELSE OLD.fecha_activacion END;
    v_rif VARCHAR := CASE WHEN TG_TABLE_NAME = 'incluye_servicio' THEN NEW.rif_comercio     ELSE OLD.rif_comercio     END;
BEGIN
    IF EXISTS (
        SELECT 1 FROM incluye_servicio
        WHERE titulo = v_tit AND fecha_activacion = v_fec AND rif_comercio = v_rif
    ) AND NOT EXISTS (
        SELECT 1 FROM detalle_incluye_servicio
        WHERE titulo = v_tit AND fecha_activacion = v_fec AND rif_comercio = v_rif
    ) THEN
        RAISE EXCEPTION 'El servicio del comercio % en la experiencia "%" (%) debe tener al menos un detalle.',
            v_rif, v_tit, v_fec;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_incluye_servicio_minimo_detalle
    AFTER INSERT ON incluye_servicio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_incluye_servicio_minimo_detalle();

CREATE CONSTRAINT TRIGGER trg_detalle_incluye_servicio_minimo
    AFTER DELETE ON detalle_incluye_servicio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_incluye_servicio_minimo_detalle();

-- =============================================
-- 4. Credenciales: vencimiento (R57), vigencia y cupo (R58, R59), horarios (R56, R60) y detalles (R64)
-- =============================================

-- R57: Está vencida si y solo si su fecha programada ya pasó (comparación por FECHA, no por hora).
CREATE OR REPLACE FUNCTION fn_trg_credencial_vencimiento()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.estado = 'vencido' AND CURRENT_DATE <= CAST(NEW.fecha_hora_programada AS DATE) THEN
        RAISE EXCEPTION 'La credencial "%" no puede estar vencida: su fecha programada (%) aún no ha pasado.',
            NEW.cod_verificacion, CAST(NEW.fecha_hora_programada AS DATE);
    END IF;

    IF NEW.estado = 'emitido' AND CURRENT_DATE > CAST(NEW.fecha_hora_programada AS DATE) THEN
        RAISE EXCEPTION 'La credencial "%" no puede estar en estado "emitido": su fecha programada (%) ya pasó.',
            NEW.cod_verificacion, CAST(NEW.fecha_hora_programada AS DATE);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_credencial_vencimiento
    BEFORE INSERT OR UPDATE OF estado, fecha_hora_programada ON credencial
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_vencimiento();

-- R57 (mantenimiento): actualiza de 'emitido' a 'vencido' todas las credenciales cuya fecha programada ya pasó.
CREATE OR REPLACE FUNCTION fn_actualizar_credenciales_vencidas()
RETURNS INTEGER AS $$
DECLARE
    v_actualizadas INTEGER;
BEGIN
    UPDATE credencial
    SET estado = 'vencido'
    WHERE estado = 'emitido'
      AND CURRENT_DATE > CAST(fecha_hora_programada AS DATE);

    GET DIAGNOSTICS v_actualizadas = ROW_COUNT;
    RETURN v_actualizadas;
END;
$$ LANGUAGE plpgsql;

-- R58 y R59 (lado credencial): fecha programada dentro de vigencia de la experiencia y cupo máximo por grupo.
CREATE OR REPLACE FUNCTION fn_trg_credencial_experiencia_vigencia_cupo()
RETURNS TRIGGER AS $$
DECLARE
    v_cupo_max INTEGER;
    v_vence    DATE;
    v_ocupados INTEGER;
BEGIN
    IF NEW.titulo_exp IS NULL THEN
        RETURN NEW;
    END IF;

    -- Bloqueo de concurrencia por experiencia usando su clave natural (titulo, fecha_activacion)
    PERFORM pg_advisory_xact_lock(hashtext(NEW.titulo_exp || NEW.fecha_act_exp::text));

    SELECT cupo_maximo, fecha_vencimiento
    INTO v_cupo_max, v_vence
    FROM experiencia
    WHERE titulo = NEW.titulo_exp AND fecha_activacion = NEW.fecha_act_exp;

    -- R58: fecha programada dentro de [fecha_activacion, fecha_vencimiento]
    IF CAST(NEW.fecha_hora_programada AS DATE) < NEW.fecha_act_exp
       OR CAST(NEW.fecha_hora_programada AS DATE) > v_vence THEN
        RAISE EXCEPTION 'La fecha programada (%) está fuera de la vigencia de la experiencia "%" (% a %).',
            CAST(NEW.fecha_hora_programada AS DATE), NEW.titulo_exp, NEW.fecha_act_exp, v_vence;
    END IF;

    -- R59: cupo máximo por grupo (misma experiencia y misma fecha_hora_programada, excluyendo canceladas)
    IF NEW.estado <> 'cancelado' THEN
        SELECT COALESCE(SUM(cantidad_beneficiarios), 0) INTO v_ocupados
        FROM credencial
        WHERE titulo_exp = NEW.titulo_exp
          AND fecha_act_exp = NEW.fecha_act_exp
          AND fecha_hora_programada = NEW.fecha_hora_programada
          AND estado <> 'cancelado'
          AND (TG_OP = 'INSERT' OR cod_verificacion <> OLD.cod_verificacion);

        IF (v_ocupados + NEW.cantidad_beneficiarios) > v_cupo_max THEN
            RAISE EXCEPTION 'Cupo excedido en la experiencia "%" para el %: disponibles %, solicitados %.',
                NEW.titulo_exp, NEW.fecha_hora_programada, (v_cupo_max - v_ocupados), NEW.cantidad_beneficiarios;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_credencial_experiencia_vigencia_cupo
    BEFORE INSERT OR UPDATE OF titulo_exp, fecha_act_exp, fecha_hora_programada, cantidad_beneficiarios, estado ON credencial
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_experiencia_vigencia_cupo();

-- R58 y R59 (lado experiencia): impide reducir cupo_maximo bajo algún grupo reservado o dejar credenciales fuera de vigencia.
CREATE OR REPLACE FUNCTION fn_trg_experiencia_vigencia_y_cupo()
RETURNS TRIGGER AS $$
DECLARE
    v_max_grupo INTEGER;
    v_fuera     INTEGER;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext(OLD.titulo || OLD.fecha_activacion::text));

    -- R59 (lado 2)
    SELECT COALESCE(MAX(total_grupo), 0) INTO v_max_grupo
    FROM (
        SELECT SUM(cantidad_beneficiarios) AS total_grupo
        FROM credencial
        WHERE titulo_exp = OLD.titulo
          AND fecha_act_exp = OLD.fecha_activacion
          AND estado <> 'cancelado'
        GROUP BY fecha_hora_programada
    ) grupos;

    IF NEW.cupo_maximo < v_max_grupo THEN
        RAISE EXCEPTION 'No se puede reducir el cupo máximo de "%" a %: existe un grupo con % beneficiarios reservados.',
            NEW.titulo, NEW.cupo_maximo, v_max_grupo;
    END IF;

    -- R58 (lado 2)
    SELECT COUNT(*) INTO v_fuera
    FROM credencial
    WHERE titulo_exp = OLD.titulo
      AND fecha_act_exp = OLD.fecha_activacion
      AND (CAST(fecha_hora_programada AS DATE) < NEW.fecha_activacion
           OR CAST(fecha_hora_programada AS DATE) > NEW.fecha_vencimiento);

    IF v_fuera > 0 THEN
        RAISE EXCEPTION 'No se puede cambiar la vigencia de "%" (% a %): existen % credencial(es) programadas fuera de ese rango.',
            NEW.titulo, NEW.fecha_activacion, NEW.fecha_vencimiento, v_fuera;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_experiencia_vigencia_y_cupo
    BEFORE UPDATE OF cupo_maximo, fecha_activacion, fecha_vencimiento ON experiencia
    FOR EACH ROW EXECUTE FUNCTION fn_trg_experiencia_vigencia_y_cupo();

-- R56 y R60: Canje dentro del horario del hito (salvo libre_acceso) o del comercio (servicio).
CREATE OR REPLACE FUNCTION fn_trg_credencial_horario_canje()
RETURNS TRIGGER AS $$
DECLARE
    v_dia   VARCHAR;
    v_hora  TIME;
    v_libre BOOLEAN;
BEGIN
    IF NEW.fecha_hora_canje IS NULL THEN
        RETURN NEW;
    END IF;

    v_dia  := fn_dia_semana_es(CAST(NEW.fecha_hora_canje AS DATE));
    v_hora := CAST(NEW.fecha_hora_canje AS TIME);

    -- R56: credencial de hito
    IF NEW.nombre_hito IS NOT NULL THEN
        SELECT libre_acceso INTO v_libre
        FROM hito
        WHERE nombre_estado    = NEW.estado_hito
          AND nombre_municipio = NEW.municipio_hito
          AND nombre_parroquia = NEW.parroquia_hito
          AND nombre_hito      = NEW.nombre_hito;

        IF v_libre IS FALSE AND NOT EXISTS (
            SELECT 1 FROM horario_hito hh
            WHERE hh.nombre_estado    = NEW.estado_hito
              AND hh.nombre_municipio = NEW.municipio_hito
              AND hh.nombre_parroquia = NEW.parroquia_hito
              AND hh.nombre_hito      = NEW.nombre_hito
              AND hh.dia_semana       = v_dia
              AND v_hora >= hh.hora_apertura
              AND v_hora <= hh.hora_cierre
        ) THEN
            RAISE EXCEPTION 'La credencial "%" no puede canjearse el % a las %: fuera del horario del hito "%".',
                NEW.cod_verificacion, v_dia, v_hora, NEW.nombre_hito;
        END IF;
    END IF;

    -- R60: credencial de servicio comercial
    IF NEW.rif_servicio IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM horario_comercio hc
            WHERE hc.rif        = NEW.rif_servicio
              AND hc.dia_semana = v_dia
              AND v_hora >= hc.hora_apert
              AND v_hora <= hc.hora_cierr
        ) THEN
            RAISE EXCEPTION 'La credencial "%" no puede canjearse el % a las %: fuera del horario del comercio %.',
                NEW.cod_verificacion, v_dia, v_hora, NEW.rif_servicio;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_credencial_horario_canje
    BEFORE INSERT OR UPDATE OF fecha_hora_canje, estado ON credencial
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_horario_canje();

-- R64: Hay detalles de reserva si y solo si la credencial reserva un servicio.
CREATE OR REPLACE FUNCTION fn_trg_detalle_reserva_solo_servicio()
RETURNS TRIGGER AS $$
DECLARE
    v_rif VARCHAR;
BEGIN
    SELECT rif_servicio INTO v_rif
    FROM credencial
    WHERE cod_verificacion = NEW.cod_verificacion;

    IF v_rif IS NULL THEN
        RAISE EXCEPTION 'La credencial "%" no reserva un servicio comercial; no puede tener detalles de reserva.',
            NEW.cod_verificacion;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_detalle_reserva_solo_servicio
    BEFORE INSERT OR UPDATE ON detalle_reserva_servicio
    FOR EACH ROW EXECUTE FUNCTION fn_trg_detalle_reserva_solo_servicio();

CREATE OR REPLACE FUNCTION fn_trg_credencial_servicio_minimo_detalle()
RETURNS TRIGGER AS $$
DECLARE
    v_cod VARCHAR := CASE WHEN TG_TABLE_NAME = 'credencial' THEN NEW.cod_verificacion ELSE OLD.cod_verificacion END;
    v_rif VARCHAR;
BEGIN
    SELECT rif_servicio INTO v_rif
    FROM credencial
    WHERE cod_verificacion = v_cod;

    IF FOUND AND v_rif IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM detalle_reserva_servicio WHERE cod_verificacion = v_cod
    ) THEN
        RAISE EXCEPTION 'La credencial de servicio "%" debe tener al menos un detalle en DETALLE_RESERVA_SERVICIO.', v_cod;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_credencial_servicio_minimo_detalle
    AFTER INSERT OR UPDATE OF rif_servicio ON credencial
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_servicio_minimo_detalle();

CREATE CONSTRAINT TRIGGER trg_detalle_reserva_minimo
    AFTER DELETE ON detalle_reserva_servicio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_credencial_servicio_minimo_detalle();

-- =============================================
-- 5. Funciones y procedimientos de apoyo
-- =============================================

-- Devuelve los cupos disponibles de una experiencia para una fecha/hora programada específica.
CREATE OR REPLACE FUNCTION fn_cupos_disponibles(
    p_titulo            VARCHAR,
    p_fecha_activacion  DATE,
    p_fecha_hora_prog   TIMESTAMP
)
RETURNS INTEGER AS $$
DECLARE
    v_cupo_max INTEGER;
    v_ocupados INTEGER;
BEGIN
    SELECT cupo_maximo INTO v_cupo_max
    FROM experiencia
    WHERE titulo = p_titulo AND fecha_activacion = p_fecha_activacion;

    IF v_cupo_max IS NULL THEN
        RAISE EXCEPTION 'La experiencia "%" (%) no existe.', p_titulo, p_fecha_activacion;
    END IF;

    SELECT COALESCE(SUM(cantidad_beneficiarios), 0) INTO v_ocupados
    FROM credencial
    WHERE titulo_exp = p_titulo
      AND fecha_act_exp = p_fecha_activacion
      AND fecha_hora_programada = p_fecha_hora_prog
      AND estado <> 'cancelado';

    RETURN v_cupo_max - v_ocupados;
END;
$$ LANGUAGE plpgsql STABLE;

-- Canjea una credencial verificando que corresponda al comercio o guía validador asignado (R53, R54, R55, R56, R60).
CREATE OR REPLACE PROCEDURE sp_validar_credencial(
    p_cod_verificacion   VARCHAR,
    p_rif_validador      VARCHAR DEFAULT NULL,
    p_rtn_validador      VARCHAR DEFAULT NULL,
    p_licencia_validador VARCHAR DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_cred credencial%ROWTYPE;
BEGIN
    SELECT * INTO v_cred
    FROM credencial
    WHERE cod_verificacion = p_cod_verificacion
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La credencial "%" no existe.', p_cod_verificacion;
    END IF;

    IF v_cred.estado <> 'emitido' THEN
        RAISE EXCEPTION 'La credencial "%" no puede canjearse porque su estado actual es "%".',
            p_cod_verificacion, v_cred.estado;
    END IF;

    -- Comprobar que quien valida coincide con el validador asignado al emitir la credencial (R53)
    IF p_rif_validador IS NOT NULL AND p_rtn_validador IS NULL AND p_licencia_validador IS NULL THEN
        IF v_cred.rif_validador IS DISTINCT FROM p_rif_validador THEN
            RAISE EXCEPTION 'La credencial "%" corresponde a otro validador.', p_cod_verificacion;
        END IF;
    ELSIF p_rif_validador IS NULL AND p_rtn_validador IS NOT NULL AND p_licencia_validador IS NOT NULL THEN
        IF v_cred.rtn_validador IS DISTINCT FROM p_rtn_validador
           OR v_cred.licencia_validador IS DISTINCT FROM p_licencia_validador THEN
            RAISE EXCEPTION 'La credencial "%" corresponde a otro validador.', p_cod_verificacion;
        END IF;
    ELSE
        RAISE EXCEPTION 'Debe indicar exactamente un validador: RIF del comercio, o RTN y licencia del guía.';
    END IF;

    -- Las restricciones R55 (fecha programada) y R56/R60 (horario operativo) se validan automáticamente en el UPDATE.
    UPDATE credencial
    SET estado           = 'canjeado',
        fecha_hora_canje = LOCALTIMESTAMP
    WHERE cod_verificacion = p_cod_verificacion;
END;
$$;

-- =============================================
-- 6. Vistas del Bloque 2
-- =============================================

CREATE OR REPLACE VIEW vw_experiencias_catalogo AS
SELECT
    e.titulo,
    e.fecha_activacion,
    e.fecha_vencimiento,
    e.precio_total,
    e.porcentaje_descuento,
    ROUND(e.precio_total * (1 - e.porcentaje_descuento / 100.0), 2) AS precio_final,
    e.cupo_minimo,
    e.cupo_maximo,
    e.codigo_promocional,
    e.rif_promotor,
    e.num_rtn_guia,
    e.cod_licencia_guia,
    e.estado_ruta,
    e.municipio_ruta,
    e.nombre_ruta
FROM experiencia e;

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

-- =============================================================================
-- CONSULTAS COMPLEJAS, FUNCIONALIDADES DE VALOR AGREGADO Y REPORTES (PL/pgSQL)
-- Requisitos cubiertos: REQ-CON-04, REQ-CON-05, REQ-CON-07, REQ-FVA-03, REQ-REP-02
-- =============================================================================

-- =============================================
-- 7. REQ-CON-05: Visor de Realidad Aumentada por proximidad 3D (HU-TER-04)
-- =============================================

CREATE OR REPLACE FUNCTION fn_anclajes_ra_cercanos(
    p_latitud   NUMERIC,
    p_longitud  NUMERIC,
    p_elevacion NUMERIC
)
RETURNS TABLE (
    nombre_estado       VARCHAR,
    nombre_municipio    VARCHAR,
    nombre_parroquia    VARCHAR,
    nombre_hito         VARCHAR,
    num_anclaje         INTEGER,
    id_recurso_3d       VARCHAR,
    latitud             NUMERIC,
    longitud            NUMERIC,
    altitud_snm         NUMERIC,
    azimut              NUMERIC,
    inclinacion         NUMERIC,
    rotacion            NUMERIC,
    radio_activacion    NUMERIC,
    escala              NUMERIC,
    distancia_3d_metros NUMERIC,
    hipervinculos       TEXT[]
) AS $$
#variable_conflict use_column
BEGIN
    RETURN QUERY
    WITH calculos AS (
        SELECT
            pa.nombre_estado,
            pa.nombre_municipio,
            pa.nombre_parroquia,
            pa.nombre_hito,
            pa.num_anclaje,
            pa.id_recurso_3d,
            pa.latitud,
            pa.longitud,
            (h.elevacion + pa.altitud_suelo) AS altitud_snm,
            pa.azimut,
            pa.inclinacion,
            pa.rotacion,
            pa.radio_activacion,
            pa.escala,
            -- Distancia horizontal (Haversine, R = 6371000 m), protegida contra errores de precisión flotante
            (2 * 6371000 * ASIN(LEAST(1.0, SQRT(
                POWER(SIN(RADIANS(pa.latitud - p_latitud) / 2), 2) +
                COS(RADIANS(p_latitud)) * COS(RADIANS(pa.latitud)) *
                POWER(SIN(RADIANS(pa.longitud - p_longitud) / 2), 2)
            )))) AS dist_horiz,
            -- Diferencia vertical en metros
            ((h.elevacion + pa.altitud_suelo) - p_elevacion) AS dist_vert
        FROM punto_anclaje pa
        JOIN hito h
          ON h.nombre_estado    = pa.nombre_estado
         AND h.nombre_municipio = pa.nombre_municipio
         AND h.nombre_parroquia = pa.nombre_parroquia
         AND h.nombre_hito      = pa.nombre_hito
        WHERE h.estado_operativo <> 'cerrado permanentemente'
    ),
    resultados AS (
        SELECT
            c.*,
            ROUND(SQRT(POWER(c.dist_horiz, 2) + POWER(c.dist_vert, 2))::NUMERIC, 2) AS dist_3d
        FROM calculos c
        WHERE SQRT(POWER(c.dist_horiz, 2) + POWER(c.dist_vert, 2)) <= c.radio_activacion
    )
    SELECT
        r.nombre_estado,
        r.nombre_municipio,
        r.nombre_parroquia,
        r.nombre_hito,
        r.num_anclaje,
        r.id_recurso_3d,
        r.latitud,
        r.longitud,
        r.altitud_snm,
        r.azimut,
        r.inclinacion,
        r.rotacion,
        r.radio_activacion,
        r.escala,
        r.dist_3d,
        COALESCE(
            ARRAY(
                SELECT ha.hipervinculo::TEXT
                FROM hipervinculo_anclaje ha
                WHERE ha.nombre_estado    = r.nombre_estado
                  AND ha.nombre_municipio = r.nombre_municipio
                  AND ha.nombre_parroquia = r.nombre_parroquia
                  AND ha.nombre_hito      = r.nombre_hito
                  AND ha.num_anclaje      = r.num_anclaje
                ORDER BY ha.hipervinculo
            ),
            ARRAY[]::TEXT[]
        )
    FROM resultados r
    ORDER BY r.dist_3d ASC;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================
-- 8. REQ-CON-07: Verificación de credenciales y promociones vigentes (HU-COM-03)
-- =============================================

-- Verifica sin modificar datos si una credencial es auténtica y canjeable ahora mismo.
-- Opcionalmente recibe el validador (RIF, o RTN + licencia) para confirmar que le corresponde (pantalla GC-02).
CREATE OR REPLACE FUNCTION fn_verificar_credencial(
    p_cod_verificacion   VARCHAR,
    p_rif_validador      VARCHAR DEFAULT NULL,
    p_rtn_validador      VARCHAR DEFAULT NULL,
    p_licencia_validador VARCHAR DEFAULT NULL
)
RETURNS TABLE (
    existe                 BOOLEAN,
    es_canjeable           BOOLEAN,
    estado_actual          VARCHAR,
    motivo                 TEXT,
    tipo_reserva           VARCHAR,
    descripcion_reserva    TEXT,
    fecha_hora_programada  TIMESTAMP,
    cantidad_beneficiarios INTEGER,
    monto_abonado          NUMERIC
) AS $$
DECLARE
    v_cred  credencial%ROWTYPE;
    v_dia   VARCHAR;
    v_hora  TIME := LOCALTIME;
    v_libre BOOLEAN;
    v_tipo  VARCHAR;
    v_desc  TEXT;
BEGIN
    SELECT * INTO v_cred
    FROM credencial
    WHERE cod_verificacion = p_cod_verificacion;

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, FALSE, NULL::VARCHAR, 'Código de verificación no encontrado.'::TEXT,
                            NULL::VARCHAR, NULL::TEXT, NULL::TIMESTAMP, NULL::INTEGER, NULL::NUMERIC;
        RETURN;
    END IF;

    IF v_cred.nombre_hito IS NOT NULL THEN
        v_tipo := 'hito';
        v_desc := v_cred.nombre_hito || ' (' || v_cred.parroquia_hito || ', ' || v_cred.municipio_hito || ')';
    ELSIF v_cred.rif_servicio IS NOT NULL THEN
        v_tipo := 'servicio';
        SELECT razon_social::TEXT INTO v_desc FROM comercio WHERE rif = v_cred.rif_servicio;
    ELSE
        v_tipo := 'experiencia';
        v_desc := v_cred.titulo_exp::TEXT;
    END IF;

    -- Comprobar si corresponde al validador consultante (cuando se envía)
    IF p_rif_validador IS NOT NULL AND v_cred.rif_validador IS DISTINCT FROM p_rif_validador THEN
        RETURN QUERY SELECT TRUE, FALSE, v_cred.estado,
                            'La credencial corresponde a otro validador.'::TEXT,
                            v_tipo, v_desc, v_cred.fecha_hora_programada,
                            v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
        RETURN;
    END IF;

    IF (p_rtn_validador IS NOT NULL OR p_licencia_validador IS NOT NULL)
       AND (v_cred.rtn_validador IS DISTINCT FROM p_rtn_validador
            OR v_cred.licencia_validador IS DISTINCT FROM p_licencia_validador) THEN
        RETURN QUERY SELECT TRUE, FALSE, v_cred.estado,
                            'La credencial corresponde a otro validador.'::TEXT,
                            v_tipo, v_desc, v_cred.fecha_hora_programada,
                            v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
        RETURN;
    END IF;

    IF v_cred.estado <> 'emitido' THEN
        RETURN QUERY SELECT TRUE, FALSE, v_cred.estado,
                            ('La credencial no está disponible para canje (estado: ' || v_cred.estado || ').')::TEXT,
                            v_tipo, v_desc, v_cred.fecha_hora_programada,
                            v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
        RETURN;
    END IF;

    IF CURRENT_DATE > CAST(v_cred.fecha_hora_programada AS DATE) THEN
        RETURN QUERY SELECT TRUE, FALSE, 'vencido'::VARCHAR,
                            ('La credencial está vencida: su fecha programada fue el ' || TO_CHAR(v_cred.fecha_hora_programada, 'DD/MM/YYYY') || '.')::TEXT,
                            v_tipo, v_desc, v_cred.fecha_hora_programada,
                            v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
        RETURN;
    END IF;

    IF CAST(v_cred.fecha_hora_programada AS DATE) <> CURRENT_DATE THEN
        RETURN QUERY SELECT TRUE, FALSE, v_cred.estado,
                            ('La fecha programada es ' || TO_CHAR(v_cred.fecha_hora_programada, 'DD/MM/YYYY') || ', no hoy.')::TEXT,
                            v_tipo, v_desc, v_cred.fecha_hora_programada,
                            v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
        RETURN;
    END IF;

    v_dia := fn_dia_semana_es(CURRENT_DATE);

    -- Validar horario operativo si es hito (no libre acceso) o servicio comercial
    IF v_cred.nombre_hito IS NOT NULL THEN
        SELECT libre_acceso INTO v_libre
        FROM hito
        WHERE nombre_estado = v_cred.estado_hito AND nombre_municipio = v_cred.municipio_hito
          AND nombre_parroquia = v_cred.parroquia_hito AND nombre_hito = v_cred.nombre_hito;

        IF v_libre IS FALSE AND NOT EXISTS (
            SELECT 1 FROM horario_hito hh
            WHERE hh.nombre_estado = v_cred.estado_hito AND hh.nombre_municipio = v_cred.municipio_hito
              AND hh.nombre_parroquia = v_cred.parroquia_hito AND hh.nombre_hito = v_cred.nombre_hito
              AND hh.dia_semana = v_dia AND v_hora BETWEEN hh.hora_apertura AND hh.hora_cierre
        ) THEN
            RETURN QUERY SELECT TRUE, FALSE, v_cred.estado,
                                'Fuera del horario de visita autorizado del hito para hoy.'::TEXT,
                                v_tipo, v_desc, v_cred.fecha_hora_programada,
                                v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
            RETURN;
        END IF;
    ELSIF v_cred.rif_servicio IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM horario_comercio hc
            WHERE hc.rif = v_cred.rif_servicio AND hc.dia_semana = v_dia
              AND v_hora BETWEEN hc.hora_apert AND hc.hora_cierr
        ) THEN
            RETURN QUERY SELECT TRUE, FALSE, v_cred.estado,
                                'Fuera del horario comercial autorizado para hoy.'::TEXT,
                                v_tipo, v_desc, v_cred.fecha_hora_programada,
                                v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
            RETURN;
        END IF;
    END IF;

    RETURN QUERY SELECT TRUE, TRUE, v_cred.estado, 'Credencial válida y canjeable ahora.'::TEXT,
                        v_tipo, v_desc, v_cred.fecha_hora_programada,
                        v_cred.cantidad_beneficiarios, v_cred.monto_abonado;
END;
$$ LANGUAGE plpgsql STABLE;

-- Experiencias promocionales vigentes aplicables a una ruta específica.
CREATE OR REPLACE FUNCTION fn_promociones_vigentes_ruta(
    p_nombre_estado    VARCHAR,
    p_nombre_municipio VARCHAR,
    p_nombre_ruta      VARCHAR,
    p_fecha            DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
    titulo               VARCHAR,
    fecha_activacion     DATE,
    fecha_vencimiento    DATE,
    descripcion          TEXT,
    precio_total         NUMERIC,
    porcentaje_descuento NUMERIC,
    precio_final         NUMERIC,
    cupo_minimo          INTEGER,
    cupo_maximo          INTEGER,
    codigo_promocional   VARCHAR,
    comercio_promotor    VARCHAR,
    guia_responsable     TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        e.titulo,
        e.fecha_activacion,
        e.fecha_vencimiento,
        e.descripcion::TEXT,
        e.precio_total,
        e.porcentaje_descuento,
        ROUND(e.precio_total * (1 - e.porcentaje_descuento / 100.0), 2) AS precio_final,
        e.cupo_minimo,
        e.cupo_maximo,
        e.codigo_promocional,
        c.razon_social::VARCHAR AS comercio_promotor,
        (g.nombres || ' ' || g.apellidos)::TEXT AS guia_responsable
    FROM experiencia e
    JOIN comercio c ON c.rif = e.rif_promotor
    JOIN guia g ON g.num_rtn = e.num_rtn_guia AND g.cod_licencia = e.cod_licencia_guia
    WHERE e.estado_ruta    = p_nombre_estado
      AND e.municipio_ruta = p_nombre_municipio
      AND e.nombre_ruta    = p_nombre_ruta
      AND p_fecha BETWEEN e.fecha_activacion AND e.fecha_vencimiento
    ORDER BY e.fecha_vencimiento ASC;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================
-- 9. REQ-CON-04: Valoraciones y seguridad percibida verificadas (HU-REP-03)
-- =============================================

-- Evaluaciones verificadas de una ruta (respaldadas por recorrido completado).
CREATE OR REPLACE FUNCTION fn_evaluaciones_ruta(
    p_nombre_estado    VARCHAR,
    p_nombre_municipio VARCHAR,
    p_nombre_ruta      VARCHAR
)
RETURNS TABLE (
    cod_resena       INTEGER,
    calificacion     INTEGER,
    indice_seguridad INTEGER,
    fecha_emision    DATE,
    opinion          TEXT,
    visitante        TEXT,
    fecha_recorrido  TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        ev.cod_resena,
        ev.calificacion,
        ev.indice_seguridad,
        ev.fecha_emision,
        ev.opinion::TEXT,
        (split_part(v.nombres, ' ', 1) || ' ' || left(v.apellidos, 1) || '.')::TEXT AS visitante,
        r.fecha_hora_fin AS fecha_recorrido
    FROM evaluacion ev
    JOIN recorrido r
      ON r.tipo_documento    = ev.tipo_doc_rec
     AND r.num_documento     = ev.num_doc_rec
     AND r.fecha_hora_inicio = ev.fecha_hora_ini_rec
    JOIN visitante v
      ON v.tipo_documento = r.tipo_documento
     AND v.num_documento  = r.num_documento
    WHERE r.nombre_estado    = p_nombre_estado
      AND r.nombre_municipio = p_nombre_municipio
      AND r.nombre_ruta      = p_nombre_ruta
      AND r.fecha_hora_fin IS NOT NULL
    ORDER BY ev.fecha_emision DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = rutas, public;

-- Evaluaciones verificadas de un hito (respaldadas por visita registrada).
CREATE OR REPLACE FUNCTION fn_evaluaciones_hito(
    p_nombre_estado    VARCHAR,
    p_nombre_municipio VARCHAR,
    p_nombre_parroquia VARCHAR,
    p_nombre_hito      VARCHAR
)
RETURNS TABLE (
    cod_resena       INTEGER,
    calificacion     INTEGER,
    indice_seguridad INTEGER,
    fecha_emision    DATE,
    opinion          TEXT,
    visitante        TEXT,
    fecha_visita     TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        ev.cod_resena,
        ev.calificacion,
        ev.indice_seguridad,
        ev.fecha_emision,
        ev.opinion::TEXT,
        (split_part(v.nombres, ' ', 1) || ' ' || left(v.apellidos, 1) || '.')::TEXT AS visitante,
        vis.fecha_hora AS fecha_visita
    FROM evaluacion ev
    JOIN visita vis
      ON vis.tipo_documento = ev.tipo_doc_vis
     AND vis.num_documento  = ev.num_doc_vis
     AND vis.fecha_hora     = ev.fecha_hora_vis
    JOIN visitante v
      ON v.tipo_documento = vis.tipo_documento
     AND v.num_documento  = vis.num_documento
    WHERE vis.nombre_estado    = p_nombre_estado
      AND vis.nombre_municipio = p_nombre_municipio
      AND vis.nombre_parroquia = p_nombre_parroquia
      AND vis.nombre_hito      = p_nombre_hito
    ORDER BY ev.fecha_emision DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = rutas, public;

-- =============================================
-- 10. REQ-FVA-03: Alerta de seguridad al planificar una ruta (HU-REP-03)
-- =============================================

CREATE OR REPLACE FUNCTION fn_alerta_seguridad_ruta(
    p_nombre_estado    VARCHAR,
    p_nombre_municipio VARCHAR,
    p_nombre_ruta      VARCHAR
)
RETURNS TABLE (
    tipo_alerta     VARCHAR,
    elemento        TEXT,
    severidad       VARCHAR,
    detalle         TEXT,
    valor_seguridad NUMERIC
) AS $$
BEGIN
    -- 1) Incidencias activas sobre hitos de la ruta
    RETURN QUERY
    SELECT DISTINCT
        'incidencia_hito'::VARCHAR,
        i.nombre_hito::TEXT,
        i.severidad::VARCHAR,
        i.narrativa::TEXT,
        NULL::NUMERIC
    FROM paso_ruta pr
    JOIN incidencia i
      ON i.estado_hito    = pr.estado_hito
     AND i.municipio_hito = pr.municipio_hito
     AND i.parroquia_hito = pr.parroquia_hito
     AND i.nombre_hito    = pr.nombre_hito
    WHERE pr.nombre_estado    = p_nombre_estado
      AND pr.nombre_municipio = p_nombre_municipio
      AND pr.nombre_ruta      = p_nombre_ruta
      AND i.estado            = 'activo';

    -- 2) Incidencias activas en tramos de acceso de hitos o tramos de paradas de la ruta
    RETURN QUERY
    SELECT DISTINCT
        'incidencia_tramo'::VARCHAR,
        -- Nombre de la vía (como en el resto de la app); si la vía no tiene nombre, su código.
        (COALESCE((SELECT v.nombre FROM via v WHERE v.cod_via = i.cod_via), 'Vía ' || i.cod_via)
            || ' · Tramo ' || i.num_tramo)::TEXT,
        i.severidad::VARCHAR,
        i.narrativa::TEXT,
        NULL::NUMERIC
    FROM incidencia i
    WHERE i.estado = 'activo'
      AND (
          EXISTS (
              SELECT 1 FROM paso_ruta pr
              JOIN accede_por ap
                ON ap.nombre_estado    = pr.estado_hito
               AND ap.nombre_municipio = pr.municipio_hito
               AND ap.nombre_parroquia = pr.parroquia_hito
               AND ap.nombre_hito      = pr.nombre_hito
              WHERE pr.nombre_estado    = p_nombre_estado
                AND pr.nombre_municipio = p_nombre_municipio
                AND pr.nombre_ruta      = p_nombre_ruta
                AND ap.cod_via          = i.cod_via
                AND ap.num_tramo        = i.num_tramo
          )
          OR EXISTS (
              SELECT 1 FROM paso_ruta pr
              JOIN parada p ON p.cod_terminal = pr.cod_parada
              WHERE pr.nombre_estado    = p_nombre_estado
                AND pr.nombre_municipio = p_nombre_municipio
                AND pr.nombre_ruta      = p_nombre_ruta
                AND p.cod_via           = i.cod_via
                AND p.num_tramo         = i.num_tramo
          )
      );

    -- 3) Hitos de la ruta con seguridad percibida promedio < 2.5 en los últimos 90 días (>= 5 reseñas)
    RETURN QUERY
    SELECT
        'baja_seguridad_hito'::VARCHAR,
        vis.nombre_hito::TEXT,
        'alerta'::VARCHAR,
        ('Seguridad percibida promedio baja en los últimos 90 días (' || COUNT(*) || ' evaluaciones).')::TEXT,
        ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2)
    FROM paso_ruta pr
    JOIN visita vis
      ON vis.nombre_estado    = pr.estado_hito
     AND vis.nombre_municipio = pr.municipio_hito
     AND vis.nombre_parroquia = pr.parroquia_hito
     AND vis.nombre_hito      = pr.nombre_hito
    JOIN evaluacion ev
      ON ev.tipo_doc_vis   = vis.tipo_documento
     AND ev.num_doc_vis    = vis.num_documento
     AND ev.fecha_hora_vis = vis.fecha_hora
    WHERE pr.nombre_estado    = p_nombre_estado
      AND pr.nombre_municipio = p_nombre_municipio
      AND pr.nombre_ruta      = p_nombre_ruta
      AND ev.fecha_emision   >= (CURRENT_DATE - INTERVAL '90 days')
    GROUP BY vis.nombre_estado, vis.nombre_municipio, vis.nombre_parroquia, vis.nombre_hito
    HAVING COUNT(*) >= 5 AND AVG(ev.indice_seguridad) < 2.5;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = rutas, public;

-- Índice promedio de seguridad percibida de la ruta.
CREATE OR REPLACE FUNCTION fn_seguridad_promedio_ruta(
    p_nombre_estado    VARCHAR,
    p_nombre_municipio VARCHAR,
    p_nombre_ruta      VARCHAR
)
RETURNS TABLE (
    seguridad_promedio NUMERIC,
    total_evaluaciones BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2) AS seguridad_promedio,
        COUNT(ev.cod_resena) AS total_evaluaciones
    FROM evaluacion ev
    JOIN recorrido r
      ON r.tipo_documento    = ev.tipo_doc_rec
     AND r.num_documento     = ev.num_doc_rec
     AND r.fecha_hora_inicio = ev.fecha_hora_ini_rec
    WHERE r.nombre_estado    = p_nombre_estado
      AND r.nombre_municipio = p_nombre_municipio
      AND r.nombre_ruta      = p_nombre_ruta
      AND r.fecha_hora_fin IS NOT NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = rutas, public;

-- =============================================
-- 11. REQ-REP-02: Reporte de Afluencia, Calidad y Seguridad Percibida por Región (HU-REP-03)
-- =============================================

CREATE OR REPLACE FUNCTION fn_reporte_afluencia_seguridad(
    p_nombre_estado    VARCHAR DEFAULT NULL,
    p_nombre_municipio VARCHAR DEFAULT NULL,
    p_fecha_inicio     DATE    DEFAULT NULL,
    p_fecha_fin        DATE    DEFAULT NULL
)
RETURNS TABLE (
    tipo_elemento            VARCHAR,
    nombre_estado            VARCHAR,
    nombre_municipio         VARCHAR,
    nombre_elemento          VARCHAR,
    total_actividad          BIGINT,
    credenciales_emitidas    BIGINT,
    calificacion_promedio    NUMERIC,
    seguridad_promedio       NUMERIC,
    pct_accesibilidad_fisica NUMERIC,
    distribucion_paises      JSONB
) AS $$
#variable_conflict use_column
BEGIN
    -- Métricas por RUTA
    RETURN QUERY
    WITH rec_periodo AS (
        SELECT
            r.nombre_estado,
            r.nombre_municipio,
            r.nombre_ruta,
            r.tipo_documento,
            r.num_documento,
            r.fecha_hora_inicio
        FROM recorrido r
        WHERE r.fecha_hora_fin IS NOT NULL
          AND (p_nombre_estado    IS NULL OR r.nombre_estado    = p_nombre_estado)
          AND (p_nombre_municipio IS NULL OR r.nombre_municipio = p_nombre_municipio)
          AND (p_fecha_inicio     IS NULL OR CAST(r.fecha_hora_fin AS DATE) >= p_fecha_inicio)
          AND (p_fecha_fin        IS NULL OR CAST(r.fecha_hora_fin AS DATE) <= p_fecha_fin)
    ),
    vis_unicos AS (
        SELECT DISTINCT
            rp.nombre_estado,
            rp.nombre_municipio,
            rp.nombre_ruta,
            v.tipo_documento,
            v.num_documento,
            v.pais_origen,
            EXISTS (
                SELECT 1 FROM accesibilidad_visitante av
                WHERE av.tipo_documento = v.tipo_documento
                  AND av.num_documento  = v.num_documento
                  AND av.tipo = 'física'
            ) AS tiene_acc_fisica
        FROM rec_periodo rp
        JOIN visitante v
          ON v.tipo_documento = rp.tipo_documento
         AND v.num_documento  = rp.num_documento
    ),
    paises_ruta AS (
        SELECT
            t.nombre_estado,
            t.nombre_municipio,
            t.nombre_ruta,
            JSONB_OBJECT_AGG(t.pais_origen, t.cnt) AS dist
        FROM (
            SELECT
                vu.nombre_estado,
                vu.nombre_municipio,
                vu.nombre_ruta,
                vu.pais_origen,
                COUNT(*) AS cnt
            FROM vis_unicos vu
            GROUP BY vu.nombre_estado, vu.nombre_municipio, vu.nombre_ruta, vu.pais_origen
        ) t
        GROUP BY t.nombre_estado, t.nombre_municipio, t.nombre_ruta
    )
    SELECT
        'Ruta'::VARCHAR,
        rt.nombre_estado,
        rt.nombre_municipio,
        rt.nombre_ruta,
        (SELECT COUNT(*) FROM rec_periodo rp
         WHERE rp.nombre_estado = rt.nombre_estado
           AND rp.nombre_municipio = rt.nombre_municipio
           AND rp.nombre_ruta = rt.nombre_ruta),
        (SELECT COUNT(*) FROM credencial c
         JOIN experiencia e ON e.titulo = c.titulo_exp AND e.fecha_activacion = c.fecha_act_exp
         WHERE e.estado_ruta = rt.nombre_estado
           AND e.municipio_ruta = rt.nombre_municipio
           AND e.nombre_ruta = rt.nombre_ruta
           AND (p_fecha_inicio IS NULL OR CAST(c.fecha_hora_programada AS DATE) >= p_fecha_inicio)
           AND (p_fecha_fin    IS NULL OR CAST(c.fecha_hora_programada AS DATE) <= p_fecha_fin)),
        (SELECT ROUND(AVG(ev.calificacion)::NUMERIC, 2) FROM evaluacion ev
         JOIN rec_periodo rp
           ON rp.tipo_documento = ev.tipo_doc_rec
          AND rp.num_documento = ev.num_doc_rec
          AND rp.fecha_hora_inicio = ev.fecha_hora_ini_rec
         WHERE rp.nombre_estado = rt.nombre_estado
           AND rp.nombre_municipio = rt.nombre_municipio
           AND rp.nombre_ruta = rt.nombre_ruta),
        (SELECT ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2) FROM evaluacion ev
         JOIN rec_periodo rp
           ON rp.tipo_documento = ev.tipo_doc_rec
          AND rp.num_documento = ev.num_doc_rec
          AND rp.fecha_hora_inicio = ev.fecha_hora_ini_rec
         WHERE rp.nombre_estado = rt.nombre_estado
           AND rp.nombre_municipio = rt.nombre_municipio
           AND rp.nombre_ruta = rt.nombre_ruta),
        (SELECT COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE vu.tiene_acc_fisica) / NULLIF(COUNT(*), 0), 2), 0)
         FROM vis_unicos vu
         WHERE vu.nombre_estado = rt.nombre_estado
           AND vu.nombre_municipio = rt.nombre_municipio
           AND vu.nombre_ruta = rt.nombre_ruta),
        COALESCE(pr.dist, '{}'::JSONB)
    FROM ruta rt
    LEFT JOIN paises_ruta pr
      ON pr.nombre_estado = rt.nombre_estado
     AND pr.nombre_municipio = rt.nombre_municipio
     AND pr.nombre_ruta = rt.nombre_ruta
    WHERE (p_nombre_estado    IS NULL OR rt.nombre_estado    = p_nombre_estado)
      AND (p_nombre_municipio IS NULL OR rt.nombre_municipio = p_nombre_municipio);

    -- Métricas por HITO
    RETURN QUERY
    WITH vis_periodo AS (
        SELECT
            vis.nombre_estado,
            vis.nombre_municipio,
            vis.nombre_parroquia,
            vis.nombre_hito,
            vis.tipo_documento,
            vis.num_documento,
            vis.fecha_hora
        FROM visita vis
        WHERE (p_nombre_estado    IS NULL OR vis.nombre_estado    = p_nombre_estado)
          AND (p_nombre_municipio IS NULL OR vis.nombre_municipio = p_nombre_municipio)
          AND (p_fecha_inicio     IS NULL OR CAST(vis.fecha_hora AS DATE) >= p_fecha_inicio)
          AND (p_fecha_fin        IS NULL OR CAST(vis.fecha_hora AS DATE) <= p_fecha_fin)
    ),
    vis_unicos_h AS (
        SELECT DISTINCT
            vp.nombre_estado,
            vp.nombre_municipio,
            vp.nombre_parroquia,
            vp.nombre_hito,
            v.tipo_documento,
            v.num_documento,
            v.pais_origen,
            EXISTS (
                SELECT 1 FROM accesibilidad_visitante av
                WHERE av.tipo_documento = v.tipo_documento
                  AND av.num_documento  = v.num_documento
                  AND av.tipo = 'física'
            ) AS tiene_acc_fisica
        FROM vis_periodo vp
        JOIN visitante v
          ON v.tipo_documento = vp.tipo_documento
         AND v.num_documento  = vp.num_documento
    ),
    paises_hito AS (
        SELECT
            th.nombre_estado,
            th.nombre_municipio,
            th.nombre_parroquia,
            th.nombre_hito,
            JSONB_OBJECT_AGG(th.pais_origen, th.cnt) AS dist
        FROM (
            SELECT
                vh.nombre_estado,
                vh.nombre_municipio,
                vh.nombre_parroquia,
                vh.nombre_hito,
                vh.pais_origen,
                COUNT(*) AS cnt
            FROM vis_unicos_h vh
            GROUP BY vh.nombre_estado, vh.nombre_municipio, vh.nombre_parroquia, vh.nombre_hito, vh.pais_origen
        ) th
        GROUP BY th.nombre_estado, th.nombre_municipio, th.nombre_parroquia, th.nombre_hito
    )
    SELECT
        'Hito'::VARCHAR,
        h.nombre_estado,
        h.nombre_municipio,
        h.nombre_hito,
        (SELECT COUNT(*) FROM vis_periodo vp
         WHERE vp.nombre_estado = h.nombre_estado
           AND vp.nombre_municipio = h.nombre_municipio
           AND vp.nombre_parroquia = h.nombre_parroquia
           AND vp.nombre_hito = h.nombre_hito),
        (SELECT COUNT(*) FROM credencial c
         WHERE c.estado_hito = h.nombre_estado
           AND c.municipio_hito = h.nombre_municipio
           AND c.parroquia_hito = h.nombre_parroquia
           AND c.nombre_hito = h.nombre_hito
           AND (p_fecha_inicio IS NULL OR CAST(c.fecha_hora_programada AS DATE) >= p_fecha_inicio)
           AND (p_fecha_fin    IS NULL OR CAST(c.fecha_hora_programada AS DATE) <= p_fecha_fin)),
        (SELECT ROUND(AVG(ev.calificacion)::NUMERIC, 2) FROM evaluacion ev
         JOIN vis_periodo vp
           ON vp.tipo_documento = ev.tipo_doc_vis
          AND vp.num_documento = ev.num_doc_vis
          AND vp.fecha_hora = ev.fecha_hora_vis
         WHERE vp.nombre_estado = h.nombre_estado
           AND vp.nombre_municipio = h.nombre_municipio
           AND vp.nombre_parroquia = h.nombre_parroquia
           AND vp.nombre_hito = h.nombre_hito),
        (SELECT ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2) FROM evaluacion ev
         JOIN vis_periodo vp
           ON vp.tipo_documento = ev.tipo_doc_vis
          AND vp.num_documento = ev.num_doc_vis
          AND vp.fecha_hora = ev.fecha_hora_vis
         WHERE vp.nombre_estado = h.nombre_estado
           AND vp.nombre_municipio = h.nombre_municipio
           AND vp.nombre_parroquia = h.nombre_parroquia
           AND vp.nombre_hito = h.nombre_hito),
        (SELECT COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE vh.tiene_acc_fisica) / NULLIF(COUNT(*), 0), 2), 0)
         FROM vis_unicos_h vh
         WHERE vh.nombre_estado = h.nombre_estado
           AND vh.nombre_municipio = h.nombre_municipio
           AND vh.nombre_parroquia = h.nombre_parroquia
           AND vh.nombre_hito = h.nombre_hito),
        COALESCE(ph.dist, '{}'::JSONB)
    FROM hito h
    LEFT JOIN paises_hito ph
      ON ph.nombre_estado = h.nombre_estado
     AND ph.nombre_municipio = h.nombre_municipio
     AND ph.nombre_parroquia = h.nombre_parroquia
     AND ph.nombre_hito = h.nombre_hito
    WHERE (p_nombre_estado    IS NULL OR h.nombre_estado    = p_nombre_estado)
      AND (p_nombre_municipio IS NULL OR h.nombre_municipio = p_nombre_municipio);
END;
$$ LANGUAGE plpgsql STABLE;