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

-- =============================================
-- Paso 4: Participación total y categorización de USUARIO (Restricciones 28 y 29)
-- =============================================
-- Varias de estas reglas no se pueden revisar fila por fila: el guía se guarda antes
-- que sus idiomas (la FK lo exige), y el usuario antes que su actor.
-- Por eso usan CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED: se revisan al
-- final de la transacción (COMMIT). Si algo falta, se deshace toda la transacción.
-- Consecuencia: la app (y los scripts de datos) guardan un actor y sus partes
-- dentro de una misma transacción (BEGIN ... COMMIT).

-- R28 (guía). Todo guía domina al menos un idioma y tiene al menos una especialidad.
CREATE OR REPLACE FUNCTION fn_trg_guia_completo()
RETURNS TRIGGER AS $$
DECLARE
    v_rtn      VARCHAR;
    v_licencia VARCHAR;
BEGIN
    -- Al crear un guía se revisa el nuevo; al borrar o cambiar un idioma o una
    -- especialidad se revisa el guía al que pertenecía.
    IF TG_TABLE_NAME = 'guia' THEN
        v_rtn := NEW.num_rtn;  v_licencia := NEW.cod_licencia;
    ELSE
        v_rtn := OLD.num_rtn;  v_licencia := OLD.cod_licencia;
    END IF;

    -- Si el guía ya no existe (se borró completo), no hay nada que revisar.
    IF EXISTS (SELECT 1 FROM guia g WHERE g.num_rtn = v_rtn AND g.cod_licencia = v_licencia) THEN
        IF NOT EXISTS (SELECT 1 FROM idioma_guia d
                       WHERE d.num_rtn = v_rtn AND d.cod_licencia = v_licencia) THEN
            RAISE EXCEPTION 'El guía % (licencia %) debe dominar al menos un idioma.', v_rtn, v_licencia;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM especialidad_guia e
                       WHERE e.num_rtn = v_rtn AND e.cod_licencia = v_licencia) THEN
            RAISE EXCEPTION 'El guía % (licencia %) debe tener al menos una especialidad.', v_rtn, v_licencia;
        END IF;
    END IF;
    RETURN NULL;  -- En un trigger AFTER el valor devuelto no se usa
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_guia_completo
    AFTER INSERT ON guia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_guia_completo();

CREATE CONSTRAINT TRIGGER trg_idioma_guia_minimo
    AFTER DELETE OR UPDATE ON idioma_guia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_guia_completo();

CREATE CONSTRAINT TRIGGER trg_especialidad_guia_minimo
    AFTER DELETE OR UPDATE ON especialidad_guia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_guia_completo();

-- R28 (comercio). Todo comercio tiene al menos un horario comercial de atención.
CREATE OR REPLACE FUNCTION fn_trg_comercio_con_horario()
RETURNS TRIGGER AS $$
DECLARE
    v_rif VARCHAR;
BEGIN
    IF TG_TABLE_NAME = 'comercio' THEN
        v_rif := NEW.rif;
    ELSE
        v_rif := OLD.rif;
    END IF;

    IF EXISTS (SELECT 1 FROM comercio c WHERE c.rif = v_rif)
       AND NOT EXISTS (SELECT 1 FROM horario_comercio h WHERE h.rif = v_rif) THEN
        RAISE EXCEPTION 'El comercio % debe tener al menos un horario de atención.', v_rif;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_comercio_con_horario
    AFTER INSERT ON comercio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_comercio_con_horario();

CREATE CONSTRAINT TRIGGER trg_horario_comercio_minimo
    AFTER DELETE OR UPDATE ON horario_comercio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_comercio_con_horario();

-- R29 (disjunta). Un usuario no puede ser dos tipos de actor a la vez.
-- Que dos actores del mismo tipo no compartan usuario ya lo garantiza el UNIQUE (R30).
-- Se revisa en el momento (BEFORE): no hace falta esperar al final.
CREATE OR REPLACE FUNCTION fn_trg_usuario_un_solo_actor()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_TABLE_NAME <> 'visitante'   AND EXISTS (SELECT 1 FROM visitante   WHERE id_usuario = NEW.id_usuario))
    OR (TG_TABLE_NAME <> 'guia'        AND EXISTS (SELECT 1 FROM guia        WHERE id_usuario = NEW.id_usuario))
    OR (TG_TABLE_NAME <> 'comercio'    AND EXISTS (SELECT 1 FROM comercio    WHERE id_usuario = NEW.id_usuario))
    OR (TG_TABLE_NAME <> 'institucion' AND EXISTS (SELECT 1 FROM institucion WHERE id_usuario = NEW.id_usuario))
    THEN
        RAISE EXCEPTION 'El usuario % ya pertenece a otro tipo de actor; cada usuario es un solo actor.',
            NEW.id_usuario;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_visitante_un_solo_actor
    BEFORE INSERT OR UPDATE OF id_usuario ON visitante
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_un_solo_actor();

CREATE TRIGGER trg_guia_un_solo_actor
    BEFORE INSERT OR UPDATE OF id_usuario ON guia
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_un_solo_actor();

CREATE TRIGGER trg_comercio_un_solo_actor
    BEFORE INSERT OR UPDATE OF id_usuario ON comercio
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_un_solo_actor();

CREATE TRIGGER trg_institucion_un_solo_actor
    BEFORE INSERT OR UPDATE OF id_usuario ON institucion
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_un_solo_actor();

-- R29 (total). Todo usuario corresponde a un actor.
-- Se revisa al final de la transacción: al crear un usuario (su actor se guarda después)
-- y al borrar un actor o cambiarle el usuario (el usuario viejo no puede quedar suelto).
CREATE OR REPLACE FUNCTION fn_trg_usuario_con_actor()
RETURNS TRIGGER AS $$
DECLARE
    v_id INTEGER;
BEGIN
    IF TG_TABLE_NAME = 'usuario' THEN
        v_id := NEW.id_usuario;
    ELSE
        v_id := OLD.id_usuario;
    END IF;

    IF EXISTS (SELECT 1 FROM usuario u WHERE u.id_usuario = v_id)
       AND NOT EXISTS (SELECT 1 FROM visitante   WHERE id_usuario = v_id)
       AND NOT EXISTS (SELECT 1 FROM guia        WHERE id_usuario = v_id)
       AND NOT EXISTS (SELECT 1 FROM comercio    WHERE id_usuario = v_id)
       AND NOT EXISTS (SELECT 1 FROM institucion WHERE id_usuario = v_id)
    THEN
        RAISE EXCEPTION 'El usuario % no corresponde a ningún actor. Al borrar un actor, borre también su usuario.',
            v_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_usuario_con_actor
    AFTER INSERT ON usuario
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_con_actor();

CREATE CONSTRAINT TRIGGER trg_visitante_deja_usuario
    AFTER DELETE OR UPDATE OF id_usuario ON visitante
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_con_actor();

CREATE CONSTRAINT TRIGGER trg_guia_deja_usuario
    AFTER DELETE OR UPDATE OF id_usuario ON guia
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_con_actor();

CREATE CONSTRAINT TRIGGER trg_comercio_deja_usuario
    AFTER DELETE OR UPDATE OF id_usuario ON comercio
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_con_actor();

CREATE CONSTRAINT TRIGGER trg_institucion_deja_usuario
    AFTER DELETE OR UPDATE OF id_usuario ON institucion
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_con_actor();

-- =============================================
-- Paso 5: Inicio de sesión y contraseñas (CRUD-16)
-- =============================================
-- pgcrypto da crypt() y gen_salt() para guardar las contraseñas cifradas con bcrypt.
-- En Supabase ya está instalada en el esquema "extensions"; en una base nueva se instala ahí.
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- La contraseña nunca se guarda tal cual: al crear un usuario o cambiar su contraseña,
-- este trigger la reemplaza por su hash bcrypt. La app y los scripts mandan el texto normal.
CREATE OR REPLACE FUNCTION fn_trg_usuario_cifrar_contrasena()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR NEW.contrasena IS DISTINCT FROM OLD.contrasena THEN
        IF NEW.contrasena IS NULL OR length(NEW.contrasena) = 0 THEN
            RAISE EXCEPTION 'La contraseña no puede estar vacía.';
        END IF;
        NEW.contrasena := extensions.crypt(NEW.contrasena, extensions.gen_salt('bf'));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_usuario_cifrar_contrasena
    BEFORE INSERT OR UPDATE OF contrasena ON usuario
    FOR EACH ROW EXECUTE FUNCTION fn_trg_usuario_cifrar_contrasena();

