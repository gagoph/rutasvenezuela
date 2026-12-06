-- =============================================
-- Autor: Andrés Castellanos (C.I. 30.990.283)
-- Bloque 3: Rutas, Topología Vial y Transporte
-- Contenido: datos de prueba: todas las tablas del bloque 3 (red vial, paradas, rutas fijas)
-- =============================================
SET search_path TO rutas;

-- Datos venezolanos con coordenadas aproximadas. Este archivo se ejecuta en el orden de su número porque depende de los anteriores.
--
-- DEPENDENCIAS (deben existir en 09_datos_1_territorio_hitos_samuel.sql, con estos nombres exactos):
--   Municipios : Distrito Capital/Libertador, Mérida/Libertador, Falcón/Miranda, Bolívar/Heres
--   Categorías : histórica, cultural, natural
--   Hitos (estado / municipio / parroquia / hito):
--     Distrito Capital / Libertador / Catedral    / Plaza Bolívar
--     Distrito Capital / Libertador / Catedral    / Casa Natal del Libertador
--     Distrito Capital / Libertador / Catedral    / Capitolio Nacional
--     Distrito Capital / Libertador / Altagracia  / Panteón Nacional
--     Mérida / Libertador / Sagrario / Plaza Bolívar de Mérida
--     Mérida / Libertador / Milla    / Teleférico de Mérida (Estación Barinitas)
--     Falcón / Miranda / San Antonio / Casco Colonial de Coro
--     Falcón / Miranda / San Antonio / Catedral de Coro
--     Bolívar / Heres / Catedral / Plaza Bolívar de Ciudad Bolívar
--     Bolívar / Heres / Catedral / Casa del Congreso de Angostura
--
-- CÓDIGOS PARA QUE HÉCTOR UBIQUE SUS COMERCIOS (comercio.cod_via, comercio.num_tramo) y para que
-- las rutas se referencien (adscrito, recorrido, incidencia, experiencia):
--   Vía 1 Av. Universidad (Caracas): tramo 1 = 250 m, tramo 2 = 270 m
--   Vía 2 Av. Urdaneta (Caracas): tramo 1 = 600 m, tramo 2 = 520 m
--   Vía 3 Escalinata de El Calvario (Caracas): tramo 1 = 180 m
--   Vía 4 Av. 4 Bolívar (Mérida): tramo 1 = 750 m, tramo 2 = 900 m
--   Vía 5 Calle 24 (Mérida): tramo 1 = 400 m
--   Vía 6 Calle Zamora (Coro): tramo 1 = 450 m, tramo 2 = 380 m
--   Vía 7 Calle Colón (Coro): tramo 1 = 300 m
--   Vía 8 Paseo Orinoco (Ciudad Bolívar): tramo 1 = 500 m, tramo 2 = 420 m
--   Vía 9 Calle Venezuela (Ciudad Bolívar): tramo 1 = 380 m
--   Rutas fijas: (Distrito Capital, Libertador, Centro Histórico), (Distrito Capital, Libertador,
--   Ruta del Panteón y El Calvario), (Distrito Capital, Libertador, Circuito Plaza Bolívar),
--   (Mérida, Libertador, Ruta del Teleférico), (Falcón, Miranda, Centro Histórico),
--   (Bolívar, Heres, Centro Histórico), (Bolívar, Heres, Paseo Orinoco al Atardecer).
--   Las rutas dinámicas están en 15_datos_6_rutas_dinamicas_andres.sql (necesitan visitantes).
--
-- Todo va en una sola transacción: las restricciones de mínimos (82, 85 a 88, 81) se verifican al COMMIT.
BEGIN;

-- ---------------------------------------------
-- VIA
-- ---------------------------------------------
INSERT INTO via (cod_via, nombre, tipo_via) VALUES
 (1, 'Avenida Universidad',        'avenida'),
 (2, 'Avenida Urdaneta',           'avenida'),
 (3, 'Escalinata de El Calvario',  'sendero'),
 (4, 'Avenida 4 Bolívar',          'avenida'),
 (5, 'Calle 24 Rangel',            'calle'),
 (6, 'Calle Zamora',               'calle'),
 (7, 'Calle Colón',                'calle'),
 (8, 'Paseo Orinoco',              'bulevar'),
 (9, 'Calle Venezuela',            'calle');

