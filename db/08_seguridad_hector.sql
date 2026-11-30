-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: seguridad lógica: roles, usuarios, privilegios de sistema y privilegios sobre objetos
-- =============================================

-- Los roles son globales del servidor: este script primero los elimina (DROP ROLE IF EXISTS) y luego los crea.
-- Roles previstos: rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin.
-- Usuario de la aplicación: app_rutas (LOGIN), miembro de los roles anteriores (la app hace SET LOCAL ROLE según el actor).