-- Inicio de sesión de los cuatro actores. Cada uno se identifica con la clave de su actor:
--   'visitante'   → p_id1 = tipo de documento, p_id2 = número de documento
--   'guia'        → p_id1 = RTN,               p_id2 = código de licencia
--   'comercio'    → p_id1 = RIF                (p_id2 no se usa)
--   'institucion' → p_id1 = RIF                (p_id2 no se usa)
-- Devuelve una fila (id_usuario, rol, nombre) si los datos son correctos, o ninguna si no.
-- No dice qué falló (identificador o contraseña) para no dar pistas.
-- SECURITY DEFINER: se ejecuta con los permisos de su dueño, así el usuario de la app
-- puede iniciar sesión sin tener permiso para leer la columna contrasena (ver 08).
CREATE OR REPLACE FUNCTION fn_login(
    p_tipo        VARCHAR,
    p_id1         VARCHAR,
    p_id2         VARCHAR,
    p_contrasena  TEXT
)
RETURNS TABLE (id_usuario INTEGER, rol VARCHAR, nombre VARCHAR)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = rutas, extensions
AS $$
#variable_conflict use_column
BEGIN
    IF p_tipo = 'visitante' THEN
        RETURN QUERY
        SELECT u.id_usuario, 'visitante'::VARCHAR, (v.nombres || ' ' || v.apellidos)::VARCHAR
        FROM visitante v JOIN usuario u ON u.id_usuario = v.id_usuario
        WHERE v.tipo_documento = p_id1 AND v.num_documento = p_id2
          AND u.contrasena = crypt(p_contrasena, u.contrasena);

    ELSIF p_tipo = 'guia' THEN
        RETURN QUERY
        SELECT u.id_usuario, 'guia'::VARCHAR, (g.nombres || ' ' || g.apellidos)::VARCHAR
        FROM guia g JOIN usuario u ON u.id_usuario = g.id_usuario
        WHERE g.num_rtn = p_id1 AND g.cod_licencia = p_id2
          AND u.contrasena = crypt(p_contrasena, u.contrasena);

    ELSIF p_tipo = 'comercio' THEN
        RETURN QUERY
        SELECT u.id_usuario, 'comercio'::VARCHAR, c.razon_social::VARCHAR
        FROM comercio c JOIN usuario u ON u.id_usuario = c.id_usuario
        WHERE c.rif = p_id1
          AND u.contrasena = crypt(p_contrasena, u.contrasena);

    ELSIF p_tipo = 'institucion' THEN
        RETURN QUERY
        SELECT u.id_usuario, 'institucion'::VARCHAR, i.denominacion_oficial::VARCHAR
        FROM institucion i JOIN usuario u ON u.id_usuario = i.id_usuario
        WHERE i.rif = p_id1
          AND u.contrasena = crypt(p_contrasena, u.contrasena);

    ELSE
        RAISE EXCEPTION 'Tipo de usuario no válido: %. Use visitante, guia, comercio o institucion.', p_tipo;
    END IF;
END;
$$;

-- Cambio de contraseña desde "Mi perfil": primero comprueba la contraseña actual.
-- La nueva se cifra sola con trg_usuario_cifrar_contrasena.
CREATE OR REPLACE PROCEDURE sp_cambiar_contrasena(
    p_id_usuario  INTEGER,
    p_actual      TEXT,
    p_nueva       TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = rutas, extensions
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM usuario u
        WHERE u.id_usuario = p_id_usuario
          AND u.contrasena = crypt(p_actual, u.contrasena)
    ) THEN
        RAISE EXCEPTION 'La contraseña actual no es correcta.';
    END IF;

    UPDATE usuario SET contrasena = p_nueva WHERE id_usuario = p_id_usuario;
END;
$$;

-- =============================================
-- Paso 6: Ubicación del comercio en su tramo (Restricción 14)
-- =============================================
-- Usa la tabla tramo de Andrés (Bloque 3): cod_via, num_tramo y longitud (en metros,
-- la misma unidad que comercio.distancia_inicio). El mínimo (>= 0) ya es un CHECK en 03.

-- R14. La distancia desde el inicio del tramo de todo comercio está entre 0 y la longitud del tramo.
-- Lado 1: al guardar un comercio o moverlo a otro tramo u otra distancia.
CREATE OR REPLACE FUNCTION fn_trg_comercio_distancia_tramo()
RETURNS TRIGGER AS $$
DECLARE
    v_longitud NUMERIC;
BEGIN
    SELECT t.longitud INTO v_longitud
    FROM tramo t
    WHERE t.cod_via = NEW.cod_via AND t.num_tramo = NEW.num_tramo;

    -- Si el tramo no existe, no se revisa aquí: la FK fk_comercio_tramo da su propio error.
    IF v_longitud IS NOT NULL AND NEW.distancia_inicio > v_longitud THEN
        RAISE EXCEPTION 'El comercio % está a % m del inicio del tramo %-%, pero el tramo solo mide % m.',
            NEW.rif, NEW.distancia_inicio, NEW.cod_via, NEW.num_tramo, v_longitud;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_comercio_distancia_tramo
    BEFORE INSERT OR UPDATE OF cod_via, num_tramo, distancia_inicio ON comercio
    FOR EACH ROW EXECUTE FUNCTION fn_trg_comercio_distancia_tramo();

-- Lado 2: al acortar un tramo que ya tiene comercios. El trigger está sobre la tabla
-- de Andrés, pero es de Héctor porque protege la Restricción 14 de su bloque.
CREATE OR REPLACE FUNCTION fn_trg_tramo_longitud_comercios()
RETURNS TRIGGER AS $$
DECLARE
    v_mas_lejos NUMERIC;
BEGIN
    SELECT MAX(c.distancia_inicio) INTO v_mas_lejos
    FROM comercio c
    WHERE c.cod_via = NEW.cod_via AND c.num_tramo = NEW.num_tramo;

    IF v_mas_lejos IS NOT NULL AND NEW.longitud < v_mas_lejos THEN
        RAISE EXCEPTION 'El tramo %-% no puede medir % m: tiene un comercio a % m de su inicio.',
            NEW.cod_via, NEW.num_tramo, NEW.longitud, v_mas_lejos;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tramo_longitud_comercios
    BEFORE UPDATE OF longitud ON tramo
    FOR EACH ROW EXECUTE FUNCTION fn_trg_tramo_longitud_comercios();

-- =============================================
-- Paso 7: Ciclo de vida de una incidencia (CRUD-13) y aviso por correo (FVA-02)
-- =============================================
-- Las fechas de confirmación y cierre se toman con la hora de Venezuela, porque el
-- servidor (Supabase) trabaja en UTC y las fechas de detección se escriben en hora local.

-- Registrar una incidencia (V-09 e I-08). La reporta exactamente uno: visitante, guía o
-- institución (R20). Si la registra una institución nace activa; si no, preliminar (R21).
CREATE OR REPLACE FUNCTION fn_registrar_incidencia(
    p_fecha_hora_deteccion TIMESTAMP,
    p_fecha_estimada       DATE,
    p_narrativa            TEXT,
    p_severidad            VARCHAR,
    p_estado_hito          VARCHAR,
    p_municipio_hito       VARCHAR,
    p_parroquia_hito       VARCHAR,
    p_nombre_hito          VARCHAR,
    p_cod_via              INTEGER,
    p_num_tramo            INTEGER,
    p_tipo_doc_rep         VARCHAR,
    p_num_doc_rep          VARCHAR,
    p_rtn_rep              VARCHAR,
    p_licencia_rep         VARCHAR,
    p_rif_inst_rep         VARCHAR
)
RETURNS INTEGER AS $$
DECLARE
    v_num_reporte INTEGER;
BEGIN
    IF p_fecha_hora_deteccion > (now() AT TIME ZONE 'America/Caracas') THEN
        RAISE EXCEPTION 'La fecha y hora de detección (%) no puede ser futura.', p_fecha_hora_deteccion;
    END IF;

    INSERT INTO incidencia (
        fecha_hora_deteccion, fecha_estimada_resolucion, narrativa, estado, severidad,
        estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_via, num_tramo,
        tipo_doc_rep, num_doc_rep, rtn_rep, licencia_rep, rif_inst_rep)
    VALUES (
        p_fecha_hora_deteccion, p_fecha_estimada, p_narrativa,
        CASE WHEN p_rif_inst_rep IS NOT NULL THEN 'activo' ELSE 'preliminar' END,
        p_severidad,
        p_estado_hito, p_municipio_hito, p_parroquia_hito, p_nombre_hito, p_cod_via, p_num_tramo,
        p_tipo_doc_rep, p_num_doc_rep, p_rtn_rep, p_licencia_rep, p_rif_inst_rep)
    RETURNING num_reporte INTO v_num_reporte;

    RETURN v_num_reporte;
END;
$$ LANGUAGE plpgsql;

-- Confirmar una incidencia preliminar (I-09). Una institución la ratifica, puede cambiar
-- la severidad y, si ya venció, fijar una nueva fecha estimada (R24). Pasa a activa (R21, R31).
CREATE OR REPLACE PROCEDURE sp_confirmar_incidencia(
    p_num_reporte    INTEGER,
    p_rif            VARCHAR,
    p_severidad      VARCHAR DEFAULT NULL,
    p_fecha_estimada DATE    DEFAULT NULL
) AS $$
DECLARE
    v_estado VARCHAR;
