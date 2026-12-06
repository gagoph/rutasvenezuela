-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: datos de prueba: usuario, visitante, accesibilidad_visitante, guia, especialidad_guia, idioma_guia, adscrito, comercio, horario_comercio, institucion
-- =============================================
SET search_path TO rutas;

-- Datos venezolanos reales y coherentes. Este archivo se ejecuta en el orden de su número porque depende de los anteriores.
--
-- Depende de 10_datos_2_red_vial_rutas_andres.sql: los comercios se ubican en tramos de sus vías
-- y los guías se adscriben a sus rutas fijas.
--
-- Contraseñas de prueba (se guardan cifradas con bcrypt por trg_usuario_cifrar_contrasena):
--   todos los usuarios: Rutas2026
--   excepto Lukas Schneider (pasaporte C4F7K21): Lukas2026 (14_modificacion.sql la cambia a Berlin2026)
--
-- Usuarios: 1–10 visitantes, 11–15 guías, 16–23 comercios, 24–28 instituciones.
--
-- Todo va en una sola transacción: las restricciones 28 y 29 (todo usuario es un solo actor,
-- todo guía tiene idioma y especialidad, todo comercio tiene horario) se revisan al COMMIT.

BEGIN;

-- ---------------------------------------------
-- USUARIO
-- ---------------------------------------------
INSERT INTO usuario (id_usuario, contrasena) VALUES
    (1, 'Rutas2026'), (2, 'Lukas2026'), (3, 'Rutas2026'), (4, 'Rutas2026'), (5, 'Rutas2026'),
    (6, 'Rutas2026'), (7, 'Rutas2026'), (8, 'Rutas2026'), (9, 'Rutas2026'), (10, 'Rutas2026'),
    (11, 'Rutas2026'), (12, 'Rutas2026'), (13, 'Rutas2026'), (14, 'Rutas2026'), (15, 'Rutas2026'),
    (16, 'Rutas2026'), (17, 'Rutas2026'), (18, 'Rutas2026'), (19, 'Rutas2026'), (20, 'Rutas2026'),
    (21, 'Rutas2026'), (22, 'Rutas2026'), (23, 'Rutas2026'),
    (24, 'Rutas2026'), (25, 'Rutas2026'), (26, 'Rutas2026'), (27, 'Rutas2026'), (28, 'Rutas2026');

-- ---------------------------------------------
-- VISITANTE
-- ---------------------------------------------
INSERT INTO visitante (tipo_documento, num_documento, nombres, apellidos, correo, pais_origen,
                       idioma, telefono_em, grupo_sang, id_usuario) VALUES
    ('cédula',    '18456789',  'María Fernanda', 'Rodríguez Salas',  'mariafernanda.rodriguez@gmail.com', 'Venezuela',      'español',  '+58 414-2235871', 'O+',  1),
    ('pasaporte', 'C4F7K21',   'Lukas',          'Schneider',        'lukas.schneider@web.de',            'Alemania',       'alemán',   '+49 151-23456789', 'A+', 2),
    ('cédula',    '20987654',  'Carlos Eduardo', 'Mendoza Pérez',    'carlos.mendoza@hotmail.com',        'Venezuela',      'español',  '+58 412-6024418', 'B+',  3),
    ('cédula',    '15334120',  'Ana Lucía',      'Briceño Uzcátegui','analucia.briceno@gmail.com',        'Venezuela',      'español',  '+58 416-7741203', 'A-',  4),
    ('pasaporte', '18AB45021', 'Sophie',         'Martin',           'sophie.martin@orange.fr',           'Francia',        'francés',  '+33 6 12 34 56 78', 'AB+', 5),
    ('cédula',    '26112458',  'José Miguel',    'Hernández Castro', 'josemiguel.hernandez@gmail.com',    'Venezuela',      'español',  '+58 424-3318905', 'B-',  6),
    ('pasaporte', '548120337', 'Emily',          'Johnson',          'emily.johnson@gmail.com',           'Estados Unidos', 'inglés',   '+1 305-555-0142', 'O-',  7),
    ('cédula',    '12658903',  'Luisa Elena',    'Guzmán Chirinos',  'luisaelena.guzman@yahoo.com',       'Venezuela',      'español',  '+58 414-6893320', 'O+',  8),
    ('pasaporte', 'YA4587213', 'Marco',          'Rossi',            'marco.rossi@libero.it',             'Italia',         'italiano', '+39 333 456 7812', 'A+', 9),
    ('cédula',    '28456123',  'Daniela Alejandra','Rojas Medina',   'daniela.rojas@gmail.com',           'Venezuela',      'español',  '+58 412-9057714', 'B+',  10);

-- ---------------------------------------------
-- ACCESIBILIDAD_VISITANTE (atributo multivaluado opcional)
-- ---------------------------------------------
INSERT INTO accesibilidad_visitante (tipo_documento, num_documento, tipo, especificacion) VALUES
    ('cédula',    '20987654',  'física',    'Usuario de silla de ruedas'),
    ('cédula',    '26112458',  'sensorial', 'Baja visión'),
    ('cédula',    '26112458',  'sensorial', 'Requiere audioguía'),
    ('pasaporte', 'YA4587213', 'física',    'Movilidad reducida, usa bastón');

