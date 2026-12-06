-- =============================================
-- Autor: Héctor Gago (C.I. 31.065.384)
-- Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones
-- Contenido: datos de prueba: recorrido, visita, evaluacion, incidencia, prorroga_incidencia
-- =============================================
SET search_path TO rutas;

-- Datos venezolanos reales y coherentes. Este archivo se ejecuta en el orden de su número porque depende de los anteriores.
--
-- Depende de 09_datos (hitos), 10_datos (rutas y tramos) y 11_datos (visitantes, guías e instituciones).
-- Los recorridos y visitas coinciden con las credenciales canjeadas de 12_datos (mismo visitante, día y hora).
--
-- Casos que dejan listos para la defensa:
--   * 14_modificacion.sql confirma y cierra la incidencia 3, sube la severidad de la 2 y termina
--     el recorrido de María Fernanda del 2026-12-06.
--   * REQ-FVA-02 (aviso por correo): la incidencia 6 (Panteón Nacional, activa) afecta a una
--     credencial emitida de 12_datos programada dentro de su período.
--   * REQ-FVA-03 (alerta de seguridad de Samuel): el Panteón Nacional tiene 5 reseñas con índice de
--     seguridad promedio menor que 2,5.
--   * La incidencia 4 está en el tramo 7-1, que 14_modificacion.sql cierra por mantenimiento.

BEGIN;

-- ---------------------------------------------
-- INCIDENCIA (reporta exactamente un visitante, un guía o una institución)
-- ---------------------------------------------
INSERT INTO incidencia (num_reporte, fecha_hora_deteccion, fecha_estimada_resolucion, narrativa, estado, severidad,
                        estado_hito, municipio_hito, parroquia_hito, nombre_hito, cod_via, num_tramo,
                        tipo_doc_rep, num_doc_rep, rtn_rep, licencia_rep, rif_inst_rep,
                        rif_inst_conf, fecha_hora_conf, rif_inst_cier, fecha_hora_cier) VALUES
    -- 1. Resuelta: la reportó un guía, la confirmó y la cerró el Instituto del Patrimonio Cultural
    (1, '2026-10-20 10:15', '2026-10-30',
     'Filtración en el techo del Salón Elíptico después de lluvias fuertes.', 'resuelto', 'medio',
     'Distrito Capital', 'Libertador', 'Catedral', 'Capitolio Nacional', NULL, NULL,
     NULL, NULL, '0457-DC', 'GL-2023-1182', NULL,
     'G-20008901-3', '2026-10-20 15:00', 'G-20008901-3', '2026-10-28 11:00'),
    -- 2. Activa: la reportó una institución (no pasa por preliminar). Tiene prórroga.
    (2, '2026-11-25 08:00', '2027-01-10',
     'Desprendimiento de escalones en el tramo bajo de la escalinata de El Calvario.', 'activo', 'medio',
     NULL, NULL, NULL, NULL, 3, 1,
     NULL, NULL, NULL, NULL, 'G-20004567-1',
     NULL, NULL, NULL, NULL),
    -- 3. Preliminar: la reportó un visitante y nadie la ha confirmado (14_modificacion la confirma y la cierra)
    (3, '2026-12-05 17:40', '2027-01-15',
     'La fuente ornamental de la plaza no funciona y el agua estancada genera mal olor.', 'preliminar', 'bajo',
     'Distrito Capital', 'Libertador', 'Catedral', 'Plaza Bolívar', NULL, NULL,
     'cédula', '18456789', NULL, NULL, NULL,
     NULL, NULL, NULL, NULL),
    -- 4. Activa y crítica en el tramo 7-1 de Coro (14_modificacion lo cierra por mantenimiento)
    (4, '2026-12-01 07:30', '2027-02-28',
     'Hundimiento de la calzada por rotura de una tubería de aguas blancas.', 'activo', 'crítico',
     NULL, NULL, NULL, NULL, 7, 1,
     NULL, NULL, NULL, NULL, 'G-20056789-0',
     NULL, NULL, NULL, NULL),
    -- 5. Preliminar: la reportó una guía
    (5, '2026-12-04 14:00', '2026-12-20',
     'Ruido anómalo en una cabina del teleférico durante el ascenso.', 'preliminar', 'bajo',
     'Mérida', 'Libertador', 'Milla', 'Teleférico de Mérida (Estación Barinitas)', NULL, NULL,
     NULL, NULL, '1123-ME', 'GL-2021-0458', NULL,
     NULL, NULL, NULL, NULL),
    -- 6. Activa: la reportó un visitante y la confirmó una institución (caso de REQ-FVA-02)
    (6, '2026-12-02 10:00', '2027-01-20',
     'Rampa de acceso lateral bloqueada por obras de mantenimiento.', 'activo', 'medio',
     'Distrito Capital', 'Libertador', 'Altagracia', 'Panteón Nacional', NULL, NULL,
     'pasaporte', 'C4F7K21', NULL, NULL, NULL,
     'G-20008901-3', '2026-12-02 16:00', NULL, NULL),
    -- 7. Resuelta en un tramo de Ciudad Bolívar
    (7, '2026-11-10 19:30', '2026-11-20',
     'Alumbrado público apagado en varios postes del Paseo Orinoco.', 'resuelto', 'bajo',
     NULL, NULL, NULL, NULL, 8, 2,
     'pasaporte', '548120337', NULL, NULL, NULL,
     'G-20034567-2', '2026-11-11 09:00', 'G-20034567-2', '2026-11-18 17:00'),
    -- 8. Activa: la reportó una guía y la confirmó una institución. Tiene prórroga.
    (8, '2026-11-30 11:00', '2027-01-05',
     'Desprendimiento de friso en la fachada principal.', 'activo', 'medio',
     'Bolívar', 'Heres', 'Catedral', 'Casa del Congreso de Angostura', NULL, NULL,
     NULL, NULL, '0315-BO', 'GL-2020-0219', NULL,
     'G-20034567-2', '2026-11-30 15:30', NULL, NULL);