BEGIN
    SELECT estado INTO v_estado FROM incidencia WHERE num_reporte = p_num_reporte FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La incidencia % no existe.', p_num_reporte;
    END IF;
    IF v_estado <> 'preliminar' THEN
        RAISE EXCEPTION 'Solo se puede confirmar una incidencia preliminar (la % está %).', p_num_reporte, v_estado;
    END IF;

    UPDATE incidencia
    SET estado                    = 'activo',
        severidad                 = COALESCE(p_severidad, severidad),
        fecha_estimada_resolucion = COALESCE(p_fecha_estimada, fecha_estimada_resolucion),
        rif_inst_conf             = p_rif,
        fecha_hora_conf           = (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0)
    WHERE num_reporte = p_num_reporte;
END;
$$ LANGUAGE plpgsql;

-- Descartar un reporte preliminar que no es verídico (I-09): se elimina.
CREATE OR REPLACE PROCEDURE sp_descartar_incidencia(p_num_reporte INTEGER) AS $$
DECLARE
    v_estado VARCHAR;
BEGIN
    SELECT estado INTO v_estado FROM incidencia WHERE num_reporte = p_num_reporte FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La incidencia % no existe.', p_num_reporte;
    END IF;
    IF v_estado <> 'preliminar' THEN
        RAISE EXCEPTION 'Solo se puede descartar una incidencia preliminar (la % está %).', p_num_reporte, v_estado;
    END IF;

    DELETE FROM incidencia WHERE num_reporte = p_num_reporte;
END;
$$ LANGUAGE plpgsql;

-- Registrar una prórroga (I-09). Solo para incidencias activas, y la nueva fecha debe ser
-- posterior a la fecha límite vigente (la estimada o la última prórroga). El trigger de R18
-- revisa además que sea posterior a la fecha estimada.
CREATE OR REPLACE PROCEDURE sp_registrar_prorroga(
    p_num_reporte   INTEGER,
    p_nueva_fecha   DATE,
    p_justificacion TEXT
) AS $$
DECLARE
    v_estado       VARCHAR;
    v_fecha_limite DATE;
BEGIN
    SELECT estado, fn_fecha_limite_incidencia(num_reporte, fecha_estimada_resolucion)
    INTO v_estado, v_fecha_limite
    FROM incidencia WHERE num_reporte = p_num_reporte FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La incidencia % no existe.', p_num_reporte;
    END IF;
    IF v_estado <> 'activo' THEN
        RAISE EXCEPTION 'Solo se puede prorrogar una incidencia activa (la % está %).', p_num_reporte, v_estado;
    END IF;
    IF p_nueva_fecha <= v_fecha_limite THEN
        RAISE EXCEPTION 'La prórroga (%) debe ser posterior a la fecha límite vigente de la incidencia % (%).',
            p_nueva_fecha, p_num_reporte, v_fecha_limite;
    END IF;
    IF p_justificacion IS NULL OR btrim(p_justificacion) = '' THEN
        RAISE EXCEPTION 'La prórroga necesita una justificación.';
    END IF;

    INSERT INTO prorroga_incidencia (num_reporte, nueva_fecha, justificacion)
    VALUES (p_num_reporte, p_nueva_fecha, btrim(p_justificacion));
END;
$$ LANGUAGE plpgsql;

-- Cerrar una incidencia activa (I-09). Pasa a resuelta con la institución y la hora (R22, R23, R31).
-- Una preliminar no se puede cerrar sin confirmarla antes (R21).
CREATE OR REPLACE PROCEDURE sp_cerrar_incidencia(p_num_reporte INTEGER, p_rif VARCHAR) AS $$
DECLARE
    v_estado VARCHAR;
BEGIN
    SELECT estado INTO v_estado FROM incidencia WHERE num_reporte = p_num_reporte FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La incidencia % no existe.', p_num_reporte;
    END IF;
    IF v_estado <> 'activo' THEN
        RAISE EXCEPTION 'Solo se puede cerrar una incidencia activa (la % está %).', p_num_reporte, v_estado;
    END IF;

    UPDATE incidencia
    SET estado          = 'resuelto',
        rif_inst_cier   = p_rif,
        fecha_hora_cier = (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0)
    WHERE num_reporte = p_num_reporte;
END;
$$ LANGUAGE plpgsql;

