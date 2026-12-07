# RutasVenezuela — Cómo vamos a trabajar (2da entrega)

Nov 30, 2026 · @victor

## Para qué es este documento

Este documento fija cómo construimos la segunda entrega de RutasVenezuela, que se entrega y se defiende el **8 de diciembre de 2026**. Dice qué usamos, quién hace qué, cómo está organizado el repositorio y cómo subimos los cambios a GitHub.

**Cómo usarlo con tu IA:** pégale este documento completo al empezar cada sesión de trabajo y dile qué tarea vas a hacer. También pásale la sección 5 del documento de la primera entrega (modelo lógico y restricciones de tu bloque), porque ahí están los nombres exactos de tus tablas y atributos. La sección "Reglas para la IA", al final, está escrita para ella.

Equipo: Héctor Gago (C.I. 31.065.384), Samuel Sangroni (C.I. 30.849.206) y Andrés Castellanos (C.I. 30.990.283).

## Stack y decisiones técnicas

Usamos **Next.js (React) con JavaScript** para la web y **Supabase (PostgreSQL)** como gestor. Todos usamos exactamente lo mismo, porque el enunciado exige un ambiente único.

| Pieza | Qué usamos | Por qué |
| --- | --- | --- |
| Frontend | Next.js con App Router, React, Tailwind | Es React y trae el backend incluido: un solo proyecto y un solo `npm run dev` |
| Backend | Rutas de API de Next.js (`src/app/api/...`) | React solo no puede conectarse a la base sin exponer la contraseña |
| Conexión a la base | Librería `pg` con consultas parametrizadas, sin `supabase-js` | Así la app se conecta con los roles que creamos y los privilegios se pueden demostrar |
| Gestor | PostgreSQL en Supabase, esquema propio `rutas` | Supabase publica el esquema `public` por su API; el nuestro queda aparte |
| Lógica de negocio | PL/pgSQL: constraints, triggers, funciones y procedimientos | Es lo que se evalúa; la app solo llama a la base |
| Reportes | Nativos en la app (páginas de reporte con opción de imprimir o guardar en PDF) | El enunciado los permite "integrados de forma nativa" |
| Repositorio | GitHub, una rama por tarea y Pull Request a `main` | Historial progresivo y a nombre de cada uno |

Tres reglas que no se negocian:

- **Las reglas del negocio viven en la base.** Si una regla está en el modelo lógico (por ejemplo, "la fecha de vencimiento es posterior a la de activación"), se implementa con un CHECK, un trigger o una función. La validación en React es solo para comodidad del usuario.
- **Nada se crea desde el panel de Supabase.** Toda tabla, función o dato sale de un archivo `.sql` del repositorio que luego se ejecuta. Lo que se hace a mano en el panel no deja commit.
- **La contraseña de la base nunca se sube.** Va en un archivo `.env.local` de cada uno; en el repo solo existe `.env.example`.

Pendiente: confirmar por escrito con la profesora que acepta PL/pgSQL (el anuncio dice "PL/SQL"). Cuando responda, se anota en `docs/acuerdos_con_profesora.md`.

## Qué hace cada uno

Cada uno hace su módulo en todas las capas: sus tablas, su lógica en la base, sus rutas de API, sus pantallas y sus reportes. El reparto es el de la matriz 3.2 y la autoría 3.4 de la primera entrega.

