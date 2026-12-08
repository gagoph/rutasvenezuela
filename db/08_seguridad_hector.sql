-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: seguridad lógica: roles, usuarios, privilegios de sistema y privilegios sobre objetos
-- =============================================
SET search_path TO rutas;

-- Diseño:
--   * Roles de grupo (NOLOGIN): agrupan permisos.
--       rol_anonimo      → sin sesión: inicio de sesión y registro de visitante
--       rol_consulta     → lectura de la información pública (lo heredan los 4 actores)
--       rol_visitante, rol_guia, rol_comercio, rol_institucion → un rol por actor
--       rol_admin        → administrador de la plataforma (pantallas A-01)
--   * Usuarios (LOGIN):
--       app_rutas   → la aplicación. NOINHERIT: por sí solo no puede hacer nada; en cada
--                     transacción la app hace SET LOCAL ROLE <rol del actor con sesión>.
--       admin_rutas → administrador de la base (mantenimiento), hereda rol_admin.
--   * Las contraseñas de app_rutas y admin_rutas no están en el repositorio: se leen de
--     .env.local (APP_DB_PASSWORD y ADMIN_DB_PASSWORD) con \getenv (psql 15 o más nuevo).
--   * Los roles son globales del servidor: cada integrante los crea en su propio proyecto.

-- ---------------------------------------------
-- 0. Contraseñas de los usuarios, desde .env.local (antes de tocar nada)
-- ---------------------------------------------
\getenv app_password APP_DB_PASSWORD
\getenv admin_password ADMIN_DB_PASSWORD
\if :{?app_password}
\else
    DO $$ BEGIN RAISE EXCEPTION 'Falta APP_DB_PASSWORD en .env.local'; END $$;
\endif
\if :{?admin_password}
\else
    DO $$ BEGIN RAISE EXCEPTION 'Falta ADMIN_DB_PASSWORD en .env.local'; END $$;
\endif

-- ---------------------------------------------
-- 1. Eliminar roles anteriores (el script se puede ejecutar varias veces)
-- ---------------------------------------------
-- Los roles de grupo se borran y se crean de nuevo. Los usuarios app_rutas y admin_rutas
-- se conservan (solo se les quitan sus privilegios y luego se actualizan): si se borraran,
-- el pooler de Supabase seguiría entregando a la app conexiones del usuario borrado y todo
-- fallaría con "permission denied to set role" hasta cortar esas conexiones a mano.
DO $$
DECLARE
    v_rol TEXT;
BEGIN
    FOREACH v_rol IN ARRAY ARRAY['app_rutas', 'admin_rutas',
                                 'rol_visitante', 'rol_guia', 'rol_comercio', 'rol_institucion',
                                 'rol_admin', 'rol_consulta', 'rol_anonimo']
    LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_rol) THEN
            -- Para quitarle sus privilegios hay que tener los del rol: quien lo creó se lo
            -- asigna a sí mismo (PostgreSQL 16+ le da ADMIN OPTION sobre los roles que crea).
            EXECUTE format('GRANT %I TO %I', v_rol, current_user);
            EXECUTE format('DROP OWNED BY %I', v_rol);   -- quita sus privilegios en esta base
            IF v_rol NOT IN ('app_rutas', 'admin_rutas') THEN
                EXECUTE format('DROP ROLE %I', v_rol);
            END IF;
        END IF;
    END LOOP;
END;
$$;

-- ---------------------------------------------
-- 2. Roles de grupo y usuarios (privilegios de sistema: atributos del rol)
-- ---------------------------------------------
CREATE ROLE rol_anonimo     NOLOGIN;
CREATE ROLE rol_consulta    NOLOGIN;
CREATE ROLE rol_visitante   NOLOGIN IN ROLE rol_consulta;
CREATE ROLE rol_guia        NOLOGIN IN ROLE rol_consulta;
CREATE ROLE rol_comercio    NOLOGIN IN ROLE rol_consulta;
CREATE ROLE rol_institucion NOLOGIN IN ROLE rol_consulta;
CREATE ROLE rol_admin       NOLOGIN;

-- Usuarios: se crean la primera vez; en las siguientes ejecuciones se actualizan (sección 1).
SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_rutas')   AS existe_app_rutas,
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'admin_rutas') AS existe_admin_rutas \gset

-- La app: puede conectarse, pero sin heredar nada. Solo obtiene permisos con SET ROLE.
\if :existe_app_rutas
    ALTER ROLE app_rutas LOGIN NOINHERIT CONNECTION LIMIT 20 PASSWORD :'app_password';