-- ---------------------------------------------
-- GUIA
-- ---------------------------------------------
INSERT INTO guia (num_rtn, cod_licencia, nombres, apellidos, acreditacion_oficial,
                  anos_trayectoria, tarifa_horaria, zona, id_usuario) VALUES
    ('0457-DC', 'GL-2023-1182', 'José Gregorio',  'Pérez Aponte',     'Guía de turismo cultural – INATUR',            12, 25.00, 'Casco Histórico de Caracas',     11),
    ('1123-ME', 'GL-2021-0458', 'Rosa Elena',     'Dávila Quintero',  'Guía especializado de montaña – INATUR',        9,  30.00, 'Ciudad de Mérida y Sierra Nevada', 12),
    ('0882-FA', 'GL-2022-0731', 'Luis Alfonso',   'Chirinos Medina',  'Guía de turismo patrimonial – INATUR',          7,  20.00, 'Zona Colonial de Coro',           13),
    ('0315-BO', 'GL-2020-0219', 'Carmen Teresa',  'Guaita Rivas',     'Guía de turismo cultural y fluvial – INATUR',  15,  22.00, 'Casco Histórico de Ciudad Bolívar', 14),
    ('0672-DC', 'GL-2024-0095', 'Miguel Ángel',   'Salazar Torres',   'Guía de turismo cultural – INATUR',             3,  18.00, 'Altagracia y El Calvario',        15);

INSERT INTO especialidad_guia (num_rtn, cod_licencia, especialidad) VALUES
    ('0457-DC', 'GL-2023-1182', 'historia'),
    ('0457-DC', 'GL-2023-1182', 'arquitectura colonial'),
    ('1123-ME', 'GL-2021-0458', 'montaña'),
    ('1123-ME', 'GL-2021-0458', 'ecoturismo'),
    ('0882-FA', 'GL-2022-0731', 'historia'),
    ('0882-FA', 'GL-2022-0731', 'patrimonio mundial'),
    ('0315-BO', 'GL-2020-0219', 'historia'),
    ('0315-BO', 'GL-2020-0219', 'turismo fluvial'),
    ('0672-DC', 'GL-2024-0095', 'arte urbano'),
    ('0672-DC', 'GL-2024-0095', 'historia');

INSERT INTO idioma_guia (num_rtn, cod_licencia, idioma) VALUES
    ('0457-DC', 'GL-2023-1182', 'español'),
    ('0457-DC', 'GL-2023-1182', 'inglés'),
    ('1123-ME', 'GL-2021-0458', 'español'),
    ('1123-ME', 'GL-2021-0458', 'inglés'),
    ('1123-ME', 'GL-2021-0458', 'alemán'),
    ('0882-FA', 'GL-2022-0731', 'español'),
    ('0882-FA', 'GL-2022-0731', 'italiano'),
    ('0315-BO', 'GL-2020-0219', 'español'),
    ('0315-BO', 'GL-2020-0219', 'inglés'),
    ('0672-DC', 'GL-2024-0095', 'español'),
    ('0672-DC', 'GL-2024-0095', 'francés');

-- ---------------------------------------------
-- ADSCRITO (guía adscrito a rutas; 12_datos lo usa para la restricción 51)
-- ---------------------------------------------
INSERT INTO adscrito (num_rtn, cod_licencia, nombre_estado, nombre_municipio, nombre_ruta) VALUES
    ('0457-DC', 'GL-2023-1182', 'Distrito Capital', 'Libertador', 'Centro Histórico'),
    ('0457-DC', 'GL-2023-1182', 'Distrito Capital', 'Libertador', 'Circuito Plaza Bolívar'),
    ('0457-DC', 'GL-2023-1182', 'Distrito Capital', 'Libertador', 'Ruta del Panteón y El Calvario'),
    ('0672-DC', 'GL-2024-0095', 'Distrito Capital', 'Libertador', 'Ruta del Panteón y El Calvario'),
    ('0672-DC', 'GL-2024-0095', 'Distrito Capital', 'Libertador', 'Centro Histórico'),
    ('1123-ME', 'GL-2021-0458', 'Mérida',           'Libertador', 'Ruta del Teleférico'),
    ('0882-FA', 'GL-2022-0731', 'Falcón',           'Miranda',    'Centro Histórico'),
    ('0315-BO', 'GL-2020-0219', 'Bolívar',          'Heres',      'Centro Histórico'),
    ('0315-BO', 'GL-2020-0219', 'Bolívar',          'Heres',      'Paseo Orinoco al Atardecer');

