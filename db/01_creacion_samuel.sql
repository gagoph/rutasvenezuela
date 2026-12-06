-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: creación de tablas, llaves primarias, únicas, CHECK y FK dentro del bloque
-- =============================================
SET search_path TO rutas;
-- ---------------------------------------------
-- Relación 1: ESTADO
-- ---------------------------------------------
CREATE TABLE estado (
    nombre_estado  VARCHAR(100) NOT NULL,
    CONSTRAINT pk_estado PRIMARY KEY (nombre_estado)
);

-- ---------------------------------------------
-- Relación 2: MUNICIPIO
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
-- Relación 3: PARROQUIA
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
-- Relación 4: CATEGORIA
-- ---------------------------------------------
CREATE TABLE categoria (
    nombre_categoria  VARCHAR(60)  NOT NULL,
    descripcion       VARCHAR(300),
    CONSTRAINT pk_categoria PRIMARY KEY (nombre_categoria)
);

-- ---------------------------------------------
-- Relación 5: HITO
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
    -- Restricción 33: estado operativo permitido
    CONSTRAINT ck_hito_estado_operativo
        CHECK (estado_operativo IN ('disponible', 'en restauración', 'clausurado temporalmente', 'cerrado permanentemente')),
    -- Restricción 37: coordenadas geográficas válidas
    CONSTRAINT ck_hito_latitud  CHECK (latitud BETWEEN -90 AND 90),
    CONSTRAINT ck_hito_longitud CHECK (longitud BETWEEN -180 AND 180),
    -- Restricción 38: altura en estructura no negativa cuando aplica
    CONSTRAINT ck_hito_altura_en_estructura
        CHECK (altura_en_estructura IS NULL OR altura_en_estructura >= 0)
);

-- ---------------------------------------------
-- Relación 6: HORARIO_HITO
-- (Regla XOR con libre_acceso y no solapamiento van por trigger en 05_logica_samuel.sql)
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
    -- Restricción 34: día de la semana válido
    CONSTRAINT ck_horario_hito_dia_semana
        CHECK (dia_semana IN ('lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo')),
    -- Restricción 35: apertura anterior al cierre
    CONSTRAINT ck_horario_hito_horas CHECK (hora_apertura < hora_cierre)
);

-- ---------------------------------------------
-- Relación 7: CLASIFICA
-- Interrelación M:N entre HITO y CATEGORIA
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
-- Relación 8: EVENTO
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
    -- Restricción 36: inicio anterior al fin
    CONSTRAINT ck_evento_fechas CHECK (fecha_hora_inicio < fecha_hora_fin)
);

-- ---------------------------------------------
-- Relación 9: PUNTO_ANCLAJE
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
    -- Restricción 39: correlativo positivo y coordenadas válidas
    CONSTRAINT ck_punto_anclaje_num       CHECK (num_anclaje >= 1),
    CONSTRAINT ck_punto_anclaje_latitud   CHECK (latitud BETWEEN -90 AND 90),
    CONSTRAINT ck_punto_anclaje_longitud  CHECK (longitud BETWEEN -180 AND 180),
    -- Restricción 40: orientación 3D en rangos válidos
    CONSTRAINT ck_punto_anclaje_orientacion
        CHECK (azimut >= 0 AND azimut < 360
           AND inclinacion BETWEEN -90 AND 90
           AND rotacion > -180 AND rotacion <= 180),
    -- Restricción 41: radio de activación y escala positivos
    CONSTRAINT ck_punto_anclaje_radio_escala
        CHECK (radio_activacion > 0 AND escala > 0)
);

-- ---------------------------------------------
-- Relación 10: HIPERVINCULO_ANCLAJE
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
    -- Restricción 46: formato URL válido
    CONSTRAINT ck_hipervinculo_anclaje_url
        CHECK (hipervinculo ~ '^https?://.+')
);

