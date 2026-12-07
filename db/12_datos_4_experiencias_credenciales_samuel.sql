-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: datos de prueba: experiencia, incluye_hito, incluye_servicio, detalle_incluye_servicio, credencial, detalle_reserva_servicio
-- =============================================
SET search_path TO rutas;

-- Datos venezolanos reales y coherentes. Este archivo se ejecuta en el orden de su número porque depende de los anteriores.
--
-- Depende de:
--   09_datos (hitos y sus horarios), 10_datos (rutas y sus pasos),
--   11_datos (visitantes, guías, comercios con horario y adscripciones de guías a rutas).
--
-- Reglas que cumplen estos datos:
--   R50: cada hito incluido es un paso de la ruta de su experiencia.
--   R51: el guía de cada experiencia está adscrito a su ruta (tabla adscrito, en 11_datos).
--   R53: toda credencial tiene exactamente un validador (comercio o guía).
--   R55, R56, R60: cada canje es en la fecha programada y dentro del horario del hito o del comercio.
--   R57: las credenciales "emitido" tienen fecha programada futura y las "vencido", una que ya pasó.
--   R58, R59: fechas dentro de la vigencia y grupos (misma fecha y hora) dentro del cupo máximo.
--
-- Todo va en una sola transacción: R49, R63 y R64 (mínimos) se revisan al COMMIT.

BEGIN;

-- ---------------------------------------------
-- EXPERIENCIA
-- ---------------------------------------------
INSERT INTO experiencia (titulo, fecha_activacion, descripcion, precio_total, porcentaje_descuento,
                         cupo_minimo, cupo_maximo, fecha_vencimiento, codigo_promocional, rif_promotor,
                         num_rtn_guia, cod_licencia_guia, estado_ruta, municipio_ruta, nombre_ruta) VALUES
    ('Caracas colonial a pie', '2026-11-01',
     'Recorrido guiado por la Plaza Bolívar, el Capitolio y el Panteón Nacional, con café de bienvenida en el casco histórico.',
     40.00, 10.00, 2, 12, '2027-03-31', 'CCS-COLONIAL26', 'J-40123456-7',
     '0457-DC', 'GL-2023-1182', 'Distrito Capital', 'Libertador', 'Centro Histórico'),
    ('Panteón y El Calvario al amanecer', '2026-11-15',
     'Subida temprana por la escalinata de El Calvario hasta el Panteón Nacional, con traslado en rústico y desayuno criollo.',
     25.00, 0.00, 1, 8, '2027-02-28', NULL, 'J-31245789-2',
     '0672-DC', 'GL-2024-0095', 'Distrito Capital', 'Libertador', 'Ruta del Panteón y El Calvario'),
    ('Teleférico y sabores andinos', '2026-10-01',
     'Ascenso en el Teleférico de Mérida desde la Plaza Bolívar, con desayuno andino en posada y helado típico al regreso.',
     85.00, 15.00, 2, 10, '2027-04-30', 'MERIDA-ANDES', 'J-30567812-4',
     '1123-ME', 'GL-2021-0458', 'Mérida', 'Libertador', 'Ruta del Teleférico'),
    ('Coro colonial y dulces corianos', '2026-11-01',
     'Paseo por la zona colonial de Coro y su Catedral, con degustación de dulcería tradicional falconiana.',
     30.00, 5.00, 2, 15, '2027-01-31', 'CORO-DULCE', 'J-29654781-3',
     '0882-FA', 'GL-2022-0731', 'Falcón', 'Miranda', 'Centro Histórico'),
    ('Atardecer en el Orinoco', '2026-10-15',
     'Visita a la Casa del Congreso de Angostura y caminata por el Paseo Orinoco al caer la tarde, con cena de pescado de río.',
     35.00, 0.00, 2, 20, '2027-03-15', 'ORINOCO-SUNSET', 'J-40789123-5',
     '0315-BO', 'GL-2020-0219', 'Bolívar', 'Heres', 'Paseo Orinoco al Atardecer');

