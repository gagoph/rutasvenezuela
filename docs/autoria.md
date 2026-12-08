# Autoría

Cada integrante anota aquí lo que desarrolló. Se actualiza en el mismo commit en que se agrega el trabajo.

## Héctor Gago (C.I. 31.065.384)

Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones

| Tipo | Nombre | Archivo | Requisito / restricción |
| --- | --- | --- | --- |
| Tablas | usuario, visitante, accesibilidad_visitante, guia, especialidad_guia, idioma_guia, adscrito, comercio, horario_comercio, institucion, incidencia, prorroga_incidencia, recorrido, visita, evaluacion | db/03_creacion_hector.sql | Relaciones 1 a 15; restricciones 1 a 12, 14 (parte de la fila), 15, 17, 19 a 23, 25, 26, 30, 31 y 32 (CHECK, UNIQUE y claves alternas) |
| Llaves foráneas entre bloques | fk_adscrito_ruta, fk_comercio_tramo, fk_incidencia_hito, fk_incidencia_tramo, fk_recorrido_ruta, fk_visita_hito | db/04_fk_entre_bloques.sql | Relaciones 7, 8, 11, 13 y 14 |
| Trigger | trg_horario_comercio_solape | db/07_logica_hector.sql | Restricción 13 |
| Trigger | trg_comercio_rif_unico, trg_institucion_rif_unico | db/07_logica_hector.sql | Restricción 16 |
| Trigger | trg_prorroga_incidencia_fecha, trg_incidencia_fecha_vs_prorroga | db/07_logica_hector.sql | Restricción 18 |
| Trigger + función | trg_incidencia_activa_vencida, fn_fecha_limite_incidencia, fn_incidencias_vencidas | db/07_logica_hector.sql | Restricción 24 |
| Trigger | trg_evaluacion_fecha, trg_recorrido_fin_evaluado | db/07_logica_hector.sql | Restricción 27 |
| Trigger diferido | trg_guia_completo, trg_idioma_guia_minimo, trg_especialidad_guia_minimo, trg_comercio_con_horario, trg_horario_comercio_minimo | db/07_logica_hector.sql | Restricción 28 (participación total) |
| Trigger (y trigger diferido) | trg_visitante/guia/comercio/institucion_un_solo_actor, trg_usuario_con_actor, trg_visitante/guia/comercio/institucion_deja_usuario | db/07_logica_hector.sql | Restricción 29 (categoría disjunta y total) |
| Trigger | trg_comercio_distancia_tramo, trg_tramo_longitud_comercios | db/07_logica_hector.sql | Restricción 14 |
| Trigger | trg_recorrido_no_futuro, trg_visita_no_futuro | db/07_logica_hector.sql | Recorridos y visitas no pueden ser futuros (apoya la restricción 27) |
| Trigger + función + procedimiento | trg_usuario_cifrar_contrasena, fn_login, sp_cambiar_contrasena | db/07_logica_hector.sql | REQ-CRUD-16 (contraseña cifrada con bcrypt) |
| Función + procedimientos | fn_registrar_incidencia, sp_confirmar_incidencia, sp_descartar_incidencia, sp_registrar_prorroga, sp_cerrar_incidencia | db/07_logica_hector.sql | REQ-CRUD-13 (ciclo de vida de una incidencia; restricciones 18 y 20 a 24) |
| Función | fn_credenciales_afectadas, fn_tramos_alternos | db/07_logica_hector.sql | REQ-FVA-02 |
| Función | fn_ficha_hito | db/07_logica_hector.sql | REQ-CON-01 |
| Función | fn_rutas_por_region | db/07_logica_hector.sql | REQ-CON-02 |
| Función (reporte) | fn_reporte_desempeno_guia | db/07_logica_hector.sql | REQ-REP-04 |
| Función (reporte) | fn_hoja_de_ruta | db/07_logica_hector.sql | REQ-REP-05 |
| Procedimiento | sp_dar_de_baja_visitante | db/07_logica_hector.sql | REQ-CRUD-08 (dar de baja la cuenta) |
| Función | fn_resumen_ruta | db/07_logica_hector.sql | Detalle de ruta (V-02): promedios y creador sin abrir datos personales |
| Seguridad | Roles rol_anonimo, rol_consulta, rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin; usuarios app_rutas y admin_rutas; privilegios de objeto de los tres bloques | db/08_seguridad_hector.sql | Privilegios de sistema y de objeto por actor |
| Datos de prueba | Usuarios, visitantes, guías, comercios e instituciones | db/11_datos_3_actores_hector.sql | Todas las tablas de actores |
| Datos de prueba | Recorridos, visitas, evaluaciones, incidencias y prórrogas | db/13_datos_5_recorridos_incidencias_hector.sql | Tablas de incidencias, recorridos, visitas y evaluaciones |
| Modificaciones | UPDATE y ALTER de ejemplo, CALL sp_cambiar_contrasena | db/14_modificacion.sql | Sección de Héctor |
| Conexión y sesión | Conexión con SET LOCAL ROLE por actor; cookie de sesión firmada | src/lib/db.js, src/lib/sesion.js | Seguridad de la aplicación |
| Pantalla + API | Inicio de sesión | src/app/login, src/app/api/sesion | P-01, REQ-CRUD-16 |
| Pantalla + API | Gestión de actores: visitantes, guías, comercios e instituciones | src/app/(panel)/visitantes, guias, comercios, instituciones, src/app/api/visitantes, guias, comercios, instituciones, src/modulos/actores | A-01, REQ-CRUD-08 a 11 |
| Pantalla + API | Registro de visitante | src/app/registro, src/app/api/registro, src/modulos/registro | P-02, REQ-CRUD-08 |
| Pantalla + API | Mi perfil (visitante, guía con rutas adscritas, comercio e institución), cambio de contraseña y baja | src/app/(panel)/perfil, src/app/api/perfil, src/modulos/perfil | V-11, G-01, C-01, REQ-CRUD-08 a 11 |
| Pantalla + API | Incidencias: reportar, bandeja, detalle, confirmar, prórroga y cierre | src/app/(panel)/incidencias, src/app/api/incidencias, src/modulos/incidencias | V-09, I-08, I-09, REQ-CRUD-13 |
| Valor agregado (web) | Aviso por correo de una incidencia crítica | panel de src/app/(panel)/incidencias/[id], src/app/api/incidencias/[id]/aviso | REQ-FVA-02 |
| Pantalla + API | Mis recorridos y visitas, evaluar experiencia, mis evaluaciones | src/app/(panel)/recorridos, evaluaciones, src/app/api/recorridos, visitas, evaluaciones, src/modulos/recorridos | V-05, V-06, V-13, REQ-CRUD-14 |
| Consulta (web) | Ficha integral de hito | src/app/(panel)/consultas/ficha-hito, src/app/api/consultas/ficha-hito, src/modulos/consultas | V-03, REQ-CON-01 |
| Consulta (web) | Rutas por región y categoría | src/app/(panel)/consultas/rutas-por-region, src/app/api/consultas/rutas-por-region, src/modulos/consultas | V-01, REQ-CON-02 |
| Reporte (web) | Desempeño y contrataciones del guía | src/app/(panel)/reportes/desempeno-guias, src/app/api/reportes/desempeno-guia, src/modulos/reportes | G-02, REQ-REP-04 |
| Reporte (web) | Hoja de ruta personalizada | src/app/(panel)/reportes/hoja-de-ruta, src/app/api/reportes/hoja-de-ruta, src/modulos/reportes | V-12, REQ-REP-05 |