-- ---------------------------------------------
-- NODO (latitud, longitud, elevación en metros sobre el nivel del mar)
-- ---------------------------------------------
INSERT INTO nodo (cod_nodo, latitud, longitud, elevacion) VALUES
 (1,  10.506100, -66.914600,  900.00),   -- Caracas: Plaza Bolívar
 (2,  10.506300, -66.912500,  901.00),
 (3,  10.506600, -66.910000,  902.00),   -- Capitolio
 (4,  10.511300, -66.913000,  910.00),
 (5,  10.514800, -66.910500,  930.00),   -- Panteón Nacional
 (6,  10.512000, -66.916000,  915.00),   -- cima de la escalinata de El Calvario
 (7,   8.589700, -71.156100, 1630.00),   -- Mérida: Plaza Bolívar
 (8,   8.592000, -71.150000, 1650.00),
 (9,   8.595000, -71.145000, 1680.00),   -- Estación Barinitas
 (10,  8.590500, -71.159000, 1625.00),
 (11, 11.404500, -69.673500,   16.00),   -- Coro: Plaza Bolívar
 (12, 11.406000, -69.670000,   17.00),
 (13, 11.407500, -69.668000,   18.00),
 (14, 11.403000, -69.676000,   15.00),
 (15,  8.128000, -63.550000,   50.00),   -- Ciudad Bolívar: Paseo Orinoco
 (16,  8.129000, -63.546000,   55.00),
 (17,  8.130000, -63.542000,   60.00),
 (18,  8.125000, -63.552000,   48.00);

-- ---------------------------------------------
-- TRAMO y MODO_PERMITIDO_TRAMO (el número de tramo es correlativo por vía)
-- ---------------------------------------------
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (1, 1, 'a nivel',    'asfalto',                  250, 'habilitado', 1, 2);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (1, 2, 'a nivel',    'asfalto',                  270, 'habilitado', 2, 3);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (2, 1, 'a nivel',    'asfalto',                  600, 'habilitado', 3, 4);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (2, 2, 'puente',     'concreto',                 520, 'habilitado', 4, 5);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (3, 1, 'escalinata', 'piedra con pendiente',    180, 'habilitado', 4, 6);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (4, 1, 'a nivel',    'asfalto',                  750, 'habilitado', 7, 8);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (4, 2, 'a nivel',    'asfalto con pendiente',    900, 'habilitado', 8, 9);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (5, 1, 'a nivel',    'adoquín',                  400, 'habilitado', 10, 7);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (6, 1, 'a nivel',    'adoquín colonial',         450, 'habilitado', 11, 12);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (6, 2, 'a nivel',    'adoquín colonial',         380, 'habilitado', 12, 13);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (7, 1, 'a nivel',    'asfalto',                  300, 'habilitado', 14, 11);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (8, 1, 'a nivel',    'concreto peatonal',        500, 'habilitado', 15, 16);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (8, 2, 'a nivel',    'concreto peatonal',        420, 'habilitado', 16, 17);
INSERT INTO tramo (cod_via, num_tramo, estructura, condicion_terreno, longitud, estado, cod_nodo_inicio, cod_nodo_fin) VALUES (9, 1, 'a nivel',    'asfalto',                  380, 'habilitado', 18, 15);

INSERT INTO modo_permitido_tramo (cod_via, num_tramo, modo_permitido) VALUES
 (1,1,'a pie'),(1,1,'bicicleta'),(1,1,'transporte público'),
 (1,2,'a pie'),(1,2,'bicicleta'),(1,2,'transporte público'),
 (2,1,'a pie'),(2,1,'transporte público'),(2,1,'vehículo adaptado'),
 (2,2,'a pie'),(2,2,'transporte público'),
 (3,1,'a pie'),
 (4,1,'a pie'),(4,1,'transporte público'),
 (4,2,'a pie'),(4,2,'transporte público'),(4,2,'vehículo adaptado'),
 (5,1,'a pie'),(5,1,'bicicleta'),
 (6,1,'a pie'),(6,1,'bicicleta'),
 (6,2,'a pie'),(6,2,'bicicleta'),(6,2,'vehículo adaptado'),
 (7,1,'a pie'),(7,1,'transporte público'),
 (8,1,'a pie'),(8,1,'bicicleta'),(8,1,'vehículo adaptado'),
 (8,2,'a pie'),(8,2,'bicicleta'),(8,2,'vehículo adaptado'),
 (9,1,'a pie'),(9,1,'transporte público');

