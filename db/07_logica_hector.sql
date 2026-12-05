-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: funciones, procedimientos y triggers en PL/pgSQL
-- =============================================
SET search_path TO rutas;

-- Nombres: fn_<qué_hace>, sp_<qué_hace>, trg_<tabla>_<acción> (función del trigger: fn_trg_<tabla>_<acción>).
-- Mensajes de error claros en español: RAISE EXCEPTION '...';

-- =============================================
-- Paso 1: Comercios e instituciones (Restricciones 13 y 16)
-- =============================================

-- R13. Dos horarios distintos de un mismo comercio en el mismo día no pueden solaparse.
-- Dos horarios se cruzan si cada uno empieza antes de que el otro termine.
-- Si uno cierra justo cuando el otro abre (12:00 y 12:00), no se cruzan.
CREATE OR REPLACE FUNCTION fn_trg_horario_comercio_solape()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM horario_comercio h
        WHERE h.rif = NEW.rif
          AND h.dia_semana = NEW.dia_semana
          AND h.hora_apert < NEW.hora_cierr
          AND NEW.hora_apert < h.hora_cierr
          -- Al modificar, no se compara el horario consigo mismo (su versión vieja)
          AND (TG_OP = 'INSERT'
               OR (h.rif, h.dia_semana, h.hora_apert)
                  IS DISTINCT FROM (OLD.rif, OLD.dia_semana, OLD.hora_apert))
    ) THEN
        RAISE EXCEPTION 'El horario de % a % se solapa con otro horario del comercio % el %.',
            NEW.hora_apert, NEW.hora_cierr, NEW.rif, NEW.dia_semana;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_horario_comercio_solape
    BEFORE INSERT OR UPDATE ON horario_comercio
    FOR EACH ROW EXECUTE FUNCTION fn_trg_horario_comercio_solape();

-- R16. Ningún comercio tiene el mismo RIF que una institución.
-- Se revisa desde los dos lados: al guardar un comercio y al guardar una institución.
CREATE OR REPLACE FUNCTION fn_trg_comercio_rif_unico()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM institucion i WHERE i.rif = NEW.rif) THEN
        RAISE EXCEPTION 'El RIF % ya pertenece a una institución; un comercio no puede usarlo.', NEW.rif;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_comercio_rif_unico
    BEFORE INSERT OR UPDATE OF rif ON comercio
    FOR EACH ROW EXECUTE FUNCTION fn_trg_comercio_rif_unico();

CREATE OR REPLACE FUNCTION fn_trg_institucion_rif_unico()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM comercio c WHERE c.rif = NEW.rif) THEN
        RAISE EXCEPTION 'El RIF % ya pertenece a un comercio; una institución no puede usarlo.', NEW.rif;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_institucion_rif_unico
    BEFORE INSERT OR UPDATE OF rif ON institucion
    FOR EACH ROW EXECUTE FUNCTION fn_trg_institucion_rif_unico();

-- =============================================
-- Paso 2: Incidencias (Restricciones 18 y 24)
-- =============================================

-- R18. Toda prórroga de una incidencia fija una fecha posterior
-- a la fecha estimada de resolución original.
-- Lado 1: al guardar una prórroga.
CREATE OR REPLACE FUNCTION fn_trg_prorroga_incidencia_fecha()
RETURNS TRIGGER AS $$
DECLARE
    v_fecha_original DATE;
BEGIN
    SELECT i.fecha_estimada_resolucion INTO v_fecha_original
    FROM incidencia i
    WHERE i.num_reporte = NEW.num_reporte;

    -- Si la incidencia no existe, no se revisa aquí: la FK da su propio error.
    IF v_fecha_original IS NOT NULL AND NEW.nueva_fecha <= v_fecha_original THEN
        RAISE EXCEPTION 'La prórroga (%) debe ser posterior a la fecha estimada de resolución de la incidencia % (%).',
            NEW.nueva_fecha, NEW.num_reporte, v_fecha_original;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prorroga_incidencia_fecha
    BEFORE INSERT OR UPDATE ON prorroga_incidencia
    FOR EACH ROW EXECUTE FUNCTION fn_trg_prorroga_incidencia_fecha();

-- Lado 2: al cambiar la fecha estimada de una incidencia que ya tiene prórrogas.
CREATE OR REPLACE FUNCTION fn_trg_incidencia_fecha_vs_prorroga()
RETURNS TRIGGER AS $$
DECLARE
    v_primera_prorroga DATE;
BEGIN
    SELECT MIN(p.nueva_fecha) INTO v_primera_prorroga
    FROM prorroga_incidencia p
    WHERE p.num_reporte = NEW.num_reporte;

    IF v_primera_prorroga IS NOT NULL
       AND NEW.fecha_estimada_resolucion >= v_primera_prorroga THEN
        RAISE EXCEPTION 'La fecha estimada de resolución (%) debe ser anterior a todas las prórrogas de la incidencia % (la primera es %).',
            NEW.fecha_estimada_resolucion, NEW.num_reporte, v_primera_prorroga;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_incidencia_fecha_vs_prorroga
    BEFORE UPDATE OF fecha_estimada_resolucion ON incidencia
    FOR EACH ROW EXECUTE FUNCTION fn_trg_incidencia_fecha_vs_prorroga();

-- R24. Una incidencia solo puede estar activa si no se ha superado su fecha estimada
-- de resolución o la fecha de alguna de sus prórrogas.
-- La fecha límite real es la mayor entre la fecha estimada y todas las prórrogas.
CREATE OR REPLACE FUNCTION fn_fecha_limite_incidencia(p_num_reporte INTEGER, p_fecha_estimada DATE)
RETURNS DATE AS $$
    SELECT GREATEST(p_fecha_estimada, MAX(p.nueva_fecha))
    FROM prorroga_incidencia p
    WHERE p.num_reporte = p_num_reporte;
