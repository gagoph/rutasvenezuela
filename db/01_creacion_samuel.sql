-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: creación de tablas, llaves primarias, únicas, CHECK y FK dentro del bloque
-- =============================================
SET search_path TO rutas;

-- ---------------------------------------------
-- Relación 16: ESTADO
-- ---------------------------------------------
CREATE TABLE estado (
    nombre_estado  VARCHAR(100) NOT NULL,
    CONSTRAINT pk_estado PRIMARY KEY (nombre_estado)
);

-- ---------------------------------------------
-- Relación 17: MUNICIPIO
-- ---------------------------------------------
CREATE TABLE municipio (
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    CONSTRAINT pk_municipio PRIMARY KEY (nombre_estado, nombre_municipio),
    CONSTRAINT fk_municipio_estado FOREIGN KEY (nombre_estado)
        REFERENCES estado (nombre_estado)
        ON UPDATE CASCADE
);

-- ---------------------------------------------
-- Relación 18: PARROQUIA
-- ---------------------------------------------
CREATE TABLE parroquia (
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    CONSTRAINT pk_parroquia PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia),
    CONSTRAINT fk_parroquia_municipio FOREIGN KEY (nombre_estado, nombre_municipio)
        REFERENCES municipio (nombre_estado, nombre_municipio)
        ON UPDATE CASCADE
);

-- ---------------------------------------------
-- Relación 19: CATEGORIA
-- ---------------------------------------------
CREATE TABLE categoria (
    nombre_categoria  VARCHAR(60)  NOT NULL,
    descripcion       VARCHAR(300),
    CONSTRAINT pk_categoria PRIMARY KEY (nombre_categoria)
);

-- ---------------------------------------------
-- Relación 20: HITO
-- ---------------------------------------------
CREATE TABLE hito (
    nombre_estado         VARCHAR(100)  NOT NULL,
    nombre_municipio      VARCHAR(100)  NOT NULL,
    nombre_parroquia      VARCHAR(100)  NOT NULL,
    nombre_hito           VARCHAR(100)  NOT NULL,
    estado_operativo      VARCHAR(30)   NOT NULL,
    libre_acceso          BOOLEAN       NOT NULL,
    latitud               NUMERIC(9,6)  NOT NULL,
    longitud              NUMERIC(9,6)  NOT NULL,
    elevacion             NUMERIC(8,2)  NOT NULL,
    altura_en_estructura  NUMERIC(6,2),
    CONSTRAINT pk_hito PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito),
    CONSTRAINT fk_hito_parroquia FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia)
        REFERENCES parroquia (nombre_estado, nombre_municipio, nombre_parroquia)
        ON UPDATE CASCADE,
    -- Restricción 33
    CONSTRAINT ck_hito_estado_operativo
        CHECK (estado_operativo IN ('disponible', 'en restauración', 'clausurado temporalmente', 'cerrado permanentemente')),
    -- Restricción 37
    CONSTRAINT ck_hito_latitud  CHECK (latitud BETWEEN -90 AND 90),
    CONSTRAINT ck_hito_longitud CHECK (longitud BETWEEN -180 AND 180),
    -- Restricción 38
    CONSTRAINT ck_hito_altura_en_estructura
        CHECK (altura_en_estructura IS NULL OR altura_en_estructura >= 0)
);

-- ---------------------------------------------
-- Relación 21: HORARIO_HITO
-- ---------------------------------------------
CREATE TABLE horario_hito (
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    nombre_hito       VARCHAR(100) NOT NULL,
    dia_semana        VARCHAR(10)  NOT NULL,
    hora_apertura     TIME         NOT NULL,
    hora_cierre       TIME         NOT NULL,
    CONSTRAINT pk_horario_hito
        PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura),
    CONSTRAINT fk_horario_hito_hito
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE ON DELETE CASCADE,
    -- Restricción 34
    CONSTRAINT ck_horario_hito_dia_semana
        CHECK (dia_semana IN ('lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo')),
    -- Restricción 35
    CONSTRAINT ck_horario_hito_horas CHECK (hora_apertura < hora_cierre)
);

