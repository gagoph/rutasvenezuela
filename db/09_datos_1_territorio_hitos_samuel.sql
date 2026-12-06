-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: datos de prueba parte 1 (territorio, categorías, hitos, horarios, eventos y RA)
-- =============================================
SET search_path TO rutas;

-- Datos venezolanos con coordenadas aproximadas. Este archivo se ejecuta en el orden de su número porque depende de los anteriores.

-- Todo va en una sola transacción: los triggers diferidos (R45, R61, R62) se verifican al COMMIT.
BEGIN;

-- ---------------------------------------------
-- 1. ESTADO, MUNICIPIO y PARROQUIA
-- Incluye homónimos reales (Libertador en Distrito Capital y Mérida; Catedral en DC y Bolívar)
-- ---------------------------------------------
INSERT INTO estado (nombre_estado) VALUES
 ('Distrito Capital'),
 ('Mérida'),
 ('Falcón'),
 ('Bolívar');

INSERT INTO municipio (nombre_estado, nombre_municipio) VALUES
 ('Distrito Capital', 'Libertador'),
 ('Mérida',           'Libertador'),
 ('Falcón',           'Miranda'),
 ('Bolívar',          'Heres');

INSERT INTO parroquia (nombre_estado, nombre_municipio, nombre_parroquia) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral'),
 ('Distrito Capital', 'Libertador', 'Altagracia'),
 ('Mérida',           'Libertador', 'Sagrario'),
 ('Mérida',           'Libertador', 'Milla'),
 ('Falcón',           'Miranda',    'San Antonio'),
 ('Bolívar',          'Heres',      'Catedral');

-- ---------------------------------------------
-- 2. CATEGORIA
-- ---------------------------------------------
INSERT INTO categoria (nombre_categoria, descripcion) VALUES
 ('histórica',             'Sitios y recorridos vinculados a hechos y personajes clave de la historia de Venezuela.'),
 ('cultural',              'Espacios de expresión artística, museos, plazas y patrimonio cultural vivo.'),
 ('natural',               'Parques, miradores, montañas, ríos y paisajes naturales de interés turístico.'),
 ('arquitectura colonial', 'Edificaciones y cascos históricos de los siglos XVI al XIX.'),
 ('religiosa',             'Templos, catedrales y recintos de valor patrimonial y espiritual.');

-- ---------------------------------------------
-- 3. HITO (coordenadas alineadas con los nodos de la red vial)
-- ---------------------------------------------
INSERT INTO hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                  estado_operativo, libre_acceso, latitud, longitud, elevacion, altura_en_estructura) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',                              'disponible', TRUE,  10.506100, -66.914600,  900.00, NULL),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador',                  'disponible', FALSE, 10.506250, -66.913400,  901.00, NULL),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional',                         'disponible', FALSE, 10.506600, -66.910000,  902.00, NULL),
 ('Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',                           'disponible', FALSE, 10.514800, -66.910500,  930.00, NULL),
 ('Mérida',           'Libertador', 'Sagrario',    'Plaza Bolívar de Mérida',                    'disponible', TRUE,   8.589700, -71.156100, 1630.00, NULL),
 ('Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)',  'disponible', FALSE,  8.595000, -71.145000, 1680.00, 3.50),
 ('Falcón',           'Miranda',    'San Antonio', 'Casco Colonial de Coro',                     'disponible', TRUE,  11.404500, -69.673500,   16.00, NULL),
 ('Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro',                           'disponible', FALSE, 11.406000, -69.670000,   17.00, NULL),
 ('Bolívar',          'Heres',      'Catedral',    'Plaza Bolívar de Ciudad Bolívar',            'disponible', TRUE,   8.128000, -63.550000,   50.00, NULL),
 ('Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura',             'disponible', FALSE,  8.129000, -63.546000,   55.00, NULL);