-- ---------------------------------------------
-- PRORROGA_INCIDENCIA (siempre posterior a la fecha estimada: R18)
-- ---------------------------------------------
INSERT INTO prorroga_incidencia (num_reporte, nueva_fecha, justificacion) VALUES
    (2, '2027-02-10', 'Retraso en la entrega de piedra de cantera para reponer los escalones.'),
    (8, '2027-01-31', 'Se espera la aprobación del proyecto de restauración de la fachada.');

-- ---------------------------------------------
-- RECORRIDO (fecha_hora_fin NULL: en curso o abandonado)
-- ---------------------------------------------
INSERT INTO recorrido (tipo_documento, num_documento, fecha_hora_inicio, fecha_hora_fin,
                       nombre_estado, nombre_municipio, nombre_ruta) VALUES
    ('cédula',    '18456789',  '2026-12-06 09:00', NULL,               'Distrito Capital', 'Libertador', 'Centro Histórico'),
    ('cédula',    '18456789',  '2026-11-15 09:00', '2026-11-15 11:40', 'Distrito Capital', 'Libertador', 'Circuito Plaza Bolívar'),
    ('pasaporte', 'C4F7K21',   '2026-11-20 09:15', '2026-11-20 12:00', 'Distrito Capital', 'Libertador', 'Centro Histórico'),
    ('cédula',    '15334120',  '2026-11-22 07:30', '2026-11-22 11:50', 'Mérida',           'Libertador', 'Ruta del Teleférico'),
    ('pasaporte', '18AB45021', '2026-11-23 08:30', '2026-11-23 10:45', 'Falcón',           'Miranda',    'Centro Histórico'),
    ('pasaporte', '548120337', '2026-11-10 16:00', '2026-11-10 17:40', 'Bolívar',          'Heres',      'Centro Histórico'),
    ('pasaporte', 'YA4587213', '2026-11-28 17:00', '2026-11-28 18:20', 'Bolívar',          'Heres',      'Paseo Orinoco al Atardecer'),
    ('cédula',    '20987654',  '2026-11-29 10:00', '2026-11-29 11:35', 'Distrito Capital', 'Libertador', 'Ruta del Panteón y El Calvario'),
    ('cédula',    '26112458',  '2026-12-01 10:00', NULL,               'Distrito Capital', 'Libertador', 'Circuito Plaza Bolívar'),
    ('cédula',    '28456123',  '2026-12-03 09:00', '2026-12-03 11:20', 'Distrito Capital', 'Libertador', 'Centro Histórico'),
    ('cédula',    '12658903',  '2026-11-25 09:30', '2026-11-25 11:00', 'Falcón',           'Miranda',    'Centro Histórico');