## Samuel Sangroni (C.I. 30.849.206)

Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales

| Tipo | Nombre | Archivo | Requisito / restricción |
| --- | --- | --- | --- |
| Tablas | estado, municipio, parroquia, categoria, hito, horario_hito, clasifica, evento, punto_anclaje, hipervinculo_anclaje, experiencia, incluye_hito, incluye_servicio, detalle_incluye_servicio, credencial, detalle_reserva_servicio | db/01_creacion_samuel.sql | Relaciones 16 a 31; restricciones 33 a 49, 52 a 64 |
| Llaves foráneas entre bloques | fk_experiencia_promotor, fk_experiencia_guia, fk_experiencia_ruta, fk_incluye_servicio_comercio, fk_credencial_visitante, fk_credencial_servicio_comercio, fk_credencial_validador_comercio, fk_credencial_validador_guia | db/04_fk_entre_bloques.sql | Relaciones 24, 26, 28, 30 |
| Triggers | trg_estado_minimo_municipio, trg_municipio_minimo_parroquia, trg_horario_hito_solape, trg_horario_hito_libre_acceso, trg_hito_requiere_horario, trg_hito_minimo_categoria | db/05_logica_samuel.sql | Restricciones territoriales, horarios y categorías de hitos |
| Triggers | trg_r50_incluye_hito, trg_r50_experiencia_ruta, trg_r50_paso_ruta, trg_r51_experiencia_guia, trg_r51_adscrito, trg_experiencia_minimo_contenido, trg_incluye_servicio_minimo_detalle | db/05_logica_samuel.sql | Restricciones 50, 51 y participación total de experiencias |
| Triggers + funciones | trg_credencial_vencimiento, fn_actualizar_credenciales_vencidas, trg_credencial_experiencia_vigencia_cupo, trg_experiencia_vigencia_y_cupo, trg_credencial_horario_canje, trg_detalle_reserva_solo_servicio, trg_credencial_servicio_minimo_detalle, fn_cupos_disponibles | db/05_logica_samuel.sql | REQ-CRUD-15, cupos, vigencia y horarios de canje |
| Función | fn_anclajes_ra_cercanos | db/05_logica_samuel.sql | REQ-CON-05 (Visor RA por proximidad) |
| Función | fn_verificar_credencial, fn_promociones_vigentes_ruta | db/05_logica_samuel.sql | REQ-CON-07 |
| Función | fn_evaluaciones_ruta, fn_evaluaciones_hito, fn_seguridad_promedio_ruta | db/05_logica_samuel.sql | REQ-CON-04 |
| Función | fn_alerta_seguridad_ruta | db/05_logica_samuel.sql | REQ-FVA-03 |
| Función (reporte) | fn_reporte_afluencia_seguridad | db/05_logica_samuel.sql | REQ-REP-02 |
| Datos de prueba | Estados, municipios, parroquias, categorías, hitos, horarios y anclajes RA | db/09_datos_1_territorio_hitos_samuel.sql | Todas las tablas territoriales, hitos y RA |
| Datos de prueba | Experiencias promocionales, servicios incluidos y credenciales | db/12_datos_4_experiencias_credenciales_samuel.sql | Tablas comerciales y de credenciales |
| Modificaciones | UPDATE y ALTER de ejemplo del bloque 2 | db/14_modificacion.sql | Sección de Samuel |
| Pantalla + API | Delimitación territorial (estados, municipios, parroquias) | src/app/(panel)/territorio, src/app/api/territorio, src/modulos/territorio | I-01, REQ-CRUD-01 |
| Pantalla + API | Catálogo de categorías | src/app/(panel)/categorias, src/app/api/categorias | I-02, REQ-CRUD-03 |
| Pantalla + API | Catálogo y formulario integral de hitos (horarios, categorías y anclajes RA) | src/app/(panel)/hitos, src/app/api/hitos, src/app/api/anclajes-ra | I-03, I-04, REQ-CRUD-03, REQ-CRUD-04, REQ-CRUD-05 |
| Consulta (web) | Visor de realidad aumentada (Google Maps / Street View y proximidad) | src/app/(panel)/realidad-aumentada/visor, src/app/api/realidad-aumentada | V-10, REQ-CON-05 |
| Pantalla + API | Experiencias promocionales | src/app/(panel)/experiencias, src/app/api/experiencias | GC-01, REQ-CRUD-12 |
| Pantalla + API | Comprar credencial, Mis credenciales y Validar/canjear credencial | src/app/(panel)/credenciales, src/app/api/credenciales, src/modulos/comercial | V-07, V-08, GC-02, REQ-CRUD-15, REQ-CON-07 |
| Consulta + Valor agregado (web) | Valoraciones, Promociones vigentes y Alerta de seguridad en detalle de ruta | src/modulos/comercial/componentes/DetalleRutaComercial.jsx, pestañas en src/app/(panel)/rutas/[id] | V-02, REQ-CON-04, REQ-FVA-03 |
| Reporte (web) | Reporte de afluencia, calidad y seguridad percibida | src/app/(panel)/reportes/afluencia, src/app/api/reportes/afluencia | I-11, REQ-REP-02 |