-- ---------------------------------------------
-- INCLUYE_HITO (solo hitos que son pasos de la ruta: R50)
-- ---------------------------------------------
INSERT INTO incluye_hito (titulo, fecha_activacion, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito) VALUES
    ('Caracas colonial a pie',            '2026-11-01', 'Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar'),
    ('Caracas colonial a pie',            '2026-11-01', 'Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional'),
    ('Caracas colonial a pie',            '2026-11-01', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional'),
    ('Panteón y El Calvario al amanecer', '2026-11-15', 'Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional'),
    ('Panteón y El Calvario al amanecer', '2026-11-15', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'Mérida',           'Libertador', 'Sagrario',    'Plaza Bolívar de Mérida'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)'),
    ('Coro colonial y dulces corianos',   '2026-11-01', 'Falcón',           'Miranda',    'San Antonio', 'Casco Colonial de Coro'),
    ('Coro colonial y dulces corianos',   '2026-11-01', 'Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro'),
    ('Atardecer en el Orinoco',           '2026-10-15', 'Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura');

-- ---------------------------------------------
-- INCLUYE_SERVICIO y DETALLE_INCLUYE_SERVICIO (todo servicio con al menos un detalle: R63)
-- ---------------------------------------------
INSERT INTO incluye_servicio (titulo, fecha_activacion, rif_comercio) VALUES
    ('Caracas colonial a pie',            '2026-11-01', 'J-40123456-7'),
    ('Panteón y El Calvario al amanecer', '2026-11-15', 'J-31245789-2'),
    ('Panteón y El Calvario al amanecer', '2026-11-15', 'J-29874561-0'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'J-30567812-4'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'J-41236547-9'),
    ('Coro colonial y dulces corianos',   '2026-11-01', 'J-29654781-3'),
    ('Atardecer en el Orinoco',           '2026-10-15', 'J-40789123-5'),
    ('Atardecer en el Orinoco',           '2026-10-15', 'J-31478965-1');

INSERT INTO detalle_incluye_servicio (titulo, fecha_activacion, rif_comercio, detalle) VALUES
    ('Caracas colonial a pie',            '2026-11-01', 'J-40123456-7', 'Café guayoyo de bienvenida'),
    ('Caracas colonial a pie',            '2026-11-01', 'J-40123456-7', 'Cachito de jamón'),
    ('Panteón y El Calvario al amanecer', '2026-11-15', 'J-31245789-2', 'Traslado ida y vuelta en rústico 4x4'),
    ('Panteón y El Calvario al amanecer', '2026-11-15', 'J-29874561-0', 'Desayuno criollo con arepa'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'J-30567812-4', 'Desayuno andino con pastelitos'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'J-30567812-4', 'Chocolate caliente'),
    ('Teleférico y sabores andinos',      '2026-10-01', 'J-41236547-9', 'Barquilla de helado de sabor típico'),
    ('Coro colonial y dulces corianos',   '2026-11-01', 'J-29654781-3', 'Degustación de dulce de leche de cabra'),
    ('Coro colonial y dulces corianos',   '2026-11-01', 'J-29654781-3', 'Caja de dulces surtidos para llevar'),
    ('Atardecer en el Orinoco',           '2026-10-15', 'J-40789123-5', 'Cena con pescado de río'),
    ('Atardecer en el Orinoco',           '2026-10-15', 'J-31478965-1', 'Recuerdo artesanal de Guayana');

-- ---------------------------------------------
-- CREDENCIAL
-- Cada una reserva exactamente un hito, un servicio o una experiencia (R52)
-- y tiene exactamente un validador: comercio o guía (R53).
-- ---------------------------------------------

-- Credenciales de un hito
INSERT INTO credencial (cod_verificacion, fecha_hora_programada, monto_abonado, cantidad_beneficiarios,
                        estado, fecha_hora_canje, tipo_doc_adq, num_doc_adq,
                        estado_hito, municipio_hito, parroquia_hito, nombre_hito,
                        rif_validador, rtn_validador, licencia_validador) VALUES
    -- Canjeadas dentro del horario del hito ese día (R56)
    ('RV-H-0001', '2026-11-15 10:00', 5.00, 1, 'canjeado', '2026-11-15 10:05', 'cédula',    '18456789',
     'Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador', NULL, '0457-DC', 'GL-2023-1182'),
    ('RV-H-0002', '2026-11-20 11:00', 5.00, 1, 'canjeado', '2026-11-20 10:55', 'pasaporte', 'C4F7K21',
     'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',          NULL, '0457-DC', 'GL-2023-1182'),
    ('RV-H-0003', '2026-11-29 10:00', 5.00, 1, 'canjeado', '2026-11-29 10:20', 'cédula',    '20987654',
     'Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional',        NULL, '0672-DC', 'GL-2024-0095'),
    ('RV-H-0004', '2026-11-23 09:30', 3.00, 1, 'canjeado', '2026-11-23 09:25', 'pasaporte', '18AB45021',
     'Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro',          NULL, '0882-FA', 'GL-2022-0731'),
    ('RV-H-0005', '2026-11-10 16:30', 4.00, 1, 'canjeado', '2026-11-10 16:20', 'pasaporte', '548120337',
     'Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura', NULL, '0315-BO', 'GL-2020-0219'),
    -- Vencida: su fecha programada pasó sin canje (R57)
    ('RV-H-0006', '2026-11-27 10:00', 5.00, 1, 'vencido', NULL, 'cédula', '28456123',
     'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',          NULL, '0457-DC', 'GL-2023-1182'),
    -- Emitidas (la del Panteón cae dentro de la incidencia 6 de 13_datos: aviso de REQ-FVA-02)
    ('RV-H-0007', '2027-01-10 10:00', 5.00, 1, 'emitido', NULL, 'pasaporte', 'C4F7K21',
     'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',          NULL, '0457-DC', 'GL-2023-1182'),
    ('RV-H-0008', '2027-01-16 09:00', 20.00, 2, 'emitido', NULL, 'pasaporte', 'YA4587213',
     'Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)', NULL, '1123-ME', 'GL-2021-0458'),
    -- Cancelada por el visitante
    ('RV-H-0009', '2026-12-20 10:00', 5.00, 1, 'cancelado', NULL, 'cédula', '26112458',
     'Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional',        NULL, '0457-DC', 'GL-2023-1182');

-- Credenciales de un servicio (validadas por el mismo comercio)
INSERT INTO credencial (cod_verificacion, fecha_hora_programada, monto_abonado, cantidad_beneficiarios,
                        estado, fecha_hora_canje, tipo_doc_adq, num_doc_adq, rif_servicio,
                        rif_validador, rtn_validador, licencia_validador) VALUES
    -- Canjeadas dentro del horario del comercio ese día (R60)
    ('RV-S-0001', '2026-11-21 08:00', 12.00, 1, 'canjeado', '2026-11-21 08:10', 'cédula',    '15334120', 'J-30567812-4', 'J-30567812-4', NULL, NULL),
    ('RV-S-0002', '2026-11-25 10:00',  8.00, 1, 'canjeado', '2026-11-25 10:15', 'cédula',    '12658903', 'J-29654781-3', 'J-29654781-3', NULL, NULL),
    -- Emitida
    ('RV-S-0003', '2027-01-09 07:30', 30.00, 2, 'emitido',  NULL,               'cédula',    '20987654', 'J-31245789-2', 'J-31245789-2', NULL, NULL),
    -- Vencida
    ('RV-S-0004', '2026-11-28 19:00', 40.00, 2, 'vencido',  NULL,               'pasaporte', '548120337','J-40789123-5', 'J-40789123-5', NULL, NULL);

-- Credenciales de una experiencia (los grupos con la misma fecha y hora no pasan el cupo: R59)
INSERT INTO credencial (cod_verificacion, fecha_hora_programada, monto_abonado, cantidad_beneficiarios,
                        estado, fecha_hora_canje, tipo_doc_adq, num_doc_adq, titulo_exp, fecha_act_exp,
                        rif_validador, rtn_validador, licencia_validador) VALUES
    ('RV-E-0001', '2026-11-21 09:00',  72.00, 2, 'canjeado', '2026-11-21 08:55', 'cédula',    '18456789',
     'Caracas colonial a pie',            '2026-11-01', NULL, '0457-DC', 'GL-2023-1182'),
    -- Mismo grupo (misma fecha y hora): 3 + 4 = 7 de 12 cupos
    ('RV-E-0002', '2027-01-09 09:00', 108.00, 3, 'emitido',  NULL,               'pasaporte', '18AB45021',
     'Caracas colonial a pie',            '2026-11-01', NULL, '0457-DC', 'GL-2023-1182'),
    ('RV-E-0003', '2027-01-09 09:00', 144.00, 4, 'emitido',  NULL,               'pasaporte', 'C4F7K21',
     'Caracas colonial a pie',            '2026-11-01', NULL, '0457-DC', 'GL-2023-1182'),
    ('RV-E-0004', '2026-11-22 07:30', 144.50, 2, 'canjeado', '2026-11-22 07:25', 'cédula',    '15334120',
     'Teleférico y sabores andinos',      '2026-10-01', NULL, '1123-ME', 'GL-2021-0458'),
    ('RV-E-0005', '2026-11-28 17:00',  70.00, 2, 'canjeado', '2026-11-28 16:50', 'pasaporte', 'YA4587213',
     'Atardecer en el Orinoco',           '2026-10-15', NULL, '0315-BO', 'GL-2020-0219'),
    -- Validada por el comercio promotor y no por el guía
    ('RV-E-0006', '2027-02-14 17:00',  70.00, 2, 'emitido',  NULL,               'pasaporte', '548120337',
     'Atardecer en el Orinoco',           '2026-10-15', 'J-40789123-5', NULL, NULL),
    ('RV-E-0007', '2026-11-29 08:30',  28.50, 1, 'vencido',  NULL,               'cédula',    '28456123',
     'Coro colonial y dulces corianos',   '2026-11-01', NULL, '0882-FA', 'GL-2022-0731'),
    -- Mismo grupo (misma fecha y hora): la cancelada no cuenta para el cupo
    ('RV-E-0008', '2027-01-23 06:30',  25.00, 1, 'cancelado', NULL,              'cédula',    '26112458',
     'Panteón y El Calvario al amanecer', '2026-11-15', NULL, '0672-DC', 'GL-2024-0095'),
    ('RV-E-0009', '2027-01-23 06:30',  50.00, 2, 'emitido',  NULL,               'cédula',    '20987654',
     'Panteón y El Calvario al amanecer', '2026-11-15', NULL, '0672-DC', 'GL-2024-0095');

-- ---------------------------------------------
-- DETALLE_RESERVA_SERVICIO (solo credenciales de servicio, y todas tienen al menos uno: R64)
-- ---------------------------------------------
INSERT INTO detalle_reserva_servicio (cod_verificacion, detalle) VALUES
    ('RV-S-0001', 'Desayuno andino con pastelitos'),
    ('RV-S-0002', 'Caja de dulces surtidos'),
    ('RV-S-0003', 'Traslado al Parque Nacional Waraira Repano'),
    ('RV-S-0003', 'Merienda en ruta'),
    ('RV-S-0004', 'Cena para dos con pescado de río');

COMMIT;