|  | Héctor Gago | Samuel Sangroni | Andrés Castellanos |
| --- | --- | --- | --- |
| Tablas (15 / 16 / 14) | USUARIO, VISITANTE, ACCESIBILIDAD\_VISITANTE, GUIA, ESPECIALIDAD\_GUIA, IDIOMA\_GUIA, ADSCRITO, COMERCIO, HORARIO\_COMERCIO, INSTITUCION, INCIDENCIA, PRORROGA\_INCIDENCIA, RECORRIDO, VISITA, EVALUACION | ESTADO, MUNICIPIO, PARROQUIA, CATEGORIA, HITO, HORARIO\_HITO, CLASIFICA, EVENTO, PUNTO\_ANCLAJE, HIPERVINCULO\_ANCLAJE, EXPERIENCIA, INCLUYE\_HITO, INCLUYE\_SERVICIO, DETALLE\_INCLUYE\_SERVICIO, CREDENCIAL, DETALLE\_RESERVA\_SERVICIO | RUTA, FIJA, DINAMICA, PREFERENCIA\_TRANSPORTE\_DINAMICA, CLASIFICA\_RUTA, PASO\_RUTA, VIA, NODO, TRAMO, MODO\_PERMITIDO\_TRAMO, ACCEDE\_POR, PARADA, EQUIPAMIENTO\_PARADA, CERCANA\_A |
| Restricciones del modelo lógico | 1 a 32 (sección 5.2.1) | 33 a 64 (sección 5.2.2) | 65 a 88 (sección 5.2.3) |
| CRUD | 08 visitantes, 09 guías, 10 comercios, 11 instituciones, 13 incidencias, 14 recorridos y evaluaciones, 16 login | 01 territorio, 03 hitos y categorías, 04 eventos, 05 puntos de anclaje, 12 experiencias, 15 credenciales | 02 red de vías, 06 rutas, 07 paradas |
| Consultas | CON-01 ficha de hito, CON-02 rutas por región y categoría | CON-04 valoraciones, CON-05 realidad aumentada, CON-07 credenciales y promociones | CON-03 servicios y tiempos de llegada, CON-06 transbordos, CON-08 recomendador |
| Valor agregado | FVA-02 aviso por correo | FVA-03 alerta de seguridad | FVA-01 agenda cultural |
| Reportes | REP-04 desempeño de guías, REP-05 hoja de ruta | REP-02 afluencia y seguridad | REP-01 infraestructura, REP-03 rendimiento comercial |
| Compartido | Esqueleto, conexión a la base, login y sesión, seguridad (roles, usuarios, GRANT) | — | Componente de tabla con paginado, búsqueda y orden |

Samuel va primero con territorio, categorías e hitos, porque las tablas de Héctor y Andrés apuntan a ellas.

## Arquitectura del repositorio

El código de cada módulo vive en su propia carpeta, así cada uno toca casi siempre archivos distintos y no hay choques al unir ramas. Lo compartido está en `components/ui` y `lib`.