-- FVA-02. Credenciales afectadas por una incidencia: las EMITIDAS cuya fecha programada cae
-- entre la detección y la fecha límite (con prórrogas), y que reservan algo afectado:
--   - el hito afectado, o una experiencia que lo incluye;
--   - si es un tramo: un hito con acceso por ese tramo, un comercio ubicado en él, o una
--     experiencia que incluye alguno de esos hitos o comercios.
-- Solo mientras la incidencia está activa. Devuelve el correo del visitante para avisarle.
CREATE OR REPLACE FUNCTION fn_credenciales_afectadas(p_num_reporte INTEGER)
RETURNS TABLE (
    cod_verificacion      VARCHAR,
    fecha_hora_programada TIMESTAMP,
    tipo_documento        VARCHAR,
    num_documento         VARCHAR,
    visitante             TEXT,
    correo                VARCHAR,
    reserva               TEXT
) AS $$
    WITH inc AS (
        SELECT i.*,
               fn_fecha_limite_incidencia(i.num_reporte, i.fecha_estimada_resolucion) AS fecha_limite
        FROM incidencia i
        WHERE i.num_reporte = p_num_reporte
          AND i.estado = 'activo'
    ),
    hitos AS (      -- hitos afectados
        SELECT estado_hito AS e, municipio_hito AS m, parroquia_hito AS p, nombre_hito AS h
        FROM inc WHERE nombre_hito IS NOT NULL
        UNION
        SELECT a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito
        FROM inc JOIN accede_por a ON (a.cod_via, a.num_tramo) = (inc.cod_via, inc.num_tramo)
    ),
    comercios AS (  -- comercios ubicados en el tramo afectado
        SELECT c.rif
        FROM inc JOIN comercio c ON (c.cod_via, c.num_tramo) = (inc.cod_via, inc.num_tramo)
    )
    SELECT c.cod_verificacion,
           c.fecha_hora_programada,
           v.tipo_documento,
           v.num_documento,
           v.nombres || ' ' || v.apellidos,
           v.correo,
           CASE
               WHEN c.nombre_hito IS NOT NULL THEN 'Hito: ' || c.nombre_hito
               WHEN c.rif_servicio IS NOT NULL THEN 'Servicio: ' || co.razon_social
               ELSE 'Experiencia: ' || c.titulo_exp
           END
    FROM credencial c
    CROSS JOIN inc
    JOIN visitante v ON (v.tipo_documento, v.num_documento) = (c.tipo_doc_adq, c.num_doc_adq)
    LEFT JOIN comercio co ON co.rif = c.rif_servicio
    WHERE c.estado = 'emitido'
      AND c.fecha_hora_programada >= inc.fecha_hora_deteccion
      AND c.fecha_hora_programada <  inc.fecha_limite + 1   -- hasta el final del día límite
      AND (
           (c.estado_hito, c.municipio_hito, c.parroquia_hito, c.nombre_hito) IN (SELECT e, m, p, h FROM hitos)
        OR c.rif_servicio IN (SELECT rif FROM comercios)
        OR EXISTS (SELECT 1 FROM incluye_hito ih
                   WHERE (ih.titulo, ih.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
                     AND (ih.nombre_estado, ih.nombre_municipio, ih.nombre_parroquia, ih.nombre_hito)
                         IN (SELECT e, m, p, h FROM hitos))
        OR EXISTS (SELECT 1 FROM incluye_servicio iserv
                   WHERE (iserv.titulo, iserv.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
                     AND iserv.rif_comercio IN (SELECT rif FROM comercios))
      )
    ORDER BY c.fecha_hora_programada, c.cod_verificacion;
$$ LANGUAGE sql STABLE;

-- FVA-02. Accesos alternos: si la incidencia afecta un tramo, los otros tramos habilitados
-- (y sin incidencias activas) que dan acceso a los mismos hitos. Para un hito no hay alternos.
CREATE OR REPLACE FUNCTION fn_tramos_alternos(p_num_reporte INTEGER)
RETURNS TABLE (
    nombre_hito VARCHAR,
    cod_via     INTEGER,
    nombre_via  VARCHAR,
    num_tramo   INTEGER
) AS $$
    SELECT DISTINCT a2.nombre_hito, a2.cod_via, v.nombre, a2.num_tramo
    FROM incidencia i
    JOIN accede_por a  ON (a.cod_via, a.num_tramo) = (i.cod_via, i.num_tramo)
    JOIN accede_por a2 ON (a2.nombre_estado, a2.nombre_municipio, a2.nombre_parroquia, a2.nombre_hito)
                        = (a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito)
                      AND (a2.cod_via, a2.num_tramo) <> (i.cod_via, i.num_tramo)
    JOIN tramo t ON (t.cod_via, t.num_tramo) = (a2.cod_via, a2.num_tramo)
    JOIN via   v ON v.cod_via = a2.cod_via
    WHERE i.num_reporte = p_num_reporte
      AND t.estado = 'habilitado'
      AND NOT EXISTS (SELECT 1 FROM incidencia o
                      WHERE (o.cod_via, o.num_tramo) = (a2.cod_via, a2.num_tramo)
                        AND o.estado = 'activo')
    ORDER BY 1, 2, 4;
$$ LANGUAGE sql STABLE;

-- =============================================
-- Paso 8: Recorridos y visitas (CRUD-14, V-05)
-- =============================================
-- Nadie registra hoy algo que todavía no pasó: ni el inicio ni el fin de un recorrido,
-- ni la fecha de una visita, pueden estar en el futuro. Si no, se podría finalizar un
-- recorrido "mañana" y evaluarlo hoy (R27 solo compara contra la fecha de fin).
-- "Ahora" es la hora de Venezuela, porque el servidor (Supabase) trabaja en UTC.
-- Solo se revisa la fecha que cambia: los datos viejos no estorban al editar otra columna.
CREATE OR REPLACE FUNCTION fn_trg_recorrido_visita_no_futuro()
RETURNS TRIGGER AS $$
DECLARE
    v_ahora TIMESTAMP := (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0);
BEGIN
    IF TG_TABLE_NAME = 'recorrido' THEN
        IF (TG_OP = 'INSERT' OR NEW.fecha_hora_inicio IS DISTINCT FROM OLD.fecha_hora_inicio)
           AND NEW.fecha_hora_inicio > v_ahora THEN
            RAISE EXCEPTION 'El recorrido no puede comenzar en el futuro (%).',
                to_char(NEW.fecha_hora_inicio, 'DD/MM/YYYY HH24:MI');
        END IF;
        IF (TG_OP = 'INSERT' OR NEW.fecha_hora_fin IS DISTINCT FROM OLD.fecha_hora_fin)
           AND NEW.fecha_hora_fin > v_ahora THEN
            RAISE EXCEPTION 'El recorrido no puede terminar en el futuro (%).',
                to_char(NEW.fecha_hora_fin, 'DD/MM/YYYY HH24:MI');
        END IF;
    ELSE
        IF (TG_OP = 'INSERT' OR NEW.fecha_hora IS DISTINCT FROM OLD.fecha_hora)
           AND NEW.fecha_hora > v_ahora THEN
            RAISE EXCEPTION 'La visita no puede registrarse en el futuro (%).',
                to_char(NEW.fecha_hora, 'DD/MM/YYYY HH24:MI');
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_recorrido_no_futuro
    BEFORE INSERT OR UPDATE OF fecha_hora_inicio, fecha_hora_fin ON recorrido
    FOR EACH ROW EXECUTE FUNCTION fn_trg_recorrido_visita_no_futuro();

CREATE TRIGGER trg_visita_no_futuro
    BEFORE INSERT OR UPDATE OF fecha_hora ON visita
    FOR EACH ROW EXECUTE FUNCTION fn_trg_recorrido_visita_no_futuro();

-- =============================================
-- Paso 9: Ficha integral de hito (CON-01, pantalla V-03)
-- =============================================
-- Devuelve en un solo JSON todo lo que la ficha muestra de un hito:
--   * datos del hito: territorio, estado operativo, ubicación y altura en la estructura
--   * categorías (R: todo hito tiene al menos una)
--   * horario de visita por día de la semana, o "libre acceso" (nunca ambos, R6)
--   * próximos eventos (los que todavía no terminan, hora de Venezuela)
--   * paradas de transporte cercanas (cercana_a) y accesos a la red de vías (accede_por)
--   * incidencias activas o preliminares que afectan al hito
--   * rutas que pasan por el hito, separadas en fijas y dinámicas, con el número de paso
--   * evaluaciones verificadas del hito (de visitas registradas): promedios, distribución
--     de 1 a 5 y las reseñas
-- Si el hito no existe, devuelve NULL (la app responde 404).
--
-- Privacidad: las evaluaciones se leen a través de visita y visitante, que son datos
-- personales que rol_consulta no puede leer. Por eso la función es SECURITY DEFINER
-- (08, sección 4) y de cada reseña solo devuelve el nombre de pila y la inicial del
-- apellido, nunca el documento ni la fecha exacta de la visita.
CREATE OR REPLACE FUNCTION fn_ficha_hito(
    p_estado     VARCHAR,
    p_municipio  VARCHAR,
    p_parroquia  VARCHAR,
    p_hito       VARCHAR
)
RETURNS JSONB AS $$
DECLARE
    v_ahora   TIMESTAMP := (now() AT TIME ZONE 'America/Caracas')::TIMESTAMP(0);
    v_hito    hito%ROWTYPE;
    v_ficha   JSONB;
BEGIN
    SELECT * INTO v_hito
    FROM hito
    WHERE (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        = (p_estado, p_municipio, p_parroquia, p_hito);

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    v_ficha := jsonb_build_object(
        'nombre_estado',        v_hito.nombre_estado,
        'nombre_municipio',     v_hito.nombre_municipio,
        'nombre_parroquia',     v_hito.nombre_parroquia,
        'nombre_hito',          v_hito.nombre_hito,
        'estado_operativo',     v_hito.estado_operativo,
        'libre_acceso',         v_hito.libre_acceso,
        'latitud',              v_hito.latitud,
        'longitud',             v_hito.longitud,
        'elevacion',            v_hito.elevacion,
        'altura_en_estructura', v_hito.altura_en_estructura
    );

    -- Categorías
    v_ficha := v_ficha || jsonb_build_object('categorias', COALESCE((
        SELECT jsonb_agg(c.nombre_categoria ORDER BY c.nombre_categoria)
        FROM clasifica c
        WHERE (c.nombre_estado, c.nombre_municipio, c.nombre_parroquia, c.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)), '[]'::JSONB));

    -- Horario de visita, de lunes a domingo (vacío si es de libre acceso, R6)
    v_ficha := v_ficha || jsonb_build_object('horario', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'dia_semana',    h.dia_semana,
                   'hora_apertura', to_char(h.hora_apertura, 'HH24:MI'),
                   'hora_cierre',   to_char(h.hora_cierre, 'HH24:MI'))
               ORDER BY array_position(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes',
                                             'sábado', 'domingo']::VARCHAR[], h.dia_semana),
                        h.hora_apertura)
        FROM horario_hito h
        WHERE (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)), '[]'::JSONB));

    -- Próximos eventos: los que todavía no han terminado (incluye los que están en curso)
    v_ficha := v_ficha || jsonb_build_object('eventos', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'nombre_evento', e.nombre_evento,
                   'inicio',        to_char(e.fecha_hora_inicio, 'YYYY-MM-DD HH24:MI'),
                   'fin',           to_char(e.fecha_hora_fin, 'YYYY-MM-DD HH24:MI'),
                   'en_curso',      e.fecha_hora_inicio <= v_ahora,
                   'descripcion',   e.descripcion)
               ORDER BY e.fecha_hora_inicio)
        FROM evento e
        WHERE (e.nombre_estado, e.nombre_municipio, e.nombre_parroquia, e.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)
          AND e.fecha_hora_fin >= v_ahora), '[]'::JSONB));

    -- Paradas de transporte cercanas
    v_ficha := v_ficha || jsonb_build_object('paradas', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'cod_terminal',          p.cod_terminal,
                   'nombre',                p.nombre,
                   'modalidad',             p.modalidad,
                   'tarifa_basica',         p.tarifa_basica,
                   'nivel_accesibilidad',   p.nivel_accesibilidad,
                   'estado_disponibilidad', p.estado_disponibilidad,
                   'horario',               to_char(p.hora_apertura, 'HH24:MI') || ' – '
                                            || to_char(p.hora_cierre, 'HH24:MI'))
               ORDER BY p.nombre)
        FROM cercana_a ca
        JOIN parada p ON p.cod_terminal = ca.cod_terminal
        WHERE (ca.nombre_estado, ca.nombre_municipio, ca.nombre_parroquia, ca.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)), '[]'::JSONB));

    -- Accesos a la red de vías (por qué tramo se llega al hito)
    v_ficha := v_ficha || jsonb_build_object('accesos', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'cod_via',          a.cod_via,
                   'nombre_via',       COALESCE(v.nombre, v.tipo_via || ' ' || v.cod_via),
                   'num_tramo',        a.num_tramo,
                   'distancia_inicio', a.distancia_inicio,
                   'estado_tramo',     t.estado)
               ORDER BY a.cod_via, a.num_tramo)
        FROM accede_por a
        JOIN tramo t ON (t.cod_via, t.num_tramo) = (a.cod_via, a.num_tramo)
        JOIN via v   ON v.cod_via = a.cod_via
        WHERE (a.nombre_estado, a.nombre_municipio, a.nombre_parroquia, a.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)), '[]'::JSONB));

    -- Incidencias que siguen abiertas en el hito (las resueltas no se muestran)
    v_ficha := v_ficha || jsonb_build_object('incidencias', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'num_reporte',               i.num_reporte,
                   'estado',                    i.estado,
                   'severidad',                 i.severidad,
                   'fecha_deteccion',           to_char(i.fecha_hora_deteccion, 'YYYY-MM-DD'),
                   'fecha_estimada_resolucion', to_char(fn_fecha_limite_incidencia(
                                                    i.num_reporte, i.fecha_estimada_resolucion),
                                                    'YYYY-MM-DD'),
                   'narrativa',                 i.narrativa)
               ORDER BY CASE i.severidad WHEN 'crítico' THEN 1 WHEN 'medio' THEN 2 ELSE 3 END,
                        i.fecha_hora_deteccion DESC)
        FROM incidencia i
        WHERE (i.estado_hito, i.municipio_hito, i.parroquia_hito, i.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)
          AND i.estado <> 'resuelto'), '[]'::JSONB));

    -- Rutas que incluyen el hito, con el número de paso (puede aparecer en varios pasos
    -- de la misma ruta si es un circuito)
    v_ficha := v_ficha || jsonb_build_object('rutas', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'nombre_estado',    x.nombre_estado,
                   'nombre_municipio', x.nombre_municipio,
                   'nombre_ruta',      x.nombre_ruta,
                   'tipo',             x.tipo,
                   'pasos',            x.pasos,
                   'total_pasos',      x.total_pasos)
               ORDER BY x.tipo DESC, x.nombre_ruta, x.nombre_estado, x.nombre_municipio)
        FROM (
            SELECT pr.nombre_estado, pr.nombre_municipio, pr.nombre_ruta,
                   CASE WHEN f.nombre_ruta IS NOT NULL THEN 'fija' ELSE 'dinámica' END AS tipo,
                   jsonb_agg(pr.orden ORDER BY pr.orden) AS pasos,
                   (SELECT max(p2.orden) FROM paso_ruta p2
                    WHERE (p2.nombre_estado, p2.nombre_municipio, p2.nombre_ruta)
                        = (pr.nombre_estado, pr.nombre_municipio, pr.nombre_ruta)) AS total_pasos
            FROM paso_ruta pr
            LEFT JOIN fija f
                   ON (f.nombre_estado, f.nombre_municipio, f.nombre_ruta)
                    = (pr.nombre_estado, pr.nombre_municipio, pr.nombre_ruta)
            WHERE (pr.estado_hito, pr.municipio_hito, pr.parroquia_hito, pr.nombre_hito)
                = (p_estado, p_municipio, p_parroquia, p_hito)
            GROUP BY pr.nombre_estado, pr.nombre_municipio, pr.nombre_ruta, f.nombre_ruta
        ) x), '[]'::JSONB));

    -- Evaluaciones verificadas del hito (cada una respaldada por una visita registrada)
    v_ficha := v_ficha || jsonb_build_object('evaluaciones', (
        SELECT jsonb_build_object(
                   'total',              count(*),
                   'calificacion',       round(avg(ev.calificacion), 2),
                   'seguridad',          round(avg(ev.indice_seguridad), 2),
                   'distribucion',       jsonb_build_array(
                                             count(*) FILTER (WHERE ev.calificacion = 1),
                                             count(*) FILTER (WHERE ev.calificacion = 2),
                                             count(*) FILTER (WHERE ev.calificacion = 3),
                                             count(*) FILTER (WHERE ev.calificacion = 4),
                                             count(*) FILTER (WHERE ev.calificacion = 5)),
                   'resenas',            COALESCE(jsonb_agg(jsonb_build_object(
                                             'cod_resena',       ev.cod_resena,
                                             'fecha_emision',    to_char(ev.fecha_emision, 'YYYY-MM-DD'),
                                             'calificacion',     ev.calificacion,
                                             'indice_seguridad', ev.indice_seguridad,
                                             'opinion',          ev.opinion,
                                             'visitante',        split_part(vt.nombres, ' ', 1) || ' '
                                                                 || left(vt.apellidos, 1) || '.')
                                         ORDER BY ev.fecha_emision DESC, ev.cod_resena DESC)
                                         FILTER (WHERE ev.cod_resena IS NOT NULL), '[]'::JSONB))
        FROM evaluacion ev
        JOIN visita vs
          ON (vs.tipo_documento, vs.num_documento, vs.fecha_hora)
           = (ev.tipo_doc_vis, ev.num_doc_vis, ev.fecha_hora_vis)
        JOIN visitante vt
          ON (vt.tipo_documento, vt.num_documento) = (vs.tipo_documento, vs.num_documento)
        WHERE (vs.nombre_estado, vs.nombre_municipio, vs.nombre_parroquia, vs.nombre_hito)
            = (p_estado, p_municipio, p_parroquia, p_hito)));

    RETURN v_ficha;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================