\else
    CREATE ROLE app_rutas LOGIN NOINHERIT CONNECTION LIMIT 20 PASSWORD :'app_password';
\endif
GRANT rol_anonimo, rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin TO app_rutas;

-- El administrador de la base: hereda rol_admin y puede crear objetos en el esquema.
\if :existe_admin_rutas
    ALTER ROLE admin_rutas LOGIN INHERIT CONNECTION LIMIT 3 PASSWORD :'admin_password';
\else
    CREATE ROLE admin_rutas LOGIN INHERIT CONNECTION LIMIT 3 PASSWORD :'admin_password';
\endif
GRANT rol_admin TO admin_rutas;

-- Privilegios de sistema sobre la base y el esquema
DO $$
BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO app_rutas, admin_rutas', current_database());
    EXECUTE format('GRANT TEMPORARY ON DATABASE %I TO admin_rutas', current_database());
END;
$$;

REVOKE ALL ON SCHEMA rutas FROM PUBLIC;
GRANT USAGE ON SCHEMA rutas TO rol_anonimo, rol_consulta, rol_admin;
GRANT CREATE ON SCHEMA rutas TO admin_rutas;

-- ---------------------------------------------
-- 3. Nadie tiene permisos por defecto
-- ---------------------------------------------
-- PostgreSQL deja que CUALQUIERA (PUBLIC) ejecute una función nueva: se quita.
REVOKE ALL ON ALL TABLES IN SCHEMA rutas FROM PUBLIC;
REVOKE EXECUTE ON ALL ROUTINES IN SCHEMA rutas FROM PUBLIC;

-- ---------------------------------------------
-- 4. Funciones de trigger de Héctor con permisos del dueño (SECURITY DEFINER)
-- ---------------------------------------------
-- Un trigger se ejecuta con los permisos de quien escribe. Varias validaciones leen tablas
-- que ese rol no puede leer (por ejemplo, R29 revisa visitante cuando un comercio guarda sus
-- datos). Así la validación funciona sin abrirle esas tablas al rol.
DO $$
DECLARE
    v_funcion TEXT;
BEGIN
    FOREACH v_funcion IN ARRAY ARRAY[
        'fn_trg_horario_comercio_solape', 'fn_trg_comercio_rif_unico', 'fn_trg_institucion_rif_unico',
        'fn_trg_prorroga_incidencia_fecha', 'fn_trg_incidencia_fecha_vs_prorroga',
        'fn_trg_incidencia_activa_vencida', 'fn_trg_evaluacion_fecha', 'fn_trg_recorrido_fin_evaluado',
        'fn_trg_guia_completo', 'fn_trg_comercio_con_horario', 'fn_trg_usuario_un_solo_actor',
        'fn_trg_usuario_con_actor', 'fn_trg_usuario_cifrar_contrasena',
        'fn_trg_comercio_distancia_tramo', 'fn_trg_tramo_longitud_comercios',
        'fn_trg_recorrido_visita_no_futuro']
    LOOP
        EXECUTE format('ALTER FUNCTION rutas.%I() SECURITY DEFINER SET search_path = rutas, extensions',
                       v_funcion);
    END LOOP;
END;
$$;

-- Consultas públicas de Héctor (CON-01 y CON-02, 07 pasos 9 y 10): para los promedios y las
-- reseñas leen visita, recorrido y visitante, que rol_consulta no puede leer. Solo devuelven
-- promedios y reseñas con nombre de pila e inicial del apellido, nunca documentos ni fechas
-- de visita o recorrido.
ALTER FUNCTION fn_ficha_hito(VARCHAR, VARCHAR, VARCHAR, VARCHAR)
    SECURITY DEFINER SET search_path = rutas, extensions;
ALTER FUNCTION fn_rutas_por_region(VARCHAR, VARCHAR, VARCHAR, VARCHAR, SMALLINT, INTEGER)
    SECURITY DEFINER SET search_path = rutas, extensions;

-- Reportes de Héctor (REP-04 y REP-05, 07 pasos 11 y 12): leen credencial, visitante,
-- recorrido e incidencia. El de desempeño solo devuelve totales; la hoja de ruta devuelve
-- los datos del propio visitante (la app la llama con el documento de la sesión).
ALTER FUNCTION fn_reporte_desempeno_guia(VARCHAR, VARCHAR, DATE)
    SECURITY DEFINER SET search_path = rutas, extensions;