-- ---------------------------------------------
-- ACCEDE_POR: acceso de cada hito a la red de vías (distancia en metros desde el inicio del tramo)
-- ---------------------------------------------
INSERT INTO accede_por (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, cod_via, num_tramo, distancia_inicio) VALUES
 ('Distrito Capital','Libertador','Catedral',   'Plaza Bolívar',                               1, 1,  30),
 ('Distrito Capital','Libertador','Catedral',   'Casa Natal del Libertador',                   1, 1, 120),
 ('Distrito Capital','Libertador','Catedral',   'Capitolio Nacional',                          1, 2, 200),
 ('Distrito Capital','Libertador','Altagracia', 'Panteón Nacional',                            2, 2, 300),
 ('Distrito Capital','Libertador','Altagracia', 'Panteón Nacional',                            3, 1,  90),
 ('Mérida','Libertador','Sagrario', 'Plaza Bolívar de Mérida',                                 4, 1,  40),
 ('Mérida','Libertador','Sagrario', 'Plaza Bolívar de Mérida',                                 5, 1, 350),
 ('Mérida','Libertador','Milla',    'Teleférico de Mérida (Estación Barinitas)',               4, 2, 850),
 ('Falcón','Miranda','San Antonio', 'Casco Colonial de Coro',                                  6, 1, 100),
 ('Falcón','Miranda','San Antonio', 'Catedral de Coro',                                        6, 2,  60),
 ('Bolívar','Heres','Catedral',     'Plaza Bolívar de Ciudad Bolívar',                         8, 1, 200),
 ('Bolívar','Heres','Catedral',     'Casa del Congreso de Angostura',                          8, 2, 150);

-- ---------------------------------------------
-- PARADA y EQUIPAMIENTO_PARADA (tarifas en bolívares)
-- ---------------------------------------------
INSERT INTO parada (cod_terminal, nombre, modalidad, tarifa_basica, nivel_accesibilidad, latitud, longitud, elevacion,
                    hora_apertura, hora_cierre, estado_disponibilidad, frecuencia_promedio, aforo_maximo, cod_via, num_tramo, distancia_inicio) VALUES
 ('MET-CAPITOLIO',   'Estación Capitolio (Metro de Caracas)',          'metro',                0.50, 'parcial', 10.506500, -66.910500,  902.00, '05:30','22:00','activa', 4, 400, 1, 2, 250),
 ('BUS-URDANETA',    'Parada Avenida Urdaneta - Panteón',              'autobús urbano',       0.30, 'nula',    10.513500, -66.911000,  925.00, '05:00','21:00','activa',10,  40, 2, 2, 280),
 ('BUS-CALVARIO',    'Parada El Calvario',                             'autobús urbano',       0.30, 'nula',    10.511500, -66.913500,  912.00, '05:00','20:00','activa',12,  30, 3, 1,  10),
 ('TELEF-BARINITAS', 'Teleférico de Mérida - Estación Barinitas',      'transporte por cable', 25.00,'parcial', 8.594800,  -71.145200, 1678.00, '07:00','14:00','activa',15,  60, 4, 2, 880),
 ('BUS-MERIDA-PLAZA','Parada Plaza Bolívar de Mérida',                 'autobús urbano',       0.40, 'parcial', 8.590000,  -71.156500, 1628.00, '06:00','20:00','activa', 8,  30, 5, 1, 380),
 ('BUS-CORO-ZAMORA', 'Parada Calle Zamora',                            'autobús urbano',       0.30, 'nula',    11.406200, -69.670500,   17.00, '06:00','19:00','activa',12,  25, 6, 2, 300),
 ('BUS-CORO-COLON',  'Parada Calle Colón',                             'autobús urbano',       0.30, 'parcial', 11.403800, -69.675000,   15.00, '06:00','19:00','activa',15,  25, 7, 1, 150),
 ('EMB-ORINOCO',     'Embarcadero Paseo Orinoco',                      'embarcadero',          5.00, 'parcial', 8.129800,  -63.542500,   58.00, '08:00','17:00','activa',30,  50, 8, 2, 380),
 ('BUS-BOLIVAR-VEN', 'Parada Calle Venezuela',                         'autobús urbano',       0.30, 'nula',    8.126500,  -63.551000,   49.00, '06:00','19:00','activa',12,  25, 9, 1, 200);