-- Paso 10: Rutas por región y categoría (CON-02, pantalla V-01)
-- =============================================
-- Busca rutas por la región de origen (estado y municipio), la categoría, el tipo
-- (fija o dinámica), la dificultad y la duración máxima. Todos los filtros son opcionales
-- (NULL = sin filtro). Por cada ruta devuelve sus categorías, cuántos pasos e hitos tiene,
-- los guías adscritos y el promedio de las evaluaciones verificadas (de recorridos completados).
-- El nombre de una ruta solo es único dentro de su municipio de origen: por eso la región
-- siempre acompaña al nombre (por ejemplo, hay tres "Centro Histórico").
-- SECURITY DEFINER (08, sección 4): los promedios se calculan sobre recorrido, que
-- rol_consulta no puede leer; la función solo devuelve los promedios, no los recorridos.
CREATE OR REPLACE FUNCTION fn_rutas_por_region(
    p_estado         VARCHAR  DEFAULT NULL,
    p_municipio      VARCHAR  DEFAULT NULL,
    p_categoria      VARCHAR  DEFAULT NULL,
    p_tipo           VARCHAR  DEFAULT NULL,   -- 'fija' o 'dinámica'
    p_dificultad     SMALLINT DEFAULT NULL,   -- exacta, de 1 a 5
    p_duracion_max   INTEGER  DEFAULT NULL    -- minutos
)
RETURNS TABLE (
    nombre_estado       VARCHAR,
    nombre_municipio    VARCHAR,
    nombre_ruta         VARCHAR,
    tipo                TEXT,
    categorias          TEXT,
    duracion_estimada   INTEGER,
    mejor_hora_inicio   TEXT,
    nivel_dificultad    SMALLINT,
    pasos               INTEGER,
    hitos               INTEGER,
    guias               TEXT,
    total_evaluaciones  INTEGER,
    calificacion        NUMERIC,
    seguridad           NUMERIC
) AS $$
BEGIN
    IF p_tipo IS NOT NULL AND p_tipo NOT IN ('fija', 'dinámica') THEN
        RAISE EXCEPTION 'El tipo de ruta debe ser fija o dinámica.';
    END IF;
    IF p_dificultad IS NOT NULL AND p_dificultad NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'La dificultad debe estar entre 1 y 5.';
    END IF;
    IF p_duracion_max IS NOT NULL AND p_duracion_max <= 0 THEN
        RAISE EXCEPTION 'La duración máxima debe ser mayor que cero.';
    END IF;

    RETURN QUERY
    SELECT r.nombre_estado, r.nombre_municipio, r.nombre_ruta,
           CASE WHEN f.nombre_ruta IS NOT NULL THEN 'fija' ELSE 'dinámica' END,
           (SELECT string_agg(cr.nombre_categoria, ', ' ORDER BY cr.nombre_categoria)
            FROM clasifica_ruta cr
            WHERE (cr.nombre_estado, cr.nombre_municipio, cr.nombre_ruta)
                = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)),
           r.duracion_estimada,
           to_char(r.mejor_hora_inicio, 'HH24:MI'),
           r.nivel_dificultad,
           (SELECT count(*)::INTEGER FROM paso_ruta p
            WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)),
           (SELECT count(*)::INTEGER FROM paso_ruta p
            WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
              AND p.nombre_hito IS NOT NULL),
           (SELECT string_agg(g.nombres || ' ' || g.apellidos, ', ' ORDER BY g.apellidos, g.nombres)
            FROM adscrito a
            JOIN guia g ON (g.num_rtn, g.cod_licencia) = (a.num_rtn, a.cod_licencia)
            WHERE (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)
                = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)),
           COALESCE(ev.total, 0),
           ev.calificacion,
           ev.seguridad
    FROM ruta r
    LEFT JOIN fija f
           ON (f.nombre_estado, f.nombre_municipio, f.nombre_ruta)
            = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
    LEFT JOIN LATERAL (
        SELECT count(*)::INTEGER                       AS total,
               round(avg(e.calificacion), 2)           AS calificacion,
               round(avg(e.indice_seguridad), 2)       AS seguridad
        FROM recorrido rc
        JOIN evaluacion e
          ON (e.tipo_doc_rec, e.num_doc_rec, e.fecha_hora_ini_rec)
           = (rc.tipo_documento, rc.num_documento, rc.fecha_hora_inicio)
        WHERE (rc.nombre_estado, rc.nombre_municipio, rc.nombre_ruta)
            = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
          AND rc.fecha_hora_fin IS NOT NULL
    ) ev ON TRUE
    WHERE (p_estado IS NULL OR r.nombre_estado = p_estado)
      AND (p_municipio IS NULL OR r.nombre_municipio = p_municipio)
      AND (p_categoria IS NULL OR EXISTS (
              SELECT 1 FROM clasifica_ruta cr
              WHERE (cr.nombre_estado, cr.nombre_municipio, cr.nombre_ruta)
                  = (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
                AND cr.nombre_categoria = p_categoria))
      AND (p_tipo IS NULL
           OR (p_tipo = 'fija' AND f.nombre_ruta IS NOT NULL)
           OR (p_tipo = 'dinámica' AND f.nombre_ruta IS NULL))
      AND (p_dificultad IS NULL OR r.nivel_dificultad = p_dificultad)
      AND (p_duracion_max IS NULL OR r.duracion_estimada <= p_duracion_max);
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================
-- Paso 11: Desempeño y contrataciones del guía (REP-04, pantalla G-02)
-- =============================================
-- Devuelve en un solo JSON el reporte mensual de un guía:
--   * encabezado: nombres, apellidos, RTN, licencia, zona, tarifa horaria e idiomas
--   * indicadores del mes: experiencias dirigidas, grupos, turistas guiados,
--     credenciales validadas por el guía e ingreso estimado
--   * una fila por experiencia que dirige y que tuvo grupos en el mes
--   * idiomas más demandados (idioma nativo del visitante que compró, por turistas)
--   * rutas a las que está adscrito, con la calificación promedio de cada una
--   * los meses con actividad, para el filtro de la pantalla
-- Definiciones:
--   * Grupo: credenciales no canceladas de una experiencia con la misma fecha y hora
--     programada (las vencidas cuentan: el cupo se reservó). Se cuenta en el mes de su
--     fecha programada.
--   * Turistas: suma de los beneficiarios de esas credenciales.
--   * Ingreso estimado = grupos × duración estimada de la ruta (en horas) × tarifa horaria.
--   * Credenciales validadas: canjeadas en el mes en las que el guía es el validador
--     (de hito o de experiencia).
--   * Calificación de una ruta: promedio de las evaluaciones de recorridos completados
--     de esa ruta (de todos los meses).
-- p_mes: cualquier día del mes; NULL = el mes actual (hora de Venezuela).
-- Si el guía no existe, devuelve NULL (la app responde 404).
--
-- SECURITY DEFINER (08, sección 4): lee credencial, visitante y recorrido, que el guía
-- no puede leer completos. Solo devuelve totales: ningún documento ni nombre de visitante.
CREATE OR REPLACE FUNCTION fn_reporte_desempeno_guia(
    p_rtn       VARCHAR,
    p_licencia  VARCHAR,
    p_mes       DATE DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_guia     guia%ROWTYPE;
    v_desde    TIMESTAMP;
    v_hasta    TIMESTAMP;
    v_reporte  JSONB;
BEGIN
    SELECT * INTO v_guia
    FROM guia
    WHERE (num_rtn, cod_licencia) = (p_rtn, p_licencia);

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    v_desde := date_trunc('month',
                   COALESCE(p_mes, (now() AT TIME ZONE 'America/Caracas')::DATE))::TIMESTAMP;
    v_hasta := v_desde + INTERVAL '1 month';

    WITH cred AS (
        -- Credenciales no canceladas de las experiencias del guía, programadas en el mes
        SELECT c.titulo_exp, c.fecha_act_exp, c.fecha_hora_programada,
               c.cantidad_beneficiarios, c.tipo_doc_adq, c.num_doc_adq
        FROM credencial c
        JOIN experiencia e
          ON (e.titulo, e.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
        WHERE (e.num_rtn_guia, e.cod_licencia_guia) = (p_rtn, p_licencia)
          AND c.estado <> 'cancelado'
          AND c.fecha_hora_programada >= v_desde
          AND c.fecha_hora_programada <  v_hasta
    ),
    por_experiencia AS (
        SELECT e.titulo, e.fecha_activacion,
               e.estado_ruta, e.municipio_ruta, e.nombre_ruta,
               r.duracion_estimada,
               count(DISTINCT c.fecha_hora_programada)::INTEGER AS grupos,
               sum(c.cantidad_beneficiarios)::INTEGER           AS turistas
        FROM cred c
        JOIN experiencia e
          ON (e.titulo, e.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
        JOIN ruta r
          ON (r.nombre_estado, r.nombre_municipio, r.nombre_ruta)
           = (e.estado_ruta, e.municipio_ruta, e.nombre_ruta)
        GROUP BY e.titulo, e.fecha_activacion, e.estado_ruta, e.municipio_ruta, e.nombre_ruta,
                 r.duracion_estimada
    ),
    filas AS (
        SELECT pe.*,
               round(pe.duracion_estimada / 60.0, 2)                                  AS duracion_horas,
               round(pe.grupos * (pe.duracion_estimada / 60.0) * v_guia.tarifa_horaria, 2) AS ingreso,
               ev.total        AS total_evaluaciones,
               ev.calificacion AS calificacion
        FROM por_experiencia pe
        LEFT JOIN LATERAL (
            SELECT count(*)::INTEGER AS total, round(avg(e.calificacion), 2) AS calificacion
            FROM recorrido rc
            JOIN evaluacion e
              ON (e.tipo_doc_rec, e.num_doc_rec, e.fecha_hora_ini_rec)
               = (rc.tipo_documento, rc.num_documento, rc.fecha_hora_inicio)
            WHERE (rc.nombre_estado, rc.nombre_municipio, rc.nombre_ruta)
                = (pe.estado_ruta, pe.municipio_ruta, pe.nombre_ruta)
              AND rc.fecha_hora_fin IS NOT NULL
        ) ev ON TRUE
    )
    SELECT jsonb_build_object(
        'guia', jsonb_build_object(
            'num_rtn',        v_guia.num_rtn,
            'cod_licencia',   v_guia.cod_licencia,
            'nombres',        v_guia.nombres,
            'apellidos',      v_guia.apellidos,
            'zona',           v_guia.zona,
            'tarifa_horaria', v_guia.tarifa_horaria,
            'idiomas',        COALESCE((
                SELECT jsonb_agg(ig.idioma ORDER BY ig.idioma)
                FROM idioma_guia ig
                WHERE (ig.num_rtn, ig.cod_licencia) = (p_rtn, p_licencia)), '[]'::JSONB)),
        'mes', to_char(v_desde, 'YYYY-MM'),
        'indicadores', jsonb_build_object(
            'experiencias',      (SELECT count(*) FROM filas),
            'grupos',            COALESCE((SELECT sum(grupos) FROM filas), 0),
            'turistas',          COALESCE((SELECT sum(turistas) FROM filas), 0),
            'credenciales_validadas', (
                SELECT count(*)
                FROM credencial c
                WHERE (c.rtn_validador, c.licencia_validador) = (p_rtn, p_licencia)
                  AND c.estado = 'canjeado'
                  AND c.fecha_hora_canje >= v_desde
                  AND c.fecha_hora_canje <  v_hasta),
            'ingreso_estimado',  COALESCE((SELECT sum(ingreso) FROM filas), 0)),
        'experiencias', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
                       'titulo',             f.titulo,
                       'fecha_activacion',   to_char(f.fecha_activacion, 'YYYY-MM-DD'),
                       'nombre_estado',      f.estado_ruta,
                       'nombre_municipio',   f.municipio_ruta,
                       'nombre_ruta',        f.nombre_ruta,
                       'duracion_horas',     f.duracion_horas,
                       'grupos',             f.grupos,
                       'turistas',           f.turistas,
                       'total_evaluaciones', f.total_evaluaciones,
                       'calificacion',       f.calificacion,
                       'ingreso',            f.ingreso)
                   ORDER BY f.ingreso DESC, f.titulo)
            FROM filas f), '[]'::JSONB),
        'idiomas', COALESCE((
            SELECT jsonb_agg(jsonb_build_object('idioma', x.idioma, 'turistas', x.turistas)
                             ORDER BY x.turistas DESC, x.idioma)
            FROM (SELECT v.idioma, sum(c.cantidad_beneficiarios)::INTEGER AS turistas
                  FROM cred c
                  JOIN visitante v
                    ON (v.tipo_documento, v.num_documento) = (c.tipo_doc_adq, c.num_doc_adq)
                  GROUP BY v.idioma) x), '[]'::JSONB),
        'rutas_adscritas', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
                       'nombre_estado',      a.nombre_estado,
                       'nombre_municipio',   a.nombre_municipio,
                       'nombre_ruta',        a.nombre_ruta,
                       'total_evaluaciones', ev.total,
                       'calificacion',       ev.calificacion)
                   ORDER BY a.nombre_ruta, a.nombre_estado, a.nombre_municipio)
            FROM adscrito a
            LEFT JOIN LATERAL (
                SELECT count(*)::INTEGER AS total, round(avg(e.calificacion), 2) AS calificacion
                FROM recorrido rc
                JOIN evaluacion e
                  ON (e.tipo_doc_rec, e.num_doc_rec, e.fecha_hora_ini_rec)
                   = (rc.tipo_documento, rc.num_documento, rc.fecha_hora_inicio)
                WHERE (rc.nombre_estado, rc.nombre_municipio, rc.nombre_ruta)
                    = (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)
                  AND rc.fecha_hora_fin IS NOT NULL
            ) ev ON TRUE
            WHERE (a.num_rtn, a.cod_licencia) = (p_rtn, p_licencia)), '[]'::JSONB),
        -- Meses con actividad (grupos o credenciales validadas), del más reciente al más antiguo
        'meses', COALESCE((
            SELECT jsonb_agg(m.mes ORDER BY m.mes DESC)
            FROM (SELECT DISTINCT to_char(c.fecha_hora_programada, 'YYYY-MM') AS mes
                  FROM credencial c
                  JOIN experiencia e
                    ON (e.titulo, e.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
                  WHERE (e.num_rtn_guia, e.cod_licencia_guia) = (p_rtn, p_licencia)
                    AND c.estado <> 'cancelado'
                  UNION
                  SELECT to_char(c.fecha_hora_canje, 'YYYY-MM')
                  FROM credencial c
                  WHERE (c.rtn_validador, c.licencia_validador) = (p_rtn, p_licencia)
                    AND c.estado = 'canjeado') m), '[]'::JSONB)
    )
    INTO v_reporte;

    RETURN v_reporte;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================