ALTER FUNCTION fn_hoja_de_ruta(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR)
    SECURITY DEFINER SET search_path = rutas, extensions;

-- ---------------------------------------------
-- 5. Privilegios sobre los objetos de Héctor (Bloque 1)
-- ---------------------------------------------

-- Sin sesión: iniciar sesión y registrarse como visitante (P-01 y P-02).
GRANT EXECUTE ON FUNCTION fn_login(VARCHAR, VARCHAR, VARCHAR, TEXT) TO rol_anonimo;
GRANT INSERT ON usuario, visitante, accesibilidad_visitante TO rol_anonimo;
GRANT SELECT (id_usuario) ON usuario TO rol_anonimo;   -- para INSERT ... RETURNING id_usuario

-- Información pública: guías, comercios, instituciones, evaluaciones e incidencias.
-- Los datos personales (usuario, visitante, recorridos, visitas) NO son públicos.
GRANT SELECT ON guia, especialidad_guia, idioma_guia, adscrito,
                comercio, horario_comercio, institucion,
                incidencia, prorroga_incidencia, evaluacion
    TO rol_consulta;

-- Todos los actores pueden cambiar su contraseña
GRANT EXECUTE ON PROCEDURE sp_cambiar_contrasena(INTEGER, TEXT, TEXT)
    TO rol_visitante, rol_guia, rol_comercio, rol_institucion;

-- El visitante puede dar de baja su propia cuenta desde "Mi perfil" (V-11, 07 paso 13).
-- El procedimiento es SECURITY DEFINER: así no hace falta darle DELETE sobre visitante y usuario.
GRANT EXECUTE ON PROCEDURE sp_dar_de_baja_visitante(INTEGER, TEXT) TO rol_visitante;

-- Visitante: su perfil, sus recorridos, visitas y evaluaciones, y reportar incidencias.
-- Puede borrar un recorrido (por ejemplo, uno abandonado); su evaluación se borra con él (ON DELETE CASCADE).
GRANT SELECT, UPDATE ON visitante TO rol_visitante;
GRANT SELECT, INSERT, UPDATE, DELETE ON accesibilidad_visitante TO rol_visitante;
GRANT SELECT, INSERT, UPDATE, DELETE ON recorrido TO rol_visitante;
GRANT SELECT, INSERT, DELETE ON visita TO rol_visitante;
GRANT INSERT, UPDATE, DELETE ON evaluacion TO rol_visitante;
GRANT INSERT ON incidencia TO rol_visitante;

-- Guía: su perfil, idiomas, especialidades y rutas donde trabaja, y reportar incidencias.
GRANT UPDATE ON guia TO rol_guia;
GRANT INSERT, UPDATE, DELETE ON especialidad_guia, idioma_guia, adscrito TO rol_guia;
GRANT INSERT ON incidencia TO rol_guia;

-- Comercio: su comercio y sus horarios.
GRANT UPDATE ON comercio TO rol_comercio;
GRANT INSERT, UPDATE, DELETE ON horario_comercio TO rol_comercio;

-- Institución: reportar, confirmar, prorrogar y cerrar incidencias, y su perfil.
-- Del visitante solo ve lo necesario para el aviso por correo (FVA-02): permiso por columna.
GRANT UPDATE ON institucion TO rol_institucion;
GRANT INSERT, UPDATE ON incidencia TO rol_institucion;
GRANT INSERT, UPDATE, DELETE ON prorroga_incidencia TO rol_institucion;
GRANT SELECT (tipo_documento, num_documento, nombres, apellidos, correo) ON visitante TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_incidencias_vencidas(), fn_fecha_limite_incidencia(INTEGER, DATE)
    TO rol_institucion, rol_admin;

-- Ciclo de vida de una incidencia (CRUD-13): reportar lo hacen visitante, guía e institución;
-- confirmar, descartar (borra el reporte), prorrogar, cerrar y el aviso FVA-02, solo la institución.
GRANT DELETE ON incidencia TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_registrar_incidencia(TIMESTAMP, DATE, TEXT, VARCHAR, VARCHAR, VARCHAR,
        VARCHAR, VARCHAR, INTEGER, INTEGER, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR)
    TO rol_visitante, rol_guia, rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_confirmar_incidencia(INTEGER, VARCHAR, VARCHAR, DATE),
                           sp_descartar_incidencia(INTEGER),
                           sp_registrar_prorroga(INTEGER, DATE, TEXT),
                           sp_cerrar_incidencia(INTEGER, VARCHAR)
    TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_credenciales_afectadas(INTEGER) TO rol_institucion;

