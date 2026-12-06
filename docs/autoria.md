# Autoría

Cada integrante anota aquí lo que desarrolló. Se actualiza en el mismo commit en que se agrega el trabajo.

## Héctor Gago (C.I. 31.065.384)

Bloque 1: Actores, Incidencias, Recorridos, Visitas y Evaluaciones

| Tipo | Nombre | Archivo | Requisito / restricción |
| --- | --- | --- | --- |
| | | | |

## Samuel Sangroni (C.I. 30.849.206)

Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales

| Tipo | Nombre | Archivo | Requisito / restricción |
| --- | --- | --- | --- |
| | | | |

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
