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