-- Ficha de hito (CON-01) y rutas por región y categoría (CON-02): consultas públicas para
-- todos los actores con sesión y el administrador (no para rol_anonimo).
GRANT EXECUTE ON FUNCTION fn_ficha_hito(VARCHAR, VARCHAR, VARCHAR, VARCHAR),
                          fn_rutas_por_region(VARCHAR, VARCHAR, VARCHAR, VARCHAR, SMALLINT, INTEGER)
    TO rol_consulta, rol_admin;

-- Reportes: el desempeño (REP-04) lo ve el guía (el suyo) y el administrador (cualquier guía);
-- la hoja de ruta (REP-05) solo el visitante (rol_admin ejecuta todo por la sección 6, pero la
-- app no le muestra la hoja: son datos personales). No son para rol_consulta (se revocan en la 7).
GRANT EXECUTE ON FUNCTION fn_reporte_desempeno_guia(VARCHAR, VARCHAR, DATE) TO rol_guia, rol_admin;
GRANT EXECUTE ON FUNCTION fn_hoja_de_ruta(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) TO rol_visitante;

-- ---------------------------------------------
-- 6. Administrador: todo el esquema, menos LEER las contraseñas
-- ---------------------------------------------
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA rutas TO rol_admin;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA rutas TO rol_admin;
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA rutas TO rol_admin;
-- Puede crear, cambiar y borrar usuarios, pero no ver la columna contrasena.
REVOKE SELECT ON usuario FROM rol_admin;
GRANT SELECT (id_usuario) ON usuario TO rol_admin;

-- ---------------------------------------------
-- 7. Privilegios sobre tablas de los otros bloques
-- ---------------------------------------------
-- Lectura pública de territorio, hitos, rutas, red vial, paradas y experiencias.
-- Se aplica solo a las tablas que existen, para que el script no falle si un bloque
-- todavía no está en main. Samuel y Andrés: revisen y ajusten sus filas.
CREATE FUNCTION pg_temp.otorgar(p_privilegios TEXT, p_tablas TEXT[], p_roles TEXT)
RETURNS VOID AS $$
DECLARE
    v_tabla TEXT;
BEGIN
    FOREACH v_tabla IN ARRAY p_tablas LOOP
        IF to_regclass('rutas.' || v_tabla) IS NOT NULL THEN
            EXECUTE format('GRANT %s ON rutas.%I TO %s', p_privilegios, v_tabla, p_roles);
        ELSE
            RAISE NOTICE 'Tabla rutas.% no existe todavía: se omite su GRANT.', v_tabla;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
    -- Bloque 2 (Samuel) y Bloque 3 (Andrés): lectura pública
    PERFORM pg_temp.otorgar('SELECT', ARRAY[
        'estado', 'municipio', 'parroquia', 'categoria', 'hito', 'horario_hito', 'clasifica', 'evento',
        'punto_anclaje', 'hipervinculo_anclaje', 'experiencia', 'incluye_hito', 'incluye_servicio',
        'detalle_incluye_servicio',
        'ruta', 'fija', 'dinamica', 'preferencia_transporte_dinamica', 'clasifica_ruta', 'paso_ruta',
        'via', 'nodo', 'tramo', 'modo_permitido_tramo', 'accede_por', 'parada', 'equipamiento_parada',
        'cercana_a'], 'rol_consulta');

    -- Institución: administra territorio, hitos, red vial, paradas y rutas fijas
    PERFORM pg_temp.otorgar('INSERT, UPDATE, DELETE', ARRAY[
        'estado', 'municipio', 'parroquia', 'categoria', 'hito', 'horario_hito', 'clasifica', 'evento',
        'punto_anclaje', 'hipervinculo_anclaje',
        'ruta', 'fija', 'clasifica_ruta', 'paso_ruta',
        'via', 'nodo', 'tramo', 'modo_permitido_tramo', 'accede_por', 'parada', 'equipamiento_parada',
        'cercana_a'], 'rol_institucion');

    -- Visitante: sus rutas dinámicas (con sus categorías) y sus credenciales
    PERFORM pg_temp.otorgar('INSERT, UPDATE, DELETE', ARRAY[
        'ruta', 'dinamica', 'preferencia_transporte_dinamica', 'clasifica_ruta', 'paso_ruta'], 'rol_visitante');
    PERFORM pg_temp.otorgar('SELECT, INSERT, UPDATE', ARRAY[
        'credencial', 'detalle_reserva_servicio'], 'rol_visitante');

    -- Guía y comercio: experiencias promocionales y validación de credenciales
    PERFORM pg_temp.otorgar('INSERT, UPDATE, DELETE', ARRAY[
        'experiencia', 'incluye_hito', 'incluye_servicio', 'detalle_incluye_servicio'],
        'rol_guia, rol_comercio');
    PERFORM pg_temp.otorgar('SELECT, UPDATE', ARRAY['credencial'], 'rol_guia, rol_comercio');
    PERFORM pg_temp.otorgar('SELECT', ARRAY['detalle_reserva_servicio'], 'rol_guia, rol_comercio');

    -- Institución: credenciales afectadas por una incidencia (aviso FVA-02)
    PERFORM pg_temp.otorgar('SELECT', ARRAY['credencial'], 'rol_institucion');

    -- Bloque 3 (Andrés): vistas de desnivel y reportes
    PERFORM pg_temp.otorgar('SELECT', ARRAY['vw_desnivel_tramo'], 'rol_consulta');
    PERFORM pg_temp.otorgar('SELECT', ARRAY['vw_reporte_infraestructura'], 'rol_institucion');
    PERFORM pg_temp.otorgar('SELECT', ARRAY['vw_reporte_rendimiento_comercial'], 'rol_comercio, rol_institucion');