$$ LANGUAGE sql STABLE;

-- Un trigger solo se ejecuta cuando alguien escribe. Una incidencia activa que vence
-- queda bloqueada: la institución solo puede darle una prórroga (otra tabla) o cerrarla.
CREATE OR REPLACE FUNCTION fn_trg_incidencia_activa_vencida()
RETURNS TRIGGER AS $$
DECLARE
    v_fecha_limite DATE;
BEGIN
    IF NEW.estado = 'activo' THEN
        v_fecha_limite := fn_fecha_limite_incidencia(NEW.num_reporte, NEW.fecha_estimada_resolucion);
        IF CURRENT_DATE > v_fecha_limite THEN
            RAISE EXCEPTION 'La incidencia % no puede estar activa: venció el % y no tiene prórroga vigente. Registre una prórroga o ciérrela.',
                NEW.num_reporte, v_fecha_limite;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_incidencia_activa_vencida
    BEFORE INSERT OR UPDATE ON incidencia
    FOR EACH ROW EXECUTE FUNCTION fn_trg_incidencia_activa_vencida();

-- Lista las incidencias activas que ya vencieron, para avisar a las instituciones.
CREATE OR REPLACE FUNCTION fn_incidencias_vencidas()
RETURNS TABLE (
    num_reporte   INTEGER,
    severidad     VARCHAR,
    fecha_limite  DATE,
    dias_vencida  INTEGER
) AS $$
    SELECT i.num_reporte,
           i.severidad,
           fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion),
           CURRENT_DATE - fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion)
    FROM incidencia i
    WHERE i.estado = 'activo'
      AND CURRENT_DATE > fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion)
    ORDER BY i.num_reporte;
$$ LANGUAGE sql STABLE;

-- =============================================
-- Paso 3: Evaluaciones (Restricción 27)
-- =============================================

-- R27. Toda evaluación de un recorrido corresponde a un recorrido completado, y la fecha
-- de emisión de toda evaluación no es anterior al día en que se completó el recorrido
-- o se registró la visita.
-- Lado 1: al guardar una evaluación. El CHECK de R26 ya garantiza que es de un
-- recorrido o de una visita, nunca de los dos.
CREATE OR REPLACE FUNCTION fn_trg_evaluacion_fecha()
RETURNS TRIGGER AS $$
DECLARE
    v_fin    TIMESTAMP;
    v_existe BOOLEAN;
BEGIN
    IF NEW.num_doc_rec IS NOT NULL THEN
        -- Evaluación de un recorrido
        SELECT TRUE, r.fecha_hora_fin INTO v_existe, v_fin
        FROM recorrido r
        WHERE r.tipo_documento = NEW.tipo_doc_rec
          AND r.num_documento = NEW.num_doc_rec
          AND r.fecha_hora_inicio = NEW.fecha_hora_ini_rec;

        -- Si el recorrido no existe, no se revisa aquí: la FK da su propio error.
        IF v_existe THEN
            IF v_fin IS NULL THEN
                RAISE EXCEPTION 'Solo se puede evaluar un recorrido completado; el recorrido iniciado el % no tiene fecha de fin.',
                    NEW.fecha_hora_ini_rec;
            END IF;
            IF NEW.fecha_emision < CAST(v_fin AS DATE) THEN
                RAISE EXCEPTION 'La evaluación (%) no puede ser anterior al día en que terminó el recorrido (%).',
                    NEW.fecha_emision, CAST(v_fin AS DATE);
            END IF;
        END IF;
    ELSE
        -- Evaluación de una visita: fecha_hora_vis es la misma fecha de la visita (parte de su clave)
        IF NEW.fecha_emision < CAST(NEW.fecha_hora_vis AS DATE) THEN
            RAISE EXCEPTION 'La evaluación (%) no puede ser anterior al día de la visita (%).',
                NEW.fecha_emision, CAST(NEW.fecha_hora_vis AS DATE);
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_evaluacion_fecha
    BEFORE INSERT OR UPDATE ON evaluacion
    FOR EACH ROW EXECUTE FUNCTION fn_trg_evaluacion_fecha();

-- Lado 2: al cambiar la hora de fin de un recorrido que ya fue evaluado.
-- Si cambia la fecha de una visita, el ON UPDATE CASCADE actualiza la evaluación
-- y eso vuelve a ejecutar trg_evaluacion_fecha.
CREATE OR REPLACE FUNCTION fn_trg_recorrido_fin_evaluado()
RETURNS TRIGGER AS $$
DECLARE
    v_emision DATE;
BEGIN
    SELECT e.fecha_emision INTO v_emision
    FROM evaluacion e
    WHERE e.tipo_doc_rec = NEW.tipo_documento
      AND e.num_doc_rec = NEW.num_documento
      AND e.fecha_hora_ini_rec = NEW.fecha_hora_inicio;

    IF v_emision IS NOT NULL THEN
        IF NEW.fecha_hora_fin IS NULL THEN
            RAISE EXCEPTION 'El recorrido iniciado el % ya fue evaluado; no se puede quitar su fecha de fin.',
                NEW.fecha_hora_inicio;
        END IF;
        IF CAST(NEW.fecha_hora_fin AS DATE) > v_emision THEN
            RAISE EXCEPTION 'El recorrido iniciado el % fue evaluado el %; no puede terminar después (%).',
                NEW.fecha_hora_inicio, v_emision, CAST(NEW.fecha_hora_fin AS DATE);
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_recorrido_fin_evaluado
    BEFORE UPDATE OF fecha_hora_fin ON recorrido
    FOR EACH ROW EXECUTE FUNCTION fn_trg_recorrido_fin_evaluado();