-- ---------------------------------------------
-- 4. CLASIFICA (participación total: todo hito tiene al menos una categoría)
-- ---------------------------------------------
INSERT INTO clasifica (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, nombre_categoria) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',                             'histórica'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',                             'cultural'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador',                 'histórica'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador',                 'arquitectura colonial'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional',                        'histórica'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional',                        'cultural'),
 ('Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',                          'histórica'),
 ('Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',                          'cultural'),
 ('Mérida',           'Libertador', 'Sagrario',    'Plaza Bolívar de Mérida',                   'histórica'),
 ('Mérida',           'Libertador', 'Sagrario',    'Plaza Bolívar de Mérida',                   'cultural'),
 ('Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)', 'natural'),
 ('Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)', 'cultural'),
 ('Falcón',           'Miranda',    'San Antonio', 'Casco Colonial de Coro',                    'histórica'),
 ('Falcón',           'Miranda',    'San Antonio', 'Casco Colonial de Coro',                    'arquitectura colonial'),
 ('Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro',                          'religiosa'),
 ('Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro',                          'arquitectura colonial'),
 ('Bolívar',          'Heres',      'Catedral',    'Plaza Bolívar de Ciudad Bolívar',           'histórica'),
 ('Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura',            'histórica'),
 ('Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura',            'arquitectura colonial');

-- ---------------------------------------------
-- 5. HORARIO_HITO (solo para hitos con libre_acceso = FALSE)
-- ---------------------------------------------
-- Casa Natal del Libertador (martes a domingo)
INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral', 'Casa Natal del Libertador', 'martes',    '09:00', '16:30'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Casa Natal del Libertador', 'miércoles', '09:00', '16:30'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Casa Natal del Libertador', 'jueves',    '09:00', '16:30'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Casa Natal del Libertador', 'viernes',   '09:00', '16:30'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Casa Natal del Libertador', 'sábado',    '09:30', '16:00'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Casa Natal del Libertador', 'domingo',   '09:30', '16:00');

-- Capitolio Nacional (martes a domingo)
INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', 'martes',    '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', 'miércoles', '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', 'jueves',    '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', 'viernes',   '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', 'sábado',    '10:00', '15:00'),
 ('Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', 'domingo',   '10:00', '15:00');

-- Panteón Nacional (martes a domingo)
INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre) VALUES
 ('Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', 'martes',    '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', 'miércoles', '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', 'jueves',    '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', 'viernes',   '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', 'sábado',    '09:00', '16:00'),
 ('Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', 'domingo',   '09:00', '16:00');

-- Teleférico de Mérida (miércoles a domingo)
INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre) VALUES
 ('Mérida', 'Libertador', 'Milla', 'Teleférico de Mérida (Estación Barinitas)', 'miércoles', '08:00', '16:00'),
 ('Mérida', 'Libertador', 'Milla', 'Teleférico de Mérida (Estación Barinitas)', 'jueves',    '08:00', '16:00'),
 ('Mérida', 'Libertador', 'Milla', 'Teleférico de Mérida (Estación Barinitas)', 'viernes',   '08:00', '16:00'),
 ('Mérida', 'Libertador', 'Milla', 'Teleférico de Mérida (Estación Barinitas)', 'sábado',    '07:30', '16:30'),
 ('Mérida', 'Libertador', 'Milla', 'Teleférico de Mérida (Estación Barinitas)', 'domingo',   '07:30', '16:30');

-- Catedral de Coro (lunes a domingo, doble turno)
INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre) VALUES
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'lunes',     '08:00', '12:00'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'martes',    '08:00', '12:00'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'miércoles', '08:00', '12:00'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'jueves',    '08:00', '12:00'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'viernes',   '08:00', '12:00'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'sábado',    '08:00', '12:00'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'sábado',    '15:00', '18:30'),
 ('Falcón', 'Miranda', 'San Antonio', 'Catedral de Coro', 'domingo',   '08:00', '12:30');

-- Casa del Congreso de Angostura (martes a domingo)
INSERT INTO horario_hito (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, dia_semana, hora_apertura, hora_cierre) VALUES
 ('Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', 'martes',    '09:00', '16:30'),
 ('Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', 'miércoles', '09:00', '16:30'),
 ('Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', 'jueves',    '09:00', '16:30'),
 ('Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', 'viernes',   '09:00', '16:30'),
 ('Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', 'sábado',    '09:00', '15:00'),
 ('Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', 'domingo',   '09:00', '15:00');