-- ---------------------------------------------
-- Relación 11: EXPERIENCIA
-- FK hacia RUTA (Andrés) y GUIA (Héctor) van en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE experiencia (
    cod_experiencia     INTEGER GENERATED BY DEFAULT AS IDENTITY,
    nombre              VARCHAR(120)  NOT NULL,
    descripcion         TEXT          NOT NULL,
    precio              NUMERIC(10,2) NOT NULL,
    descuento           NUMERIC(5,2)  NOT NULL DEFAULT 0,
    cupo_maximo         INTEGER       NOT NULL,
    fecha_activacion    DATE          NOT NULL,
    fecha_vencimiento   DATE          NOT NULL,
    estado              VARCHAR(15)   NOT NULL,
    -- ruta asociada (opcional o según modelo; FK en 04_fk_entre_bloques.sql)
    estado_ruta         VARCHAR(100),
    municipio_ruta      VARCHAR(100),
    nombre_ruta         VARCHAR(120),
    -- guía asignado (opcional; FK en 04_fk_entre_bloques.sql)
    num_rtn_guia        VARCHAR(20),
    cod_licencia_guia   VARCHAR(20),
    CONSTRAINT pk_experiencia PRIMARY KEY (cod_experiencia),
    -- Restricción 47: vigencia válida
    CONSTRAINT ck_experiencia_fechas CHECK (fecha_activacion < fecha_vencimiento),
    -- Restricción 48: precio, descuento y cupo en rangos válidos
    CONSTRAINT ck_experiencia_precio    CHECK (precio >= 0),
    CONSTRAINT ck_experiencia_descuento CHECK (descuento >= 0 AND descuento <= 100),
    CONSTRAINT ck_experiencia_cupo      CHECK (cupo_maximo > 0),
    -- Restricción 49: estado permitido
    CONSTRAINT ck_experiencia_estado
        CHECK (estado IN ('activa', 'inactiva', 'vencida', 'agotada')),
    -- Restricción 50: referencia a ruta completa o toda NULL
    CONSTRAINT ck_experiencia_ruta_completa CHECK (
        (estado_ruta IS NULL AND municipio_ruta IS NULL AND nombre_ruta IS NULL)
        OR
        (estado_ruta IS NOT NULL AND municipio_ruta IS NOT NULL AND nombre_ruta IS NOT NULL)
    ),
    -- Restricción 51: referencia a guía completa o toda NULL
    CONSTRAINT ck_experiencia_guia_completa CHECK (
        (num_rtn_guia IS NULL) = (cod_licencia_guia IS NULL)
    )
);

-- ---------------------------------------------
-- Relación 12: INCLUYE_HITO
-- Interrelación M:N entre EXPERIENCIA y HITO
-- ---------------------------------------------
CREATE TABLE incluye_hito (
    cod_experiencia   INTEGER      NOT NULL,
    nombre_estado     VARCHAR(100) NOT NULL,
    nombre_municipio  VARCHAR(100) NOT NULL,
    nombre_parroquia  VARCHAR(100) NOT NULL,
    nombre_hito       VARCHAR(100) NOT NULL,
    CONSTRAINT pk_incluye_hito
        PRIMARY KEY (cod_experiencia, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito),
    CONSTRAINT fk_incluye_hito_experiencia
        FOREIGN KEY (cod_experiencia)
        REFERENCES experiencia (cod_experiencia)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_incluye_hito_hito
        FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE
);

