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

-- RUTA nace en un municipio (relación origen) — tabla MUNICIPIO de Samuel
ALTER TABLE ruta ADD CONSTRAINT fk_ruta_municipio
    FOREIGN KEY (nombre_estado, nombre_municipio)
    REFERENCES municipio (nombre_estado, nombre_municipio);

-- DINAMICA la crea un visitante (relación crea) — tabla VISITANTE de Héctor
ALTER TABLE dinamica ADD CONSTRAINT fk_dinamica_visitante
    FOREIGN KEY (tipo_doc_creador, num_doc_creador)
    REFERENCES visitante (tipo_documento, num_documento);

-- CLASIFICA_RUTA usa el catálogo de categorías de los hitos — tabla CATEGORIA de Samuel
ALTER TABLE clasifica_ruta ADD CONSTRAINT fk_clasifica_ruta_categoria
    FOREIGN KEY (nombre_categoria)
    REFERENCES categoria (nombre_categoria);

-- PASO_RUTA puede pasar por un hito (relación pasa_por_hito) — tabla HITO de Samuel
ALTER TABLE paso_ruta ADD CONSTRAINT fk_paso_ruta_hito
    FOREIGN KEY (estado_hito, municipio_hito, parroquia_hito, nombre_hito)
    REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito);

-- ACCEDE_POR: acceso de un hito a la red de vías — tabla HITO de Samuel
ALTER TABLE accede_por ADD CONSTRAINT fk_accede_por_hito
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    ON DELETE CASCADE;

-- CERCANA_A: hitos cercanos a una parada — tabla HITO de Samuel
ALTER TABLE cercana_a ADD CONSTRAINT fk_cercana_a_hito
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
    ON DELETE CASCADE;

-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: FK de mis tablas hacia otros bloques
-- =============================================