INSERT INTO equipamiento_parada (cod_terminal, equipamiento) VALUES
 ('MET-CAPITOLIO','techo o marquesina'),('MET-CAPITOLIO','iluminación nocturna'),('MET-CAPITOLIO','taquilla física'),('MET-CAPITOLIO','vigilancia permanente'),
 ('BUS-URDANETA','techo o marquesina'),('BUS-URDANETA','iluminación nocturna'),
 ('BUS-CALVARIO','iluminación nocturna'),
 ('TELEF-BARINITAS','techo o marquesina'),('TELEF-BARINITAS','taquilla física'),('TELEF-BARINITAS','vigilancia permanente'),('TELEF-BARINITAS','estacionamiento de transferencia'),
 ('BUS-MERIDA-PLAZA','techo o marquesina'),('BUS-MERIDA-PLAZA','módulo para bicicletas'),
 ('BUS-CORO-ZAMORA','techo o marquesina'),
 ('BUS-CORO-COLON','iluminación nocturna'),
 ('EMB-ORINOCO','techo o marquesina'),('EMB-ORINOCO','taquilla física'),('EMB-ORINOCO','vigilancia permanente'),
 ('BUS-BOLIVAR-VEN','iluminación nocturna');

-- ---------------------------------------------
-- CERCANA_A: hitos cercanos a cada parada
-- ---------------------------------------------
INSERT INTO cercana_a (cod_terminal, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito) VALUES
 ('MET-CAPITOLIO',   'Distrito Capital','Libertador','Catedral',   'Capitolio Nacional'),
 ('MET-CAPITOLIO',   'Distrito Capital','Libertador','Catedral',   'Plaza Bolívar'),
 ('BUS-URDANETA',    'Distrito Capital','Libertador','Altagracia', 'Panteón Nacional'),
 ('BUS-CALVARIO',    'Distrito Capital','Libertador','Altagracia', 'Panteón Nacional'),
 ('TELEF-BARINITAS', 'Mérida','Libertador','Milla',                'Teleférico de Mérida (Estación Barinitas)'),
 ('BUS-MERIDA-PLAZA','Mérida','Libertador','Sagrario',             'Plaza Bolívar de Mérida'),
 ('BUS-CORO-ZAMORA', 'Falcón','Miranda','San Antonio',             'Casco Colonial de Coro'),
 ('BUS-CORO-COLON',  'Falcón','Miranda','San Antonio',             'Catedral de Coro'),
 ('EMB-ORINOCO',     'Bolívar','Heres','Catedral',                 'Casa del Congreso de Angostura'),
 ('BUS-BOLIVAR-VEN', 'Bolívar','Heres','Catedral',                 'Plaza Bolívar de Ciudad Bolívar');

-- ---------------------------------------------
-- RUTA, FIJA, CLASIFICA_RUTA
-- Nota: "Centro Histórico" existe en tres municipios distintos (la clave incluye el origen).
-- ---------------------------------------------
INSERT INTO ruta (nombre_estado, nombre_municipio, nombre_ruta, duracion_estimada, mejor_hora_inicio, nivel_dificultad) VALUES
 ('Distrito Capital','Libertador','Centro Histórico',               150, '09:00', 2),
 ('Distrito Capital','Libertador','Ruta del Panteón y El Calvario',  90, '10:00', 4),
 ('Distrito Capital','Libertador','Circuito Plaza Bolívar',          60, '15:00', 1),
 ('Mérida','Libertador','Ruta del Teleférico',                      240, '07:30', 3),
 ('Falcón','Miranda','Centro Histórico',                            120, '08:30', 1),
 ('Bolívar','Heres','Centro Histórico',                             100, '16:00', 1),
 ('Bolívar','Heres','Paseo Orinoco al Atardecer',                    75, '17:00', 1);

INSERT INTO fija (nombre_estado, nombre_municipio, nombre_ruta)
SELECT nombre_estado, nombre_municipio, nombre_ruta FROM ruta;

INSERT INTO clasifica_ruta (nombre_estado, nombre_municipio, nombre_ruta, nombre_categoria) VALUES
 ('Distrito Capital','Libertador','Centro Histórico','histórica'),
 ('Distrito Capital','Libertador','Centro Histórico','cultural'),
 ('Distrito Capital','Libertador','Ruta del Panteón y El Calvario','histórica'),
 ('Distrito Capital','Libertador','Circuito Plaza Bolívar','histórica'),
 ('Mérida','Libertador','Ruta del Teleférico','natural'),
 ('Mérida','Libertador','Ruta del Teleférico','cultural'),
 ('Falcón','Miranda','Centro Histórico','histórica'),
 ('Falcón','Miranda','Centro Histórico','cultural'),
 ('Bolívar','Heres','Centro Histórico','histórica'),
 ('Bolívar','Heres','Paseo Orinoco al Atardecer','cultural');