-- ---------------------------------------------
-- Relación 13: INCLUYE_SERVICIO
-- Interrelación entre EXPERIENCIA y COMERCIO
-- FK hacia COMERCIO (Héctor) va en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE incluye_servicio (
    cod_experiencia  INTEGER     NOT NULL,
    rif_comercio     VARCHAR(15) NOT NULL,
    CONSTRAINT pk_incluye_servicio PRIMARY KEY (cod_experiencia, rif_comercio),
    CONSTRAINT fk_incluye_servicio_experiencia
        FOREIGN KEY (cod_experiencia)
        REFERENCES experiencia (cod_experiencia)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------
-- Relación 14: DETALLE_INCLUYE_SERVICIO
-- Detalle de beneficios/servicios ofrecidos por un comercio en una experiencia
-- ---------------------------------------------
CREATE TABLE detalle_incluye_servicio (
    cod_experiencia     INTEGER      NOT NULL,
    rif_comercio        VARCHAR(15)  NOT NULL,
    num_detalle         INTEGER      NOT NULL,
    descripcion         VARCHAR(255) NOT NULL,
    cantidad_incluida   INTEGER      NOT NULL DEFAULT 1,
    CONSTRAINT pk_detalle_incluye_servicio
        PRIMARY KEY (cod_experiencia, rif_comercio, num_detalle),
    CONSTRAINT fk_detalle_incluye_servicio_incluye_servicio
        FOREIGN KEY (cod_experiencia, rif_comercio)
        REFERENCES incluye_servicio (cod_experiencia, rif_comercio)
        ON UPDATE CASCADE ON DELETE CASCADE,
    -- Restricción 52: correlativo y cantidad positivos
    CONSTRAINT ck_detalle_incluye_servicio_num      CHECK (num_detalle >= 1),
    CONSTRAINT ck_detalle_incluye_servicio_cantidad CHECK (cantidad_incluida >= 1)
);

-- ---------------------------------------------
-- Relación 15: CREDENCIAL
-- FK hacia VISITANTE (Héctor) va en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE credencial (
    cod_credencial    VARCHAR(40)  NOT NULL,
    fecha_emision     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_vencimiento TIMESTAMP    NOT NULL,
    fecha_canje       TIMESTAMP,
    estado            VARCHAR(15)  NOT NULL,
    cantidad_personas INTEGER      NOT NULL DEFAULT 1,
    -- titular (VISITANTE; FK en 04_fk_entre_bloques.sql)
    tipo_documento    VARCHAR(10)  NOT NULL,
    num_documento     VARCHAR(20)  NOT NULL,
    -- experiencia asociada (opcional si es pase individual a un hito)
    cod_experiencia   INTEGER,
    -- hito asociado (opcional si es pase de experiencia)
    estado_hito       VARCHAR(100),
    municipio_hito    VARCHAR(100),
    parroquia_hito    VARCHAR(100),
    nombre_hito       VARCHAR(100),
    CONSTRAINT pk_credencial PRIMARY KEY (cod_credencial),
    CONSTRAINT fk_credencial_experiencia
        FOREIGN KEY (cod_experiencia)
        REFERENCES experiencia (cod_experiencia)
        ON UPDATE CASCADE,
    CONSTRAINT fk_credencial_hito
        FOREIGN KEY (estado_hito, municipio_hito, parroquia_hito, nombre_hito)
        REFERENCES hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE,
    -- Restricción 55: estado de credencial permitido
    CONSTRAINT ck_credencial_estado
        CHECK (estado IN ('emitida', 'canjeada', 'vencida', 'cancelada')),
    -- Restricción 56: coherencia temporal de emisión, vencimiento y canje
    CONSTRAINT ck_credencial_fechas
        CHECK (fecha_emision < fecha_vencimiento),
    CONSTRAINT ck_credencial_fecha_canje
        CHECK (fecha_canje IS NULL OR (fecha_canje >= fecha_emision AND fecha_canje <= fecha_vencimiento)),
    -- Restricción 57: canjeada si y solo si tiene fecha_canje
    CONSTRAINT ck_credencial_canje_estado
        CHECK ((estado = 'canjeada') = (fecha_canje IS NOT NULL)),
    -- Restricción 58: cantidad de personas positiva
    CONSTRAINT ck_credencial_personas CHECK (cantidad_personas >= 1),
    -- Restricción 59: referencia a hito completa o toda NULL, y asociada a experiencia o hito
    CONSTRAINT ck_credencial_objetivo CHECK (
        (cod_experiencia IS NOT NULL
         AND estado_hito IS NULL AND municipio_hito IS NULL AND parroquia_hito IS NULL AND nombre_hito IS NULL)
        OR
        (cod_experiencia IS NULL
         AND estado_hito IS NOT NULL AND municipio_hito IS NOT NULL AND parroquia_hito IS NOT NULL AND nombre_hito IS NOT NULL)
    )
);

-- ---------------------------------------------
-- Relación 16: DETALLE_RESERVA_SERVICIO
-- Reserva específica de servicios comerciales vinculados a una credencial
-- FK hacia COMERCIO (Héctor) va en 04_fk_entre_bloques.sql
-- ---------------------------------------------
CREATE TABLE detalle_reserva_servicio (
    cod_credencial   VARCHAR(40) NOT NULL,
    rif_comercio     VARCHAR(15) NOT NULL,
    num_reserva      INTEGER     NOT NULL,
    fecha_reserva    TIMESTAMP   NOT NULL,
    estado_reserva   VARCHAR(15) NOT NULL,
    CONSTRAINT pk_detalle_reserva_servicio
        PRIMARY KEY (cod_credencial, rif_comercio, num_reserva),
    CONSTRAINT fk_detalle_reserva_servicio_credencial
        FOREIGN KEY (cod_credencial)
        REFERENCES credencial (cod_credencial)
        ON UPDATE CASCADE ON DELETE CASCADE,
    -- Restricción 60: correlativo positivo y estado de reserva válido
    CONSTRAINT ck_detalle_reserva_num    CHECK (num_reserva >= 1),
    CONSTRAINT ck_detalle_reserva_estado
        CHECK (estado_reserva IN ('pendiente', 'confirmada', 'canjeada', 'cancelada'))
);
-- Las FK que apuntan a tablas de OTRO bloque NO van aquí: van en 04_fk_entre_bloques.sql.
-- Junto a cada constraint, el número de restricción del modelo lógico: -- Restricción N