-- ---------------------------------------------
-- 6. EVENTO (agenda cultural en hitos)
-- ---------------------------------------------
INSERT INTO evento (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                    nombre_evento, fecha_hora_inicio, fecha_hora_fin, descripcion) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',
  'Retreta de la Banda Marcial Caracas', '2026-12-13 10:00:00', '2026-12-13 12:00:00',
  'Concierto dominical al aire libre con repertorio tradicional venezolano.'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador',
  'Recorrido Teatralizado: Infancia de Bolívar', '2026-12-12 11:00:00', '2026-12-12 12:30:00',
  'Visita guiada dramatizada por los patios coloniales de la casa natal.'),
 ('Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',
  'Ceremonia de Izada de Bandera y Guardia de Honor', '2026-12-17 09:30:00', '2026-12-17 11:00:00',
  'Acto protocolar conmemorativo en la nave central del Panteón.'),
 ('Mérida',           'Libertador', 'Sagrario',    'Plaza Bolívar de Mérida',
  'Feria Artesanal y Café Andino', '2026-12-19 09:00:00', '2026-12-19 17:00:00',
  'Exposición de artesanos locales, dulcería abrillantada y cata de café merideño.'),
 ('Falcón',           'Miranda',    'San Antonio', 'Casco Colonial de Coro',
  'Noche de Tambor Veleño y Patrimonio', '2026-12-18 18:00:00', '2026-12-18 21:00:00',
  'Encuentro cultural en las calles empedradas del casco histórico.'),
 ('Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura',
  'Lectura Comentada del Discurso de Angostura', '2026-12-20 10:00:00', '2026-12-20 11:30:00',
  'Conversatorio histórico en el salón principal del antiguo Palacio de Gobierno.');

-- ---------------------------------------------
-- 7. PUNTO_ANCLAJE y HIPERVINCULO_ANCLAJE (Realidad Aumentada 3D)
-- ---------------------------------------------
INSERT INTO punto_anclaje (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                           num_anclaje, id_recurso_3d, latitud, longitud, altitud_suelo,
                           azimut, inclinacion, rotacion, radio_activacion, escala) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',
  1, 'MOD3D-ESTATUA-BOLIVAR-V1',   10.506100, -66.914600, 2.50, 180.00,  0.00,  0.00, 25.00, 1.000),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador',
  1, 'MOD3D-PATIO-GRANADOS-V2',    10.506250, -66.913400, 1.50,  90.00, -5.00,  0.00, 15.00, 0.850),
 ('Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',
  1, 'MOD3D-MAUSOLEO-PANTEON-V1',  10.514800, -66.910500, 3.00, 270.00,  5.00,  0.00, 30.00, 1.200),
 ('Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)',
  1, 'MOD3D-CABINA-MUKUMBARI-V1',   8.595000, -71.145000, 4.00,  45.00, 10.00,  0.00, 35.00, 1.100),
 ('Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro',
  1, 'MOD3D-FACHADA-CORO-1583-V1', 11.406000, -69.670000, 2.00, 120.00,  0.00,  0.00, 20.00, 1.000),
 ('Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura',
  1, 'MOD3D-SALON-ANGOSTURA-V1',    8.129000, -63.546000, 1.80, 315.00,  0.00,  0.00, 20.00, 0.950);

INSERT INTO hipervinculo_anclaje (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, num_anclaje, hipervinculo) VALUES
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',                            1, 'https://rutasvenezuela.ve/hitos/plaza-bolivar-caracas/historia'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar',                            1, 'https://rutasvenezuela.ve/hitos/plaza-bolivar-caracas/galeria'),
 ('Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador',                1, 'https://rutasvenezuela.ve/hitos/casa-natal-libertador/recorrido'),
 ('Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional',                         1, 'https://rutasvenezuela.ve/hitos/panteon-nacional/proceres'),
 ('Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)',1, 'https://rutasvenezuela.ve/hitos/mukumbari/estaciones'),
 ('Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro',                         1, 'https://rutasvenezuela.ve/hitos/catedral-de-coro/arquitectura'),
 ('Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura',           1, 'https://rutasvenezuela.ve/hitos/congreso-angostura/discurso');

COMMIT;