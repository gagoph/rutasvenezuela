-- Llaves foráneas entre bloques (ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY).
-- Cada integrante agrega en su sección las FK de SUS tablas que apuntan a tablas de otro bloque.
SET search_path TO rutas;

-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: FK de mis tablas hacia otros bloques
-- =============================================

-- FK hacia tablas de Héctor (Bloque 1: guia, comercio, visitante)
ALTER TABLE experiencia ADD CONSTRAINT fk_experiencia_guia
    FOREIGN KEY (num_rtn_guia, cod_licencia_guia)
    REFERENCES guia (num_rtn, cod_licencia)
    ON UPDATE CASCADE;

ALTER TABLE incluye_servicio ADD CONSTRAINT fk_incluye_servicio_comercio
    FOREIGN KEY (rif_comercio)
    REFERENCES comercio (rif)
    ON UPDATE CASCADE;

ALTER TABLE credencial ADD CONSTRAINT fk_credencial_visitante
    FOREIGN KEY (tipo_documento, num_documento)
    REFERENCES visitante (tipo_documento, num_documento)
    ON UPDATE CASCADE;

ALTER TABLE detalle_reserva_servicio ADD CONSTRAINT fk_detalle_reserva_servicio_comercio
    FOREIGN KEY (rif_comercio)
    REFERENCES comercio (rif)
    ON UPDATE CASCADE;

    -- FK hacia tabla de Andrés (Bloque 3: ruta)
ALTER TABLE experiencia ADD CONSTRAINT fk_experiencia_ruta
    FOREIGN KEY (estado_ruta, municipio_ruta, nombre_ruta)
    REFERENCES ruta (nombre_estado, nombre_municipio, nombre_ruta)
    ON UPDATE CASCADE;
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

