-- Llaves foráneas entre bloques (ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY).
-- Cada integrante agrega en su sección las FK de SUS tablas que apuntan a tablas de otro bloque.
SET search_path TO rutas;

-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: FK de mis tablas hacia otros bloques
-- =============================================

-- =============================================
-- Autor: Andrés Castellanos (C.I. 30.990.283)
-- Bloque 3: Rutas, Topología Vial y Transporte
-- Contenido: FK de mis tablas hacia otros bloques
-- =============================================

-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: FK de mis tablas hacia otros bloques
-- =============================================

-- Todas con ON UPDATE CASCADE: si se renombra una ruta o un hito, o cambia la clave
-- de un tramo, mis tablas se actualizan solas.

-- ADSCRITO → RUTA (Andrés). Interrelación M:N: si se borra la ruta, se borra la adscripción.
ALTER TABLE adscrito ADD CONSTRAINT fk_adscrito_ruta
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_ruta)
    REFERENCES ruta (nombre_estado, nombre_municipio, nombre_ruta)
    ON UPDATE CASCADE ON DELETE CASCADE;

-- COMERCIO → TRAMO (Andrés). localizado_en (1,1): no se puede borrar un tramo con comercios.
ALTER TABLE comercio ADD CONSTRAINT fk_comercio_tramo
    FOREIGN KEY (cod_via, num_tramo)
    REFERENCES tramo (cod_via, num_tramo)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- INCIDENCIA → HITO (Samuel) e INCIDENCIA → TRAMO (Andrés). Admiten NULL: la incidencia
-- afecta a un hito o a un tramo (R19). RESTRICT protege el historial de incidencias.
ALTER TABLE incidencia ADD CONSTRAINT fk_incidencia_hito
    FOREIGN KEY (estado_hito, municipio_hito, parroquia_hito, nombre_hito)
    REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE incidencia ADD CONSTRAINT fk_incidencia_tramo
    FOREIGN KEY (cod_via, num_tramo)
    REFERENCES tramo (cod_via, num_tramo)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- RECORRIDO → RUTA (Andrés). RESTRICT protege el historial de recorridos.
ALTER TABLE recorrido ADD CONSTRAINT fk_recorrido_ruta
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_ruta)
    REFERENCES ruta (nombre_estado, nombre_municipio, nombre_ruta)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- VISITA → HITO (Samuel). RESTRICT protege el historial de visitas.
ALTER TABLE visita ADD CONSTRAINT fk_visita_hito
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    ON UPDATE CASCADE ON DELETE RESTRICT;