-- ---------------------------------------------
-- PASO_RUTA (el primer paso es siempre un hito del municipio de origen)
-- ---------------------------------------------
-- Centro Histórico (Caracas)
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Distrito Capital','Libertador','Centro Histórico',1,'Distrito Capital','Libertador','Catedral',  'Plaza Bolívar',             NULL),
 ('Distrito Capital','Libertador','Centro Histórico',2,'Distrito Capital','Libertador','Catedral',  'Casa Natal del Libertador', NULL),
 ('Distrito Capital','Libertador','Centro Histórico',3,NULL,NULL,NULL,NULL,'MET-CAPITOLIO'),
 ('Distrito Capital','Libertador','Centro Histórico',4,'Distrito Capital','Libertador','Catedral',  'Capitolio Nacional',        NULL),
 ('Distrito Capital','Libertador','Centro Histórico',5,NULL,NULL,NULL,NULL,'BUS-URDANETA'),
 ('Distrito Capital','Libertador','Centro Histórico',6,'Distrito Capital','Libertador','Altagracia','Panteón Nacional',         NULL);
-- Ruta del Panteón y El Calvario
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Distrito Capital','Libertador','Ruta del Panteón y El Calvario',1,'Distrito Capital','Libertador','Catedral',  'Capitolio Nacional', NULL),
 ('Distrito Capital','Libertador','Ruta del Panteón y El Calvario',2,NULL,NULL,NULL,NULL,'BUS-CALVARIO'),
 ('Distrito Capital','Libertador','Ruta del Panteón y El Calvario',3,'Distrito Capital','Libertador','Altagracia','Panteón Nacional',  NULL);
-- Circuito Plaza Bolívar (vuelve a su punto de partida)
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Distrito Capital','Libertador','Circuito Plaza Bolívar',1,'Distrito Capital','Libertador','Catedral','Plaza Bolívar',             NULL),
 ('Distrito Capital','Libertador','Circuito Plaza Bolívar',2,'Distrito Capital','Libertador','Catedral','Casa Natal del Libertador', NULL),
 ('Distrito Capital','Libertador','Circuito Plaza Bolívar',3,'Distrito Capital','Libertador','Catedral','Plaza Bolívar',             NULL);
-- Ruta del Teleférico (Mérida)
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Mérida','Libertador','Ruta del Teleférico',1,'Mérida','Libertador','Sagrario','Plaza Bolívar de Mérida', NULL),
 ('Mérida','Libertador','Ruta del Teleférico',2,NULL,NULL,NULL,NULL,'BUS-MERIDA-PLAZA'),
 ('Mérida','Libertador','Ruta del Teleférico',3,NULL,NULL,NULL,NULL,'TELEF-BARINITAS'),
 ('Mérida','Libertador','Ruta del Teleférico',4,'Mérida','Libertador','Milla','Teleférico de Mérida (Estación Barinitas)', NULL);
-- Centro Histórico (Coro)
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Falcón','Miranda','Centro Histórico',1,'Falcón','Miranda','San Antonio','Casco Colonial de Coro', NULL),
 ('Falcón','Miranda','Centro Histórico',2,NULL,NULL,NULL,NULL,'BUS-CORO-ZAMORA'),
 ('Falcón','Miranda','Centro Histórico',3,'Falcón','Miranda','San Antonio','Catedral de Coro',        NULL);
-- Centro Histórico (Ciudad Bolívar)
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Bolívar','Heres','Centro Histórico',1,'Bolívar','Heres','Catedral','Plaza Bolívar de Ciudad Bolívar', NULL),
 ('Bolívar','Heres','Centro Histórico',2,'Bolívar','Heres','Catedral','Casa del Congreso de Angostura',  NULL),
 ('Bolívar','Heres','Centro Histórico',3,NULL,NULL,NULL,NULL,'EMB-ORINOCO');
-- Paseo Orinoco al Atardecer
INSERT INTO paso_ruta (nombre_estado, nombre_municipio, nombre_ruta, orden, estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_parada) VALUES
 ('Bolívar','Heres','Paseo Orinoco al Atardecer',1,'Bolívar','Heres','Catedral','Casa del Congreso de Angostura', NULL),
 ('Bolívar','Heres','Paseo Orinoco al Atardecer',2,NULL,NULL,NULL,NULL,'EMB-ORINOCO');

COMMIT;

-- Los códigos se insertaron a mano: se avanzan las secuencias para que los próximos registros
-- creados desde la aplicación no choquen con ellos.
SELECT setval(pg_get_serial_sequence('via',  'cod_via'),  (SELECT MAX(cod_via)  FROM via));
SELECT setval(pg_get_serial_sequence('nodo', 'cod_nodo'), (SELECT MAX(cod_nodo) FROM nodo));