-- ---------------------------------------------
-- COMERCIO (ubicado en un tramo de 10_datos: cod_via, num_tramo, metros desde su inicio)
-- ---------------------------------------------
INSERT INTO comercio (rif, razon_social, categoria_com, aforo, num_permiso_san, cuenta_bancaria,
                      latitud, longitud, elevacion, cod_via, num_tramo, distancia_inicio, id_usuario) VALUES
    ('J-40123456-7', 'Café Casco Histórico, C.A.',               'café',            40,  'MS-DC-2024-00187', '01020123450001234567', 10.505400, -66.913500,  905.00, 1, 1, 120.00, 16),
    ('J-29874561-0', 'Arepera La Esquina de Altagracia, C.A.',  'restaurante',     60,  'MS-DC-2023-00942', '01340456780004567890', 10.511800, -66.914100,  915.00, 2, 2, 300.00, 17),
    ('J-31245789-2', 'Transporte Turístico Waraira 4x4, C.A.',  'transporte',      12,  'MS-DC-2024-01203', '01050789120007891234', 10.508900, -66.916800,  910.00, 2, 1, 150.00, 18),
    ('J-30567812-4', 'Posada Los Frailes de Mérida, C.A.',      'posada',          24,  'MS-ME-2022-00315', '01020345670003456789',  8.590800, -71.150200, 1610.00, 4, 2, 500.00, 19),
    ('J-41236547-9', 'Heladería Andina Mérida, C.A.',           'heladería',       35,  'MS-ME-2023-00578', '01910567890005678901',  8.596100, -71.144100, 1625.00, 5, 1, 200.00, 20),
    ('J-29654781-3', 'Dulcería Coriana La Zamorana, C.A.',      'dulcería artesanal', 20, 'MS-FA-2021-00064', '01080678900006789012', 11.408600, -69.678100,   22.00, 6, 1, 300.00, 21),
    ('J-40789123-5', 'Restaurante Mirador del Orinoco, C.A.',   'restaurante',     80,  'MS-BO-2024-00451', '01020789010007890123',  8.145100, -63.548300,   48.00, 8, 1, 250.00, 22),
    ('J-31478965-1', 'Artesanía Guayana Viva, C.A.',            'artesanía',       15,  'MS-BO-2023-00226', '01750890120008901234',  8.143300, -63.549800,   52.00, 9, 1, 100.00, 23);

-- ---------------------------------------------
-- HORARIO_COMERCIO (sin solapes en un mismo día: restricción 13)
-- ---------------------------------------------
-- Café Casco Histórico: el sábado abre de 08:00 a 14:00 (14_modificacion.sql lo extiende a 16:00).
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-40123456-7', d, '07:00', '19:00'
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes']) AS d;
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr) VALUES
    ('J-40123456-7', 'sábado',  '08:00', '14:00'),
    ('J-40123456-7', 'domingo', '08:00', '13:00');

-- Arepera: todos los días
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-29874561-0', d, '06:30', '21:00'
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) AS d;

-- Transporte 4x4: lunes a sábado
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-31245789-2', d, '06:00', '17:00'
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']) AS d;

-- Posada: recepción todos los días
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-30567812-4', d, '06:00', '22:00'
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) AS d;

-- Heladería: martes a domingo
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-41236547-9', d, '10:00', '20:00'
FROM unnest(ARRAY['martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) AS d;

-- Dulcería: lunes a sábado en dos turnos (mañana y tarde, sin solaparse)
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-29654781-3', d, t.apert, t.cierr
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']) AS d,
     (VALUES (TIME '08:00', TIME '12:00'), (TIME '14:00', TIME '18:00')) AS t(apert, cierr);

-- Restaurante Mirador del Orinoco: todos los días
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-40789123-5', d, '11:00', '22:00'
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) AS d;

-- Artesanía: lunes a sábado
INSERT INTO horario_comercio (rif, dia_semana, hora_apert, hora_cierr)
SELECT 'J-31478965-1', d, '09:00', '18:00'
FROM unnest(ARRAY['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']) AS d;

-- ---------------------------------------------
-- INSTITUCION
-- ---------------------------------------------
INSERT INTO institucion (rif, denominacion_oficial, nivel_competencia, nombre_funcionario_enlace,
                         decreto_adscripcion, id_usuario) VALUES
    ('G-20004567-1', 'Fundación Centro Histórico de Caracas',      'municipal', 'Mariela Fuentes Arocha',   'Decreto N.º 118 de la Alcaldía de Caracas (2019)',           24),
    ('G-20008901-3', 'Instituto del Patrimonio Cultural',          'nacional',  'Rafael Antonio Colmenares','Ley de Protección y Defensa del Patrimonio Cultural (1993)',  25),
    ('G-20012345-8', 'Corporación Merideña de Turismo',            'estadal',   'Yelitza Carolina Rondón',  'Decreto N.º 2.041 de la Gobernación de Mérida (2016)',      26),
    ('G-20056789-0', 'Dirección de Turismo del Municipio Miranda', 'municipal', 'Oswaldo José Lugo',        'Ordenanza Municipal N.º 07 de Coro (2020)',                  27),
    ('G-20034567-2', 'Dirección de Turismo del Estado Bolívar',    'estadal',   'Yusmary del Valle Marcano','Decreto N.º 1.533 de la Gobernación de Bolívar (2018)',     28);

COMMIT;

-- Los id_usuario se insertaron a mano: se mueve la secuencia para que la app siga desde el 29.
SELECT setval(pg_get_serial_sequence('rutas.usuario', 'id_usuario'),
              (SELECT MAX(id_usuario) FROM usuario));