END;
$$;

-- Funciones de los otros bloques: las pueden ejecutar los actores con sesión.
-- Luego se le quitan a rol_consulta las de Héctor que no son para todos.
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA rutas TO rol_consulta;
REVOKE EXECUTE ON FUNCTION fn_login(VARCHAR, VARCHAR, VARCHAR, TEXT) FROM rol_consulta;
REVOKE EXECUTE ON PROCEDURE sp_cambiar_contrasena(INTEGER, TEXT, TEXT) FROM rol_consulta;
REVOKE EXECUTE ON PROCEDURE sp_dar_de_baja_visitante(INTEGER, TEXT) FROM rol_consulta;
REVOKE EXECUTE ON FUNCTION fn_incidencias_vencidas() FROM rol_consulta;
REVOKE EXECUTE ON FUNCTION fn_registrar_incidencia(TIMESTAMP, DATE, TEXT, VARCHAR, VARCHAR, VARCHAR,
        VARCHAR, VARCHAR, INTEGER, INTEGER, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) FROM rol_consulta;
REVOKE EXECUTE ON PROCEDURE sp_confirmar_incidencia(INTEGER, VARCHAR, VARCHAR, DATE),
                            sp_descartar_incidencia(INTEGER),
                            sp_registrar_prorroga(INTEGER, DATE, TEXT),
                            sp_cerrar_incidencia(INTEGER, VARCHAR) FROM rol_consulta;
REVOKE EXECUTE ON FUNCTION fn_credenciales_afectadas(INTEGER) FROM rol_consulta;
REVOKE EXECUTE ON FUNCTION fn_reporte_desempeno_guia(VARCHAR, VARCHAR, DATE) FROM rol_consulta;
REVOKE EXECUTE ON FUNCTION fn_hoja_de_ruta(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) FROM rol_consulta;

-- Reporte de Samuel REQ-REP-02 (I-11, 05 sección 11): lee recorrido, visitante y
-- accesibilidad_visitante, que la institución no puede leer. Como los reportes de Héctor,
-- corre con los permisos del dueño y solo devuelve totales, promedios, porcentajes y la
-- cantidad de visitantes por país (nunca documentos ni nombres). Solo para la institución
-- (rol_admin lo ejecuta por la sección 6).
ALTER FUNCTION fn_reporte_afluencia_seguridad(VARCHAR, VARCHAR, DATE, DATE)
    SECURITY DEFINER SET search_path = rutas, extensions;
REVOKE EXECUTE ON FUNCTION fn_reporte_afluencia_seguridad(VARCHAR, VARCHAR, DATE, DATE) FROM rol_consulta;
GRANT EXECUTE ON FUNCTION fn_reporte_afluencia_seguridad(VARCHAR, VARCHAR, DATE, DATE) TO rol_institucion;

GRANT USAGE ON ALL SEQUENCES IN SCHEMA rutas TO rol_anonimo, rol_consulta;