-- ---------------------------------------------
-- Relación 22: CLASIFICA
-- ---------------------------------------------
CREATE TABLE clasifica (
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    nombre_hito       VARCHAR(100) NOT NULL,
    nombre_categoria  VARCHAR(60)  NOT NULL,
    CONSTRAINT pk_clasifica
        PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, nombre_categoria),
    CONSTRAINT fk_clasifica_hito
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_clasifica_categoria
        FOREIGN KEY (nombre_categoria)
        REFERENCES categoria (nombre_categoria)
        ON UPDATE CASCADE
);

-- ---------------------------------------------
-- Relación 23: EVENTO
-- ---------------------------------------------
CREATE TABLE evento (
    nombre_estado      VARCHAR(100) NOT NULL,
    nombre_municipio   VARCHAR(100) NOT NULL,
    nombre_parroquia   VARCHAR(100) NOT NULL,
    nombre_hito        VARCHAR(100) NOT NULL,
    nombre_evento      VARCHAR(120) NOT NULL,
    fecha_hora_inicio  TIMESTAMP    NOT NULL,
    fecha_hora_fin     TIMESTAMP    NOT NULL,
    descripcion        TEXT,
    CONSTRAINT pk_evento
        PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, nombre_evento, fecha_hora_inicio),
    CONSTRAINT fk_evento_hito
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE ON DELETE CASCADE,
    -- Restricción 36
    CONSTRAINT ck_evento_fechas CHECK (fecha_hora_inicio < fecha_hora_fin)
);

-- ---------------------------------------------
-- Relación 24: PUNTO_ANCLAJE
-- ---------------------------------------------
CREATE TABLE punto_anclaje (
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    nombre_hito       VARCHAR(100) NOT NULL,
    num_anclaje       INTEGER      NOT NULL,
    id_recurso_3d     VARCHAR(80)  NOT NULL,
    latitud           NUMERIC(9,6) NOT NULL,
    longitud          NUMERIC(9,6) NOT NULL,
    altitud_suelo     NUMERIC(6,2) NOT NULL,
    azimut            NUMERIC(6,2) NOT NULL,
    inclinacion       NUMERIC(5,2) NOT NULL,
    rotacion          NUMERIC(6,2) NOT NULL,
    radio_activacion  NUMERIC(7,2) NOT NULL,
    escala            NUMERIC(6,3) NOT NULL,
    CONSTRAINT pk_punto_anclaje
        PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje),
    CONSTRAINT fk_punto_anclaje_hito
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT ck_punto_anclaje_num       CHECK (num_anclaje >= 1),
    CONSTRAINT ck_punto_anclaje_latitud   CHECK (latitud BETWEEN -90 AND 90),
    CONSTRAINT ck_punto_anclaje_longitud  CHECK (longitud BETWEEN -180 AND 180),
    CONSTRAINT ck_punto_anclaje_orientacion
        CHECK (azimut >= 0 AND azimut < 360
           AND inclinacion BETWEEN -90 AND 90
           AND rotacion > -180 AND rotacion <= 180),
    CONSTRAINT ck_punto_anclaje_radio_escala
        CHECK (radio_activacion > 0 AND escala > 0)
);

-- ---------------------------------------------
-- Relación 25: HIPERVINCULO_ANCLAJE
-- ---------------------------------------------
CREATE TABLE hipervinculo_anclaje (
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    nombre_hito       VARCHAR(100) NOT NULL,
    num_anclaje       INTEGER      NOT NULL,
    hipervinculo      VARCHAR(255) NOT NULL,
    CONSTRAINT pk_hipervinculo_anclaje
        PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje, hipervinculo),
    CONSTRAINT fk_hipervinculo_anclaje_punto_anclaje
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje)
        REFERENCES punto_anclaje (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje)
        ON UPDATE CASCADE ON DELETE CASCADE,
    -- Restricción 46
    CONSTRAINT ck_hipervinculo_anclaje_url
        CHECK (hipervinculo ~ '^https?://.+')
);