## Andrés Castellanos (C.I. 30.990.283)

Bloque 3: Rutas, Topología Vial y Transporte

| Tipo | Nombre | Archivo | Requisito / restricción |
| --- | --- | --- | --- |
| Tablas | via, nodo, tramo, modo_permitido_tramo, parada, equipamiento_parada, ruta, fija, dinamica, preferencia_transporte_dinamica, clasifica_ruta, paso_ruta, accede_por, cercana_a | db/02_creacion_andres.sql | Relaciones 32 a 45; restricciones 65 a 77, 79 y 88 (parte irreflexiva) |
| Llaves foráneas entre bloques | fk_ruta_municipio, fk_dinamica_visitante, fk_clasifica_ruta_categoria, fk_paso_ruta_hito, fk_accede_por_hito, fk_cercana_a_hito | db/04_fk_entre_bloques.sql | Relaciones 32, 34, 36, 37, 42, 45 |
| Trigger | trg_tramo_correlativo | db/06_logica_andres.sql | Decisión de modelado: num_tramo correlativo por vía |
| Trigger | trg_parada_tramo_cerrado, trg_tramo_cierre_paradas | db/06_logica_andres.sql | Restricción 83 |
| Trigger | trg_parada_distancia, trg_accede_por_distancia, trg_tramo_longitud | db/06_logica_andres.sql | Restricción 84 |
| Trigger | trg_paso_ruta_sin_huecos, trg_paso_ruta_sin_huecos_borrado | db/06_logica_andres.sql | Restricción 78 |
| Trigger | trg_paso_ruta_origen | db/06_logica_andres.sql | Restricción 80 |
| Trigger diferido | trg_paso_ruta_hito_acceso, trg_accede_por_hito_en_ruta | db/06_logica_andres.sql | Restricción 81 |
| Trigger diferido | trg_via_minimo_tramo, trg_tramo_minimo_por_via | db/06_logica_andres.sql | Restricción 88 |
| Trigger diferido | trg_tramo_minimo_modo, trg_modo_permitido_minimo, trg_dinamica_minimo_preferencia, trg_preferencia_minimo | db/06_logica_andres.sql | Restricción 87 |
| Trigger diferido | trg_ruta_fija_o_dinamica, trg_fija_tipo_ruta, trg_dinamica_tipo_ruta | db/06_logica_andres.sql | Restricción 85 |
| Trigger diferido | trg_ruta_minimo_pasos, trg_paso_ruta_minimo | db/06_logica_andres.sql | Restricción 86 |
| Trigger diferido | trg_nodo_en_tramo, trg_tramo_libera_nodos | db/06_logica_andres.sql | Restricción 82 |
| Procedimiento | sp_mover_paso | db/06_logica_andres.sql | Reordenar pasos sin huecos (restricciones 78 y 80) |
| Función | fn_servicios_en_ruta | db/06_logica_andres.sql | REQ-CON-03 |
| Función | fn_paradas_en_ruta | db/06_logica_andres.sql | REQ-CON-06 |
| Función | fn_recomendar_rutas, fn_hito_disponible, fn_dia_semana | db/06_logica_andres.sql | REQ-CON-08 |
| Función | fn_agenda_cultural | db/06_logica_andres.sql | REQ-FVA-01 |
| Vista | vw_desnivel_tramo | db/06_logica_andres.sql | Decisión 12 (desnivel derivado) |
| Vista (reporte) | vw_reporte_infraestructura | db/06_logica_andres.sql | REQ-REP-01 |
| Vista (reporte) | vw_reporte_rendimiento_comercial | db/06_logica_andres.sql | REQ-REP-03 |
| Datos de prueba | Red vial, paradas, rutas fijas y pasos | db/10_datos_2_red_vial_rutas_andres.sql | Todas las tablas del bloque 3 |
| Datos de prueba | Rutas dinámicas | db/15_datos_6_rutas_dinamicas_andres.sql | Ruta dinámica, preferencias y pasos |
| Modificaciones | ALTER y UPDATE de ejemplo, CALL sp_mover_paso | db/14_modificacion.sql | Sección de Andrés |
| Listados | Paginado, búsqueda y orden en el servidor | src/lib/listado.js | Contrato de los listados |
| Utilidades de API | Validación y traducción de errores de la base | src/lib/api.js, src/lib/cliente.js | Mensajes de las reglas del negocio |
| Componente compartido | TablaDatos | src/components/ui/TablaDatos.jsx | Paginado, búsqueda y orden por columnas |
| Pantalla + API | Vías, tramos y nodos | src/app/(panel)/red-vial, src/app/api/vias, tramos, nodos, src/modulos/vialidad | CRUD-02 |
| Pantalla + API | Paradas de transporte | src/app/(panel)/paradas, src/app/api/paradas | CRUD-07 |
| Pantalla + API | Rutas fijas y dinámicas (listado, detalle, editor) | src/app/(panel)/rutas, src/app/api/rutas, src/modulos/rutas | CRUD-06 |
| Consulta (web) | Servicios en ruta, paradas y transbordo | pestañas de src/app/(panel)/rutas/[id] | REQ-CON-03, REQ-CON-06 |
| Consulta (web) | Recomendador de recorridos | src/app/(panel)/rutas/recomendador | REQ-CON-08 |
| Valor agregado (web) | Agenda cultural en ruta | pestaña de src/app/(panel)/rutas/[id] | REQ-FVA-01 |
| Reporte (web) | Estado de la infraestructura e incidencias | src/app/(panel)/reportes/infraestructura | REQ-REP-01 |
| Reporte (web) | Rendimiento comercial y liquidación de credenciales | src/app/(panel)/reportes/rendimiento-comercial | REQ-REP-03 |