-- Paso 12: Hoja de ruta personalizada (REP-05, pantalla V-12)
-- =============================================
-- Devuelve en un solo JSON la hoja de ruta de un visitante para una ruta:
--   * datos del visitante (con sus necesidades de accesibilidad y su contacto de emergencia)
--   * datos de la ruta: fija o dinámica, origen, duración, mejor hora de inicio, dificultad,
--     categorías y, si es dinámica, las preferencias de transporte
--   * los pasos 1..N: hitos (estado operativo, libre acceso, incidencias abiertas) y paradas
--     de transbordo (modalidad, tarifa, horario, accesibilidad y disponibilidad)
--   * guías adscritos a la ruta y, si el visitante compró una experiencia que transcurre en
--     ella, el guía de esa experiencia
--   * credenciales del visitante para esta ruta: las que reservan un hito de la ruta o una
--     experiencia que transcurre en ella (las canceladas no se incluyen)
-- Si la ruta no existe, devuelve NULL (la app responde 404). Una ruta dinámica solo la
-- puede usar el visitante que la creó.
--
-- SECURITY DEFINER (08, sección 4): lee incidencia, credencial y los datos del visitante.
-- La app solo la llama con el documento del visitante que inició sesión.
CREATE OR REPLACE FUNCTION fn_hoja_de_ruta(
    p_tipo_doc   VARCHAR,
    p_num_doc    VARCHAR,
    p_estado     VARCHAR,
    p_municipio  VARCHAR,
    p_ruta       VARCHAR
)
RETURNS JSONB AS $$
DECLARE
    v_visitante  visitante%ROWTYPE;
    v_ruta       ruta%ROWTYPE;
    v_tipo       TEXT;
    v_hoja       JSONB;
