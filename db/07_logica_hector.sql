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