-- ---------------------------------------------
-- Relación 26: EXPERIENCIA
-- FK hacia COMERCIO (rif_promotor), GUIA y RUTA van en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE experiencia (
    titulo                VARCHAR(120)  NOT NULL,
    fecha_activacion      DATE          NOT NULL,
    descripcion           TEXT          NOT NULL,
    precio_total          NUMERIC(10,2) NOT NULL,
    porcentaje_descuento  NUMERIC(5,2)  NOT NULL DEFAULT 0,
    cupo_minimo           INTEGER       NOT NULL,
    cupo_maximo           INTEGER       NOT NULL,
    fecha_vencimiento     DATE          NOT NULL,
    codigo_promocional    VARCHAR(40),
    -- promueve (1,1) -> COMERCIO
    rif_promotor          VARCHAR(15)   NOT NULL,
    -- dirige (1,1) -> GUIA
    num_rtn_guia          VARCHAR(20)   NOT NULL,
    cod_licencia_guia     VARCHAR(20)   NOT NULL,
    -- transcurre_en (1,1) -> RUTA
    estado_ruta           VARCHAR(100)  NOT NULL,
    municipio_ruta        VARCHAR(100)  NOT NULL,
    nombre_ruta           VARCHAR(120)  NOT NULL,
    CONSTRAINT pk_experiencia PRIMARY KEY (titulo, fecha_activacion),
    -- Restricción 48: clave alterna (admite NULL)
    CONSTRAINT uq_experiencia_codigo_promocional UNIQUE (codigo_promocional),
    -- Restricción 49: vigencia válida
    CONSTRAINT ck_experiencia_fechas CHECK (fecha_activacion < fecha_vencimiento),
    -- Restricción 42/43: precio y descuento
    CONSTRAINT ck_experiencia_precio    CHECK (precio_total >= 0),
    CONSTRAINT ck_experiencia_descuento CHECK (porcentaje_descuento >= 0 AND porcentaje_descuento <= 100),
    -- Restricción 47: 1 <= cupo_minimo <= cupo_maximo
    CONSTRAINT ck_experiencia_cupos     CHECK (cupo_minimo >= 1 AND cupo_minimo <= cupo_maximo)
);

-- ---------------------------------------------
-- Relación 27: INCLUYE_HITO
-- ---------------------------------------------
CREATE TABLE incluye_hito (
    titulo            VARCHAR(120) NOT NULL,
    fecha_activacion  DATE         NOT NULL,
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    nombre_hito       VARCHAR(100) NOT NULL,
    CONSTRAINT pk_incluye_hito
        PRIMARY KEY (titulo, fecha_activacion, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito),
    CONSTRAINT fk_incluye_hito_experiencia
        FOREIGN KEY (titulo, fecha_activacion)
        REFERENCES experiencia (titulo, fecha_activacion)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_incluye_hito_hito
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE
);