```
rutasvenezuela/
├── README.md                      ← cómo instalar, crear la base y ejecutar
├── .env.example                   ← plantilla de variables, sin contraseñas
├── .gitignore
├── package.json
├── docs/
│   ├── COMO_TRABAJAMOS.md         ← este documento
│   ├── autoria.md                 ← quién hizo cada script, trigger, función y reporte
│   └── acuerdos_con_profesora.md
├── db/
│   ├── ejecutar_todo.sh           ← corre todos los scripts en orden con psql
│   ├── 00_eliminacion.sql         ← DROP de todo (una sección por autor)
│   ├── 01_creacion_samuel.sql     ← CREATE TABLE + constraints del bloque 2
│   ├── 02_creacion_andres.sql     ← bloque 3
│   ├── 03_creacion_hector.sql     ← bloque 1
│   ├── 04_fk_entre_bloques.sql    ← ALTER TABLE ... ADD FOREIGN KEY (una sección por autor)
│   ├── 05_logica_samuel.sql       ← funciones, procedimientos y triggers
│   ├── 06_logica_andres.sql
│   ├── 07_logica_hector.sql
│   ├── 08_seguridad_hector.sql    ← roles, usuarios, privilegios de sistema y de objetos
│   ├── 09_datos_1_territorio_hitos_samuel.sql
│   ├── 10_datos_2_red_vial_rutas_andres.sql
│   ├── 11_datos_3_actores_hector.sql
│   ├── 12_datos_4_experiencias_credenciales_samuel.sql
│   ├── 13_datos_5_recorridos_incidencias_hector.sql
│   └── 14_modificacion.sql        ← UPDATE y ALTER de ejemplo (una sección por autor)
└── src/
    ├── app/                       ← páginas y rutas de API (Next.js)
    │   ├── layout.js              ← el que genera create-next-app
    │   ├── page.js                ← redirige al login (reemplaza el de create-next-app)
    │   ├── login/page.jsx
    │   ├── (panel)/               ← todo lo que requiere sesión; layout con menú
    │   │   ├── layout.jsx
    │   │   ├── ...una carpeta por pantalla (ver la tabla de rutas)
    │   └── api/
    │       └── ...una carpeta por recurso: route.js y [id]/route.js
    ├── components/
    │   ├── ui/                    ← compartidos: TablaDatos, Formulario, Modal, Aviso
    │   └── layout/                ← Menu, Encabezado
    ├── lib/
    │   ├── db.js                  ← pool de pg y función consultar()
    │   ├── sesion.js              ← sesión del actor y rol con el que se consulta
    │   └── listado.js             ← helper de paginado, búsqueda y orden en SQL
    └── modulos/                   ← la lógica y los componentes propios de cada módulo
        ├── actores/               (Héctor)
        ├── incidencias/           (Héctor)
        ├── calidad/               (Héctor: recorridos, visitas, evaluaciones)
        ├── territorio/            (Samuel: estados, municipios, parroquias, categorías, hitos, eventos)
        ├── realidad-aumentada/    (Samuel)
        ├── comercial/             (Samuel: experiencias, credenciales)
        ├── rutas/                 (Andrés)
        └── vialidad/              (Andrés: vías, nodos, tramos, paradas)
```

Dentro de cada carpeta de `modulos/` va un `consultas.js` (las llamadas SQL del módulo, solo del lado del servidor) y una carpeta `componentes/` con los formularios y las vistas propias.

### Pantallas y dueños

| Ruta | Qué es | Dueño |
| --- | --- | --- |
| `/login` | Inicio de sesión de los cuatro actores (CRUD-16) | Héctor |
| `/perfil` | Mi perfil y cambio de contraseña | Héctor |
| `/visitantes`, `/guias`, `/comercios`, `/instituciones` | CRUD de actores (08 a 11) | Héctor |
| `/incidencias`, `/incidencias/[id]` | Bandeja y detalle, confirmación, prórroga y cierre (CRUD-13, FVA-02) | Héctor |
| `/recorridos`, `/evaluaciones` | Historial y reseñas (CRUD-14) | Héctor |
| `/consultas/ficha-hito`, `/consultas/rutas-por-region` | CON-01 y CON-02 | Héctor |
| `/reportes/desempeno-guias`, `/reportes/hoja-de-ruta` | REP-04 y REP-05 | Héctor |
| `/territorio`, `/categorias` | Estados, municipios, parroquias y categorías (CRUD-01, 03) | Samuel |
| `/hitos`, `/hitos/[id]` | Hitos con horarios y eventos (CRUD-03, 04) | Samuel |
| `/realidad-aumentada/anclajes`, `/realidad-aumentada/visor` | CRUD-05 y CON-05 | Samuel |
| `/experiencias` | Experiencias promocionales (CRUD-12) | Samuel |
| `/credenciales`, `/credenciales/validar` | Emisión, canje y verificación (CRUD-15, CON-07) | Samuel |
| `/reportes/afluencia` | REP-02 | Samuel |
| `/rutas`, `/rutas/[id]`, `/rutas/recomendador` | Rutas, su detalle por pestañas y CON-08 | Andrés |
| `/red-vial`, `/paradas` | Vías, nodos, tramos y paradas (CRUD-02, 07) | Andrés |
| `/reportes/infraestructura`, `/reportes/rendimiento-comercial` | REP-01 y REP-03 | Andrés |