BEGIN
    SELECT * INTO v_visitante
    FROM visitante
    WHERE (tipo_documento, num_documento) = (p_tipo_doc, p_num_doc);

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El visitante % % no existe.', p_tipo_doc, p_num_doc;
    END IF;

    SELECT * INTO v_ruta
    FROM ruta
    WHERE (nombre_estado, nombre_municipio, nombre_ruta) = (p_estado, p_municipio, p_ruta);

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    IF EXISTS (SELECT 1 FROM fija f
               WHERE (f.nombre_estado, f.nombre_municipio, f.nombre_ruta)
                   = (p_estado, p_municipio, p_ruta)) THEN
        v_tipo := 'fija';
    ELSE
        v_tipo := 'dinámica';
        IF NOT EXISTS (SELECT 1 FROM dinamica d
                       WHERE (d.nombre_estado, d.nombre_municipio, d.nombre_ruta)
                           = (p_estado, p_municipio, p_ruta)
                         AND (d.tipo_doc_creador, d.num_doc_creador) = (p_tipo_doc, p_num_doc)) THEN
            RAISE EXCEPTION 'La ruta dinámica "%" la creó otro visitante: solo puedes sacar la hoja de ruta de las rutas fijas y de tus rutas dinámicas.', p_ruta;
        END IF;
    END IF;

    v_hoja := jsonb_build_object(
        'emitida', to_char((now() AT TIME ZONE 'America/Caracas'), 'YYYY-MM-DD HH24:MI'),
        'visitante', jsonb_build_object(
            'tipo_documento', v_visitante.tipo_documento,
            'num_documento',  v_visitante.num_documento,
            'nombres',        v_visitante.nombres,
            'apellidos',      v_visitante.apellidos,
            'pais_origen',    v_visitante.pais_origen,
            'idioma',         v_visitante.idioma,
            'telefono_em',    v_visitante.telefono_em,
            'grupo_sang',     v_visitante.grupo_sang,
            'accesibilidad',  COALESCE((
                SELECT jsonb_agg(jsonb_build_object('tipo', a.tipo, 'especificacion', a.especificacion)
                                 ORDER BY a.tipo, a.especificacion)
                FROM accesibilidad_visitante a
                WHERE (a.tipo_documento, a.num_documento) = (p_tipo_doc, p_num_doc)), '[]'::JSONB)),
        'ruta', jsonb_build_object(
            'nombre_estado',     v_ruta.nombre_estado,
            'nombre_municipio',  v_ruta.nombre_municipio,
            'nombre_ruta',       v_ruta.nombre_ruta,
            'tipo',              v_tipo,
            'duracion_estimada', v_ruta.duracion_estimada,
            'mejor_hora_inicio', to_char(v_ruta.mejor_hora_inicio, 'HH24:MI'),
            'nivel_dificultad',  v_ruta.nivel_dificultad,
            'categorias',        COALESCE((
                SELECT jsonb_agg(cr.nombre_categoria ORDER BY cr.nombre_categoria)
                FROM clasifica_ruta cr
                WHERE (cr.nombre_estado, cr.nombre_municipio, cr.nombre_ruta)
                    = (p_estado, p_municipio, p_ruta)), '[]'::JSONB),
            'preferencias',      COALESCE((
                SELECT jsonb_agg(pt.preferencia_transporte ORDER BY pt.preferencia_transporte)
                FROM preferencia_transporte_dinamica pt
                WHERE (pt.nombre_estado, pt.nombre_municipio, pt.nombre_ruta)
                    = (p_estado, p_municipio, p_ruta)), '[]'::JSONB))
    );

    -- Pasos 1..N: cada uno es un hito o una parada de transbordo (R79)
    v_hoja := v_hoja || jsonb_build_object('pasos', COALESCE((
        SELECT jsonb_agg(
                   CASE WHEN p.nombre_hito IS NOT NULL THEN
                       jsonb_build_object(
                           'orden',            p.orden,
                           'tipo',             'hito',
                           'nombre',           p.nombre_hito,
                           'nombre_estado',    p.estado_hito,
                           'nombre_municipio', p.municipio_hito,
                           'nombre_parroquia', p.parroquia_hito,
                           'estado_operativo', h.estado_operativo,
                           'libre_acceso',     h.libre_acceso,
                           'incidencias_abiertas', (
                               SELECT count(*)
                               FROM incidencia i
                               WHERE (i.estado_hito, i.municipio_hito, i.parroquia_hito, i.nombre_hito)
                                   = (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
                                 AND i.estado <> 'resuelto'))
                   ELSE
                       jsonb_build_object(
                           'orden',                 p.orden,
                           'tipo',                  'parada',
                           'cod_terminal',          pa.cod_terminal,
                           'nombre',                pa.nombre,
                           'modalidad',             pa.modalidad,
                           'tarifa_basica',         pa.tarifa_basica,
                           'horario',               to_char(pa.hora_apertura, 'HH24:MI') || ' – '
                                                    || to_char(pa.hora_cierre, 'HH24:MI'),
                           'nivel_accesibilidad',   pa.nivel_accesibilidad,
                           'estado_disponibilidad', pa.estado_disponibilidad)
                   END
                   ORDER BY p.orden)
        FROM paso_ruta p
        LEFT JOIN hito h
               ON (h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito)
                = (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
        LEFT JOIN parada pa ON pa.cod_terminal = p.cod_parada
        WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
            = (p_estado, p_municipio, p_ruta)), '[]'::JSONB));

    -- Guías adscritos a la ruta, con sus idiomas
    v_hoja := v_hoja || jsonb_build_object('guias_adscritos', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'nombres',   g.nombres,
                   'apellidos', g.apellidos,
                   'idiomas',   (SELECT string_agg(ig.idioma, ', ' ORDER BY ig.idioma)
                                 FROM idioma_guia ig
                                 WHERE (ig.num_rtn, ig.cod_licencia) = (g.num_rtn, g.cod_licencia)))
               ORDER BY g.apellidos, g.nombres)
        FROM adscrito a
        JOIN guia g ON (g.num_rtn, g.cod_licencia) = (a.num_rtn, a.cod_licencia)
        WHERE (a.nombre_estado, a.nombre_municipio, a.nombre_ruta)
            = (p_estado, p_municipio, p_ruta)), '[]'::JSONB));

    -- Guía de tu experiencia: guías de las experiencias de esta ruta que el visitante compró
    v_hoja := v_hoja || jsonb_build_object('guias_experiencia', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'nombres',    x.nombres,
                   'apellidos',  x.apellidos,
                   'experiencia', x.titulo)
               ORDER BY x.titulo)
        FROM (SELECT DISTINCT g.nombres, g.apellidos, e.titulo
              FROM credencial c
              JOIN experiencia e
                ON (e.titulo, e.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
              JOIN guia g
                ON (g.num_rtn, g.cod_licencia) = (e.num_rtn_guia, e.cod_licencia_guia)
              WHERE (c.tipo_doc_adq, c.num_doc_adq) = (p_tipo_doc, p_num_doc)
                AND c.estado <> 'cancelado'
                AND (e.estado_ruta, e.municipio_ruta, e.nombre_ruta)
                  = (p_estado, p_municipio, p_ruta)) x), '[]'::JSONB));

    -- Credenciales emitidas para esta ruta (hito de la ruta o experiencia que transcurre en ella)
    v_hoja := v_hoja || jsonb_build_object('credenciales', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                   'cod_verificacion',       c.cod_verificacion,
                   'tipo',                   CASE WHEN c.nombre_hito IS NOT NULL THEN 'hito'
                                                  ELSE 'experiencia' END,
                   'reserva',                COALESCE(c.nombre_hito, c.titulo_exp),
                   'fecha_hora_programada',  to_char(c.fecha_hora_programada, 'YYYY-MM-DD HH24:MI'),
                   'cantidad_beneficiarios', c.cantidad_beneficiarios,
                   'monto_abonado',          c.monto_abonado,
                   'estado',                 c.estado,
                   'validador',              COALESCE(co.razon_social, g.nombres || ' ' || g.apellidos))
               ORDER BY c.fecha_hora_programada, c.cod_verificacion)
        FROM credencial c
        LEFT JOIN experiencia e
               ON (e.titulo, e.fecha_activacion) = (c.titulo_exp, c.fecha_act_exp)
        LEFT JOIN comercio co ON co.rif = c.rif_validador
        LEFT JOIN guia g
               ON (g.num_rtn, g.cod_licencia) = (c.rtn_validador, c.licencia_validador)
        WHERE (c.tipo_doc_adq, c.num_doc_adq) = (p_tipo_doc, p_num_doc)
          AND c.estado <> 'cancelado'
          AND ((c.nombre_hito IS NOT NULL AND EXISTS (
                    SELECT 1 FROM paso_ruta p
                    WHERE (p.nombre_estado, p.nombre_municipio, p.nombre_ruta)
                        = (p_estado, p_municipio, p_ruta)
                      AND (p.estado_hito, p.municipio_hito, p.parroquia_hito, p.nombre_hito)
                        = (c.estado_hito, c.municipio_hito, c.parroquia_hito, c.nombre_hito)))
               OR (e.titulo IS NOT NULL
                   AND (e.estado_ruta, e.municipio_ruta, e.nombre_ruta)
                     = (p_estado, p_municipio, p_ruta)))), '[]'::JSONB));

    RETURN v_hoja;