-- ---------------------------------------------
-- Relación 28: INCLUYE_SERVICIO
-- FK hacia COMERCIO va en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE incluye_servicio (
    titulo            VARCHAR(120) NOT NULL,
    fecha_activacion  DATE         NOT NULL,
    rif_comercio      VARCHAR(15)  NOT NULL,
    CONSTRAINT pk_incluye_servicio PRIMARY KEY (titulo, fecha_activacion, rif_comercio),
    CONSTRAINT fk_incluye_servicio_experiencia
        FOREIGN KEY (titulo, fecha_activacion)
        REFERENCES experiencia (titulo, fecha_activacion)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------
-- Relación 29: DETALLE_INCLUYE_SERVICIO
-- ---------------------------------------------
CREATE TABLE detalle_incluye_servicio (
    titulo            VARCHAR(120) NOT NULL,
    fecha_activacion  DATE         NOT NULL,
    rif_comercio      VARCHAR(15)  NOT NULL,
    detalle           VARCHAR(255) NOT NULL,
    CONSTRAINT pk_detalle_incluye_servicio
        PRIMARY KEY (titulo, fecha_activacion, rif_comercio, detalle),
    CONSTRAINT fk_detalle_incluye_servicio_incluye_servicio
        FOREIGN KEY (titulo, fecha_activacion, rif_comercio)
        REFERENCES incluye_servicio (titulo, fecha_activacion, rif_comercio)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------
-- Relación 30: CREDENCIAL
-- FK hacia VISITANTE, COMERCIO (servicio y validador) y GUIA (validador) van en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE credencial (
    cod_verificacion        VARCHAR(40)   NOT NULL,
    fecha_hora_programada   TIMESTAMP     NOT NULL,
    fecha_hora_canje        TIMESTAMP,
    cantidad_beneficiarios  INTEGER       NOT NULL DEFAULT 1,
    monto_abonado           NUMERIC(10,2) NOT NULL DEFAULT 0,
    estado                  VARCHAR(15)   NOT NULL,
    -- adquiere (1,1) -> VISITANTE
    tipo_doc_adq            VARCHAR(10)   NOT NULL,
    num_doc_adq             VARCHAR(20)   NOT NULL,
    -- reserva_hito (0,1) -> HITO
    estado_hito             VARCHAR(100),
    municipio_hito          VARCHAR(100),
    parroquia_hito          VARCHAR(100),
    nombre_hito             VARCHAR(100),
    -- reserva_servicio (0,1) -> COMERCIO
    rif_servicio            VARCHAR(15),
    -- reserva_experiencia (0,1) -> EXPERIENCIA
    titulo_exp              VARCHAR(120),
    fecha_act_exp           DATE,
    -- valida_comercio (0,1) -> COMERCIO
    rif_validador           VARCHAR(15),
    -- valida_guia (0,1) -> GUIA
    rtn_validador           VARCHAR(20),
    licencia_validador      VARCHAR(20),
    CONSTRAINT pk_credencial PRIMARY KEY (cod_verificacion),
    CONSTRAINT fk_credencial_hito
        FOREIGN KEY (estado_hito, municipio_hito, parroquia_hito, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE,
    CONSTRAINT fk_credencial_experiencia
        FOREIGN KEY (titulo_exp, fecha_act_exp)
        REFERENCES experiencia (titulo, fecha_activacion)
        ON UPDATE CASCADE,
    -- Restricción 39: estado de la credencial
    CONSTRAINT ck_credencial_estado
        CHECK (estado IN ('emitido', 'canjeado', 'cancelado', 'vencido')),
    -- Restricción 41: monto abonado no negativo
    CONSTRAINT ck_credencial_monto_abonado CHECK (monto_abonado >= 0),
    -- Cantidad de beneficiarios positiva
    CONSTRAINT ck_credencial_beneficiarios CHECK (cantidad_beneficiarios >= 1),
    -- Restricción 52: reserva exactamente un hito, un servicio o una experiencia
    CONSTRAINT ck_credencial_objetivo CHECK (
        (estado_hito IS NOT NULL AND municipio_hito IS NOT NULL
         AND parroquia_hito IS NOT NULL AND nombre_hito IS NOT NULL
         AND rif_servicio IS NULL AND titulo_exp IS NULL AND fecha_act_exp IS NULL)
        OR
        (estado_hito IS NULL AND municipio_hito IS NULL
         AND parroquia_hito IS NULL AND nombre_hito IS NULL
         AND rif_servicio IS NOT NULL AND titulo_exp IS NULL AND fecha_act_exp IS NULL)
        OR
        (estado_hito IS NULL AND municipio_hito IS NULL
         AND parroquia_hito IS NULL AND nombre_hito IS NULL
         AND rif_servicio IS NULL AND titulo_exp IS NOT NULL AND fecha_act_exp IS NOT NULL)
    ),
    -- Restricción 53: canjeada si y solo si tiene fecha_hora_canje y la valida exactamente un comercio o un guía
    CONSTRAINT ck_credencial_canje_y_validador CHECK (
        (estado = 'canjeado' AND fecha_hora_canje IS NOT NULL AND (
            (rif_validador IS NOT NULL AND rtn_validador IS NULL AND licencia_validador IS NULL)
            OR
            (rif_validador IS NULL AND rtn_validador IS NOT NULL AND licencia_validador IS NOT NULL)
        ))
        OR
        (estado <> 'canjeado' AND fecha_hora_canje IS NULL
         AND rif_validador IS NULL AND rtn_validador IS NULL AND licencia_validador IS NULL)
    ),
    -- Restricción 55: se canjea en la fecha programada
    CONSTRAINT ck_credencial_fecha_canje CHECK (
        fecha_hora_canje IS NULL
        OR CAST(fecha_hora_canje AS DATE) = CAST(fecha_hora_programada AS DATE)
    )
);

-- ---------------------------------------------
-- Relación 31: DETALLE_RESERVA_SERVICIO
-- ---------------------------------------------
CREATE TABLE detalle_reserva_servicio (
    cod_verificacion  VARCHAR(40)  NOT NULL,
    detalle           VARCHAR(255) NOT NULL,
    CONSTRAINT pk_detalle_reserva_servicio PRIMARY KEY (cod_verificacion, detalle),
    CONSTRAINT fk_detalle_reserva_servicio_credencial
        FOREIGN KEY (cod_verificacion)
        REFERENCES credencial (cod_verificacion)
        ON UPDATE CASCADE ON DELETE CASCADE
);