La página `/rutas/[id]` es de Andrés, pero algunas de sus pestañas son de Samuel: Evaluaciones (CON-04), Promociones (CON-07) y el aviso de seguridad (FVA-03). Samuel los hace como componentes en `modulos/comercial/componentes/` y Andrés solo los importa. La regla general: un componente vive en la carpeta de quien lo hizo, aunque se muestre en la página de otro.

## Cómo trabajamos en GitHub

La profesora no evalúa un repositorio sin commits progresivos de cada integrante. Por eso **cada uno hace commits desde su propia cuenta, todos los días, hasta el 8 de diciembre**, aunque sean avances pequeños.

**Una sola vez, en cada computadora:**

```bash
git config --global user.name "Tu Nombre"
git config --global user.email "el-correo-de-tu-cuenta-de-github"
git clone <URL del repo>
cd rutasvenezuela
npm install
cp .env.example .env.local    # y poner ahí la cadena de conexión de Supabase
```

Si el correo de `git config` no está registrado en tu cuenta de GitHub, tus commits no aparecen a tu nombre.

**Cada tarea:**

1. Actualiza `main`: `git checkout main` y `git pull`.
2. Crea una rama para la tarea: `git checkout -b samuel/tablas-territorio`. El formato es `nombre/tarea-corta`.
3. Trabaja y haz commits pequeños, cada vez que algo funcione: `git add .` y `git commit -m "db(territorio): crear tablas estado, municipio y parroquia"`.
4. Sube la rama: `git push -u origin samuel/tablas-territorio`.
5. Abre un Pull Request hacia `main` en GitHub. Otro integrante le da un vistazo y se hace el merge el mismo día; no dejen PR abiertos más de 24 horas.
6. Después del merge, vuelve al paso 1.

**Mensajes de commit:** `tipo(módulo): qué se hizo`, en español y en presente.

| Tipo | Para qué | Ejemplo |
| --- | --- | --- |
| `db` | Scripts SQL: tablas, constraints, triggers, funciones, datos | `db(hitos): trigger de nombre único por parroquia` |
| `feat` | Pantallas, rutas de API, funcionalidades | `feat(credenciales): pantalla de canje` |
| `fix` | Corrección de un error | `fix(rutas): orden de los pasos al editar` |
| `docs` | README, autoría, este documento | `docs: pasos para crear la base` |
| `chore` | Configuración, dependencias, estructura | `chore: instalar pg` |

**Para no pisarse:**

- Cada uno edita sus propios archivos. Los compartidos (`00_eliminacion.sql`, `04_fk_entre_bloques.sql`, `14_modificacion.sql`, `components/ui`, `lib`, el menú) tienen una sección por autor: escribe solo en la tuya.
- Si necesitas cambiar algo compartido que hizo otro (por ejemplo, la tabla de Andrés), avísale por el grupo antes y hazlo en un PR aparte.
- Nunca hagas `git push --force` sobre `main`, y nunca subas `.env.local`.
- Si `git pull` te da un conflicto y no sabes resolverlo, no borres nada: pide ayuda en el grupo.

## Base de datos

La base se reconstruye desde cero en cualquier momento con `bash db/ejecutar_todo.sh`, que corre los scripts de `db/` en orden numérico. Si un script falla, el proceso se detiene y muestra el error.

**Orden y por qué:**

1. `00` borra todo.
2. `01` a `03`: cada uno crea sus tablas **sin las llaves foráneas que apuntan a tablas de otro bloque**. Así nadie espera a que el otro termine.
3. `04` agrega esas FK entre bloques con `ALTER TABLE` (por ejemplo, COMERCIO → TRAMO, PASO\_RUTA → HITO, CREDENCIAL → VISITANTE). Las FK dentro del propio bloque sí van en el `CREATE TABLE`.
4. `05` a `07`: la lógica de cada bloque.
5. `08`: la seguridad.
6. `09` a `13`: los datos de prueba, en un orden fijo porque se necesitan entre sí: territorio e hitos (Samuel), red vial y rutas (Andrés), actores (Héctor), experiencias y credenciales (Samuel), y por último recorridos, visitas, evaluaciones e incidencias (Héctor).
7. `14`: modificaciones de ejemplo.