-- ---------------------------------------------
-- VISITA
-- ---------------------------------------------
INSERT INTO visita (tipo_documento, num_documento, fecha_hora,
                    nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito) VALUES
    ('cédula',    '18456789',  '2026-11-15 10:00', 'Distrito Capital', 'Libertador', 'Catedral',    'Casa Natal del Libertador'),
    ('cédula',    '18456789',  '2026-11-21 10:30', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional'),
    ('pasaporte', 'C4F7K21',   '2026-11-20 11:00', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional'),
    ('cédula',    '15334120',  '2026-11-22 10:30', 'Mérida',           'Libertador', 'Milla',       'Teleférico de Mérida (Estación Barinitas)'),
    ('pasaporte', '18AB45021', '2026-11-23 09:30', 'Falcón',           'Miranda',    'San Antonio', 'Catedral de Coro'),
    ('pasaporte', '548120337', '2026-11-10 16:30', 'Bolívar',          'Heres',      'Catedral',    'Casa del Congreso de Angostura'),
    ('cédula',    '12658903',  '2026-11-25 10:30', 'Falcón',           'Miranda',    'San Antonio', 'Casco Colonial de Coro'),
    ('pasaporte', 'YA4587213', '2026-11-28 17:30', 'Bolívar',          'Heres',      'Catedral',    'Plaza Bolívar de Ciudad Bolívar'),
    ('cédula',    '20987654',  '2026-11-29 10:20', 'Distrito Capital', 'Libertador', 'Catedral',    'Capitolio Nacional'),
    ('cédula',    '20987654',  '2026-11-29 11:00', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional'),
    ('cédula',    '26112458',  '2026-11-21 10:00', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional'),
    ('cédula',    '28456123',  '2026-12-03 09:30', 'Distrito Capital', 'Libertador', 'Catedral',    'Plaza Bolívar'),
    ('cédula',    '28456123',  '2026-12-03 10:30', 'Distrito Capital', 'Libertador', 'Altagracia',  'Panteón Nacional');

-- ---------------------------------------------
-- EVALUACION (de un recorrido completado o de una visita; nunca antes de ese día: R27)
-- ---------------------------------------------
-- Reseñas de recorridos
INSERT INTO evaluacion (cod_resena, calificacion, indice_seguridad, fecha_emision, opinion,
                        tipo_doc_rec, num_doc_rec, fecha_hora_ini_rec) VALUES
    (1,  5, 4, '2026-11-15', 'Recorrido corto y muy bien señalizado alrededor de la plaza.',             'cédula',    '18456789',  '2026-11-15 09:00'),
    (2,  4, 3, '2026-11-20', 'Very interesting history, but the sidewalks are in poor condition.',       'pasaporte', 'C4F7K21',   '2026-11-20 09:15'),
    (3,  5, 5, '2026-11-22', 'La vista desde el teleférico es espectacular y la ruta está muy cuidada.', 'cédula',    '15334120',  '2026-11-22 07:30'),
    (4,  5, 4, '2026-11-24', 'Coro est magnifique, les maisons coloniales sont bien conservées.',        'pasaporte', '18AB45021', '2026-11-23 08:30'),
    (5,  4, 3, '2026-11-11', 'Nice walk, though some streets were dark at night.',                       'pasaporte', '548120337', '2026-11-10 16:00'),
    (6,  5, 4, '2026-11-28', 'Tramonto bellissimo sul fiume, consigliato.',                              'pasaporte', 'YA4587213', '2026-11-28 17:00'),
    (7,  3, 2, '2026-11-29', 'La escalinata está deteriorada y se siente poco segura en algunos tramos.','cédula',    '20987654',  '2026-11-29 10:00'),
    (8,  4, 4, '2026-11-25', 'Buen paseo, muy tranquilo por la mañana.',                                 'cédula',    '12658903',  '2026-11-25 09:30');

-- Reseñas de visitas (las 5 del Panteón Nacional bajan su seguridad percibida: caso de REQ-FVA-03)
INSERT INTO evaluacion (cod_resena, calificacion, indice_seguridad, fecha_emision, opinion,
                        tipo_doc_vis, num_doc_vis, fecha_hora_vis) VALUES
    (9,  5, 4, '2026-11-15', 'La casa natal está muy bien explicada, vale la pena la visita.',           'cédula',    '18456789',  '2026-11-15 10:00'),
    (10, 4, 2, '2026-11-21', 'El monumento es impresionante, pero los alrededores se sienten inseguros.','cédula',    '18456789',  '2026-11-21 10:30'),
    (11, 4, 2, '2026-11-20', 'Beeindruckend, aber die Umgebung wirkt nicht sicher.',                     'pasaporte', 'C4F7K21',   '2026-11-20 11:00'),
    (12, 5, 5, '2026-11-22', 'Excelente atención del personal del teleférico.',                         'cédula',    '15334120',  '2026-11-22 10:30'),
    (13, 5, 4, '2026-11-23', 'Une très belle cathédrale.',                                               'pasaporte', '18AB45021', '2026-11-23 09:30'),
    (14, 4, 3, '2026-11-10', 'Great museum, the guide was very knowledgeable.',                          'pasaporte', '548120337', '2026-11-10 16:30'),
    (15, 5, 5, '2026-11-26', 'La zona colonial está muy limpia y segura.',                               'cédula',    '12658903',  '2026-11-25 10:30'),
    (16, 4, 3, '2026-11-29', 'Visita guiada muy completa del Capitolio.',                                'cédula',    '20987654',  '2026-11-29 10:20'),
    (17, 3, 2, '2026-11-29', 'Difícil acceso en silla de ruedas y poca vigilancia en la zona.',          'cédula',    '20987654',  '2026-11-29 11:00'),
    (18, 3, 3, '2026-11-21', 'Faltan señales en braille y audioguías.',                                  'cédula',    '26112458',  '2026-11-21 10:00'),
    (19, 2, 1, '2026-12-03', 'La rampa estaba bloqueada y no había vigilancia.',                         'cédula',    '28456123',  '2026-12-03 10:30');

COMMIT;

-- Los números se insertaron a mano: se mueven las secuencias para que la app siga desde el siguiente.
SELECT setval(pg_get_serial_sequence('rutas.incidencia', 'num_reporte'),
              (SELECT MAX(num_reporte) FROM incidencia));
SELECT setval(pg_get_serial_sequence('rutas.evaluacion', 'cod_resena'),
              (SELECT MAX(cod_resena) FROM evaluacion));
