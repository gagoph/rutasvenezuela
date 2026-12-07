-- Script de eliminación. Cada integrante borra sus propias tablas en su sección.
-- CASCADE elimina también las FK y vistas que dependen de cada tabla.

CREATE SCHEMA IF NOT EXISTS rutas;
SET search_path TO rutas;

-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: eliminación de tablas
-- =============================================
DROP TABLE IF EXISTS evaluacion CASCADE;
DROP TABLE IF EXISTS visita CASCADE;
DROP TABLE IF EXISTS recorrido CASCADE;
DROP TABLE IF EXISTS prorroga_incidencia CASCADE;
DROP TABLE IF EXISTS incidencia CASCADE;
DROP TABLE IF EXISTS institucion CASCADE;
DROP TABLE IF EXISTS horario_comercio CASCADE;
DROP TABLE IF EXISTS comercio CASCADE;
DROP TABLE IF EXISTS adscrito CASCADE;
DROP TABLE IF EXISTS idioma_guia CASCADE;
DROP TABLE IF EXISTS especialidad_guia CASCADE;
DROP TABLE IF EXISTS guia CASCADE;
DROP TABLE IF EXISTS accesibilidad_visitante CASCADE;
DROP TABLE IF EXISTS visitante CASCADE;
DROP TABLE IF EXISTS usuario CASCADE;

-- =============================================
-- Autor: Andrés Castellanos (C.I. 30.990.283)
-- Bloque 3: Rutas, Topología Vial y Transporte
-- Contenido: eliminación de tablas
-- =============================================
DROP TABLE IF EXISTS cercana_a CASCADE;
DROP TABLE IF EXISTS equipamiento_parada CASCADE;
DROP TABLE IF EXISTS parada CASCADE;
DROP TABLE IF EXISTS accede_por CASCADE;
DROP TABLE IF EXISTS modo_permitido_tramo CASCADE;
DROP TABLE IF EXISTS tramo CASCADE;
DROP TABLE IF EXISTS nodo CASCADE;
DROP TABLE IF EXISTS via CASCADE;
DROP TABLE IF EXISTS paso_ruta CASCADE;
DROP TABLE IF EXISTS clasifica_ruta CASCADE;
DROP TABLE IF EXISTS preferencia_transporte_dinamica CASCADE;
DROP TABLE IF EXISTS dinamica CASCADE;
DROP TABLE IF EXISTS fija CASCADE;
DROP TABLE IF EXISTS ruta CASCADE;

-- Vistas, funciones y procedimientos del bloque 3 (las vistas ya caen con las tablas; se listan por claridad)
DROP VIEW IF EXISTS vw_reporte_rendimiento_comercial;
DROP VIEW IF EXISTS vw_reporte_infraestructura;
DROP VIEW IF EXISTS vw_desnivel_tramo;
DROP PROCEDURE IF EXISTS sp_mover_paso;
DROP FUNCTION IF EXISTS fn_agenda_cultural;
DROP FUNCTION IF EXISTS fn_recomendar_rutas;
DROP FUNCTION IF EXISTS fn_paradas_en_ruta;
DROP FUNCTION IF EXISTS fn_servicios_en_ruta;
DROP FUNCTION IF EXISTS fn_hito_disponible;
DROP FUNCTION IF EXISTS fn_dia_semana;
DROP FUNCTION IF EXISTS fn_verificar_nodo_usado CASCADE;
DROP FUNCTION IF EXISTS fn_trg_nodo_en_tramo CASCADE;
DROP FUNCTION IF EXISTS fn_trg_ruta_minimo_pasos CASCADE;
DROP FUNCTION IF EXISTS fn_trg_ruta_fija_o_dinamica CASCADE;
DROP FUNCTION IF EXISTS fn_trg_dinamica_minimo_preferencia CASCADE;
DROP FUNCTION IF EXISTS fn_trg_tramo_minimo_modo CASCADE;
DROP FUNCTION IF EXISTS fn_trg_via_minimo_tramo CASCADE;
DROP FUNCTION IF EXISTS fn_trg_hito_con_acceso CASCADE;
DROP FUNCTION IF EXISTS fn_trg_paso_ruta_origen CASCADE;
DROP FUNCTION IF EXISTS fn_trg_paso_ruta_sin_huecos CASCADE;
DROP FUNCTION IF EXISTS fn_trg_tramo_longitud CASCADE;
DROP FUNCTION IF EXISTS fn_trg_distancia_en_tramo CASCADE;
DROP FUNCTION IF EXISTS fn_trg_tramo_cierre_paradas CASCADE;
DROP FUNCTION IF EXISTS fn_trg_parada_tramo_cerrado CASCADE;
DROP FUNCTION IF EXISTS fn_trg_tramo_correlativo CASCADE;

-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: eliminación de tablas
-- =============================================
DROP TABLE IF EXISTS detalle_reserva_servicio CASCADE;
DROP TABLE IF EXISTS credencial CASCADE;
DROP TABLE IF EXISTS detalle_incluye_servicio CASCADE;
DROP TABLE IF EXISTS incluye_servicio CASCADE;
DROP TABLE IF EXISTS incluye_hito CASCADE;
DROP TABLE IF EXISTS experiencia CASCADE;
DROP TABLE IF EXISTS hipervinculo_anclaje CASCADE;
DROP TABLE IF EXISTS punto_anclaje CASCADE;
DROP TABLE IF EXISTS evento CASCADE;
DROP TABLE IF EXISTS clasifica CASCADE;
DROP TABLE IF EXISTS horario_hito CASCADE;
DROP TABLE IF EXISTS hito CASCADE;
DROP TABLE IF EXISTS categoria CASCADE;
DROP TABLE IF EXISTS parroquia CASCADE;
DROP TABLE IF EXISTS municipio CASCADE;
DROP TABLE IF EXISTS estado CASCADE;

-- Al final, el esquema vacío se recrea para empezar limpio.
DROP SCHEMA IF EXISTS rutas CASCADE;
CREATE SCHEMA rutas;