**Convenciones**

| Qué | Formato | Ejemplo |
| --- | --- | --- |
| Esquema | todo dentro de `rutas`; cada script empieza con `SET search_path TO rutas;` | — |
| Tablas y columnas | minúsculas y `snake_case`, con los nombres del modelo lógico | `punto_anclaje`, `fecha_vencimiento` |
| Llave primaria / foránea | `pk_<tabla>` / `fk_<tabla>_<tabla_referida>` | `fk_paso_ruta_hito` |
| Única / check | `uq_<tabla>_<columnas>` / `ck_<tabla>_<regla>` | `ck_experiencia_fechas` |
| Trigger y su función | `trg_<tabla>_<acción>` y `fn_trg_<tabla>_<acción>` | `trg_credencial_canje_unico` |
| Función / procedimiento | `fn_<qué_hace>` / `sp_<qué_hace>` | `fn_anclajes_cercanos`, `sp_canjear_credencial` |
| Vista | `vw_<qué_muestra>` | `vw_reporte_afluencia` |

**Autoría:** cada archivo empieza con un encabezado, y en los archivos compartidos cada sección lleva el suyo:

```sql
-- =============================================
-- Autor: Samuel Sangroni (C.I. 30.849.206)
-- Bloque 2: Territorio, Hitos, Realidad Aumentada, Experiencias y Credenciales
-- Contenido: creación de tablas y constraints
-- =============================================
```

Cada restricción del modelo lógico lleva un comentario con su número, por ejemplo `-- Restricción 47`, para poder mostrarla en la defensa. Al terminar, anota en `docs/autoria.md` qué triggers, funciones, procedimientos y reportes hiciste.

**Datos de prueba:** cada tabla con datos venezolanos reales y coherentes: estados, municipios y parroquias reales, hitos que existen (Panteón Nacional, casco colonial de Coro, Teleférico de Mérida), coordenadas reales y fechas alrededor de 2026. Sin el script de datos la profesora no revisa el proyecto.

**Conexión:** en Supabase, *Connect* → *Session pooler*, copiar la cadena de conexión y ponerla en `.env.local` como `DATABASE_URL_DUENO` (usuario `postgres`): la usan `psql` y `ejecutar_todo.sh`. La app usa `DATABASE_URL` con el usuario `app_rutas.<ref>` y la contraseña `APP_DB_PASSWORD`, que crea `08_seguridad_hector.sql`; cada consulta pasa por `ejecutar`/`consultar`/`transaccion` de `lib/db.js`, que aplican el rol del actor (nunca `pool.query` directo).

## Frontend y backend

Todas las pantallas siguen el mismo patrón, de modo que hacer una nueva es copiar la estructura de otra ya hecha. El esqueleto trae el layout, el menú, el login, la conexión a la base y la tabla compartida; después cada uno llena sus páginas.

**Cómo se agrega un CRUD (ejemplo: hitos)**

1. **Base:** la tabla, sus constraints y triggers ya existen en los scripts de `db/`.
2. **Consultas** en `src/modulos/territorio/consultas.js`: funciones como `listarHitos()`, `obtenerHito(id)`, `crearHito(datos)`, `actualizarHito(id, datos)` y `eliminarHito(id)`. Usan `consultar()` de `lib/db.js`, siempre con parámetros (`$1`, `$2`) y nunca concatenando texto del usuario.
3. **API** en `src/app/api/hitos/route.js` (GET para listar, POST para crear) y `src/app/api/hitos/[id]/route.js` (GET, PUT, DELETE). Solo llaman a las funciones de `consultas.js` y devuelven JSON.
4. **Pantalla** en `src/app/(panel)/hitos/page.jsx`: usa `<TablaDatos>` para el listado y un formulario de `modulos/territorio/componentes/` para crear y editar.
5. **Menú:** se agrega la entrada en `components/layout/Menu.jsx`, en la sección del módulo.

