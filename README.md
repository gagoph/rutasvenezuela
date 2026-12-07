# RutasVenezuela — Segunda entrega

Plataforma web de rutas turísticas y culturales de Venezuela.

- **Ambiente de desarrollo:** Next.js (React) con JavaScript, Node.js 20 o superior.
- **Gestor de base de datos:** PostgreSQL en Supabase (lógica en PL/pgSQL, esquema `rutas`).
- **Equipo:** Héctor Gago (C.I. 31.065.384), Samuel Sangroni (C.I. 30.849.206), Andrés Castellanos (C.I. 30.990.283).

## Requisitos previos

- Node.js 20 o superior y npm.
- Cliente `psql` de PostgreSQL (para crear la base desde los scripts).
- Acceso al proyecto de Supabase del equipo.

## Instalación y ejecución

1. Clonar el repositorio y entrar a la carpeta:
   ```bash
   git clone <URL del repo>
   cd rutasvenezuela
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Crear el archivo de variables y completar la cadena de conexión de Supabase (*Connect → Session pooler*), las contraseñas y el secreto de sesión:
   ```bash
   cp .env.example .env.local
   ```
   Por ahora pon la cadena con el usuario `postgres` en `DATABASE_URL_DUENO` y en `DATABASE_URL`.
4. Crear la base de datos completa (tablas, lógica, seguridad y datos de prueba). Se ejecuta con el usuario `postgres` (`DATABASE_URL_DUENO`):
   ```bash
   bash db/ejecutar_todo.sh
   ```
   Después cambia `DATABASE_URL` al usuario de la aplicación: `app_rutas.<ref del proyecto>` con la contraseña `APP_DB_PASSWORD`. Así la app solo puede hacer lo que permite el rol del actor que inició sesión (`db/08_seguridad_hector.sql`).
5. Iniciar la aplicación y abrir http://localhost:3000 :
   ```bash
   npm run dev
   ```

## Usuarios de prueba

Los crea `db/ejecutar_todo.sh` (datos de `db/11_datos_3_actores_hector.sql`). En la pantalla de inicio de sesión se elige el tipo de actor:

| Actor | Datos para entrar | Contraseña | Quién es |
| --- | --- | --- | --- |
| Visitante | Cédula `18456789` | `Rutas2026` | María Fernanda Rodríguez Salas (tiene recorridos, visitas, evaluaciones y credenciales) |
| Guía | RTN `1123-ME`, licencia `GL-2021-0458` | `Rutas2026` | Rosa Elena Dávila Quintero (adscrita a la Ruta del Teleférico) |
| Comercio | RIF `J-40123456-7` | `Rutas2026` | Café Casco Histórico, C.A. |
| Institución | RIF `G-20004567-1` | `Rutas2026` | Fundación Centro Histórico de Caracas |
| Administrador | Usuario `ADMIN_USUARIO` de `.env.local` | `ADMIN_CONTRASENA` de `.env.local` | Administrador del sistema (gestión de actores, A-01) |

- Los 28 usuarios de los datos de prueba (10 visitantes, 5 guías, 8 comercios y 5 instituciones) tienen la contraseña `Rutas2026`, salvo Lukas Schneider (pasaporte `C4F7K21`), que tiene `Berlin2026` porque `db/14_modificacion.sql` la cambia.
- Un visitante nuevo se puede registrar sin sesión con el enlace **Registrarme como visitante** del inicio de sesión (P-02).

## Estructura

- `db/` — scripts SQL en orden de ejecución (eliminación, creación, FK entre bloques, lógica, seguridad, datos, modificación).
- `src/app/` — páginas y rutas de API.
- `src/modulos/` — lógica y componentes de cada módulo.
- `src/components/` y `src/lib/` — piezas compartidas.
- `docs/` — forma de trabajo del equipo, autoría y acuerdos con la profesora.