END;
$$ LANGUAGE plpgsql STABLE;

-- =============================================
-- Paso 13: Dar de baja la cuenta del visitante (CRUD-08, pantalla V-11 "Mi perfil")
-- =============================================
-- El visitante borra su propia cuenta desde "Mi perfil". Como en sp_cambiar_contrasena,
-- primero se comprueba su contraseña actual. Se borran juntos el visitante y su usuario
-- (R29: un usuario no puede quedar sin actor). Con el visitante se borran solos (ON DELETE
-- CASCADE) sus especificaciones de accesibilidad, recorridos y visitas, y con ellos sus
-- evaluaciones: son datos solo suyos.
-- No se borra si tiene credenciales (son pagos que validan guías y comercios), incidencias
-- reportadas (las siguen las instituciones) o rutas dinámicas creadas: esas llaves foráneas
-- no son CASCADE. En ese caso se explica qué lo impide y no se borra nada.
--
-- SECURITY DEFINER: rol_visitante no tiene DELETE sobre visitante ni sobre usuario (08).
-- Solo borra la cuenta del usuario que se pasa, y la app pasa el de la sesión.
CREATE OR REPLACE PROCEDURE sp_dar_de_baja_visitante(
    p_id_usuario  INTEGER,
    p_contrasena  TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = rutas, extensions
AS $$
DECLARE
    v_tipo           VARCHAR;
    v_num            VARCHAR;
    v_credenciales   INTEGER;
    v_incidencias    INTEGER;
    v_dinamicas      INTEGER;
    v_motivos        TEXT[] := ARRAY[]::TEXT[];
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM usuario u
        WHERE u.id_usuario = p_id_usuario
          AND u.contrasena = crypt(p_contrasena, u.contrasena)
    ) THEN
        RAISE EXCEPTION 'La contraseña no es correcta.';
    END IF;

    SELECT v.tipo_documento, v.num_documento INTO v_tipo, v_num
    FROM visitante v
    WHERE v.id_usuario = p_id_usuario;

    IF v_tipo IS NULL THEN
        RAISE EXCEPTION 'El usuario % no es un visitante.', p_id_usuario;
    END IF;

    SELECT count(*) INTO v_credenciales FROM credencial c
    WHERE (c.tipo_doc_adq, c.num_doc_adq) = (v_tipo, v_num);
    SELECT count(*) INTO v_incidencias FROM incidencia i
    WHERE (i.tipo_doc_rep, i.num_doc_rep) = (v_tipo, v_num);
    SELECT count(*) INTO v_dinamicas FROM dinamica d
    WHERE (d.tipo_doc_creador, d.num_doc_creador) = (v_tipo, v_num);

    IF v_credenciales > 0 THEN
        v_motivos := v_motivos || format('%s credencial(es)', v_credenciales);
    END IF;
    IF v_incidencias > 0 THEN
        v_motivos := v_motivos || format('%s incidencia(s) reportada(s)', v_incidencias);
    END IF;
    IF v_dinamicas > 0 THEN
        v_motivos := v_motivos || format('%s ruta(s) dinámica(s)', v_dinamicas);
    END IF;

    IF cardinality(v_motivos) > 0 THEN
        RAISE EXCEPTION 'No se puede dar de baja la cuenta: tiene %. Esos registros se conservan; si necesita darse de baja, contacte al administrador.',
            array_to_string(v_motivos, ', ');
    END IF;

    DELETE FROM visitante WHERE id_usuario = p_id_usuario;
    DELETE FROM usuario WHERE id_usuario = p_id_usuario;
END;
$$;

-- =============================================
-- Paso 14: Resumen público de una ruta (detalle de ruta V-02, módulo de Andrés)
-- =============================================
-- El detalle de una ruta muestra cuántas evaluaciones tiene, su calificación y su seguridad
-- promedio y, si es dinámica, quién la creó. Para eso hay que leer recorrido y visitante,
-- que son datos personales: en 08 solo los leen el visitante y el administrador. Cuando la
-- app entra como app_rutas, al guía, al comercio y a la institución la base les negaba el
-- detalle completo ("permission denied for table recorrido").
-- Esta función hace esa lectura con los permisos del dueño (SECURITY DEFINER), como las
-- consultas CON-01 y CON-02 (pasos 9 y 10), y solo devuelve totales y el nombre de pila con
-- la inicial del apellido del creador, nunca documentos ni fechas de recorridos.
-- La pueden ejecutar todos los actores con sesión (08 da EXECUTE de todas las rutinas a
-- rol_consulta).
CREATE OR REPLACE FUNCTION fn_resumen_ruta(
    p_nombre_estado    VARCHAR,
    p_nombre_municipio VARCHAR,
    p_nombre_ruta      VARCHAR
)
RETURNS TABLE (
    evaluaciones          INTEGER,
    calificacion_promedio NUMERIC,
    seguridad_promedio    NUMERIC,
    creador               TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = rutas, extensions
AS $$
    SELECT e.evaluaciones, e.calificacion_promedio, e.seguridad_promedio, c.creador
    FROM (
        SELECT count(*)::INTEGER                       AS evaluaciones,
               ROUND(AVG(ev.calificacion), 2)          AS calificacion_promedio,
               ROUND(AVG(ev.indice_seguridad), 2)      AS seguridad_promedio
        FROM evaluacion ev
        JOIN recorrido rc
          ON (rc.tipo_documento, rc.num_documento, rc.fecha_hora_inicio)
           = (ev.tipo_doc_rec, ev.num_doc_rec, ev.fecha_hora_ini_rec)
        WHERE (rc.nombre_estado, rc.nombre_municipio, rc.nombre_ruta)
            = (p_nombre_estado, p_nombre_municipio, p_nombre_ruta)
    ) e
    LEFT JOIN LATERAL (
        SELECT v.nombres || ' ' || left(v.apellidos, 1) || '.' AS creador
        FROM dinamica d
        JOIN visitante v
          ON (v.tipo_documento, v.num_documento) = (d.tipo_doc_creador, d.num_doc_creador)
        WHERE (d.nombre_estado, d.nombre_municipio, d.nombre_ruta)
            = (p_nombre_estado, p_nombre_municipio, p_nombre_ruta)
    ) c ON TRUE;
$$;