**Contrato de los listados (igual para todas las tablas)**

La profesora exige paginado, búsqueda y orden por columnas en toda tabla. Se hace en el servidor, con el helper de `lib/listado.js`:

```
GET /api/hitos?pagina=1&tamano=10&buscar=coro&orden=nombre&dir=asc
→ { "filas": [ ... ], "total": 57 }
```

- `orden` solo acepta las columnas que cada módulo declare como permitidas; cualquier otra se ignora. Esto evita inyección SQL por el `ORDER BY`.
- `buscar` filtra con `ILIKE` sobre las columnas de texto que declare el módulo.
- `<TablaDatos>` recibe la URL de la API y la lista de columnas, y se encarga del resto.

**Errores de la base:** cuando un CHECK o un trigger rechaza algo, la API devuelve el mensaje con estado 400 y la pantalla lo muestra. Por eso los triggers deben lanzar mensajes claros en español, por ejemplo `RAISE EXCEPTION 'La fecha de vencimiento debe ser posterior a la de activación';`.

**Sesión y roles:** el login llama a una función de la base que verifica identificador y contraseña (guardada con `pgcrypto`). La sesión guarda el tipo de actor. Cada consulta se ejecuta con el rol de ese actor (`SET LOCAL ROLE rol_visitante`, por ejemplo), así los privilegios sobre objetos que define Héctor se aplican de verdad y se pueden demostrar en la defensa. Los detalles los fija Héctor en `lib/sesion.js` y `08_seguridad_hector.sql`.

**Reportes:** cada reporte es una página con filtros arriba, los datos de una vista o función SQL y un botón "Imprimir / PDF" (`window.print()` con estilos de impresión).

## Reglas para la IA

Si eres una IA ayudando a un integrante de este equipo, sigue estas reglas:

1. Pregunta quién es tu usuario (Héctor, Samuel o Andrés) y trabaja solo en sus tablas, sus carpetas de `src/modulos/`, sus páginas y sus scripts, según las tablas de este documento.
2. Usa los nombres exactos de tablas y atributos del modelo lógico de la primera entrega (sección 5), en minúsculas y `snake_case`. Si no los tienes, pídelos; no los inventes.
3. Escribe en PL/pgSQL (PostgreSQL), no en PL/SQL de Oracle. Todo dentro del esquema `rutas`.
4. Pon las reglas del negocio en la base (CHECK, trigger, función o procedimiento), con mensajes de error claros en español. La validación en React es solo adicional.
5. Sigue los patrones de las secciones "Frontend y backend" y "Base de datos": `consultas.js` + ruta de API + página con `<TablaDatos>`, y el contrato de listados `pagina / tamano / buscar / orden / dir`.
6. Consultas siempre parametrizadas (`$1`, `$2`). Nunca concatenes texto del usuario en SQL.
7. No modifiques archivos compartidos (`components/ui`, `lib`, el menú, los scripts `00`, `04` y `14`) fuera de la sección de tu usuario. Si hace falta, dile que lo coordine con el dueño.
8. No agregues dependencias nuevas sin que tu usuario lo consulte con el equipo. No uses `supabase-js` ni un ORM.
9. Pon el encabezado de autoría en cada archivo SQL y el número de restricción del modelo lógico junto a cada constraint o trigger.
10. Trabaja en pasos pequeños y sugiere un commit (con mensaje en el formato del equipo) cada vez que algo funcione. El commit lo hace tu usuario desde su cuenta.
11. Explica lo que escribes. Tu usuario tiene que defender su código en persona ante la profesora.
12. Nunca pongas contraseñas ni la cadena de conexión en el código: van en `.env.local`.
