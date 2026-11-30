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
3. Crear el archivo de variables y completar la cadena de conexión de Supabase (*Connect → Session pooler*):
   ```bash
   cp .env.example .env.local
   ```
4. Crear la base de datos completa (tablas, lógica, seguridad y datos de prueba):
   ```bash
   bash db/ejecutar_todo.sh
   ```
5. Iniciar la aplicación y abrir http://localhost:3000 :
   ```bash
   npm run dev
   ```

## Usuarios de prueba

_Pendiente: se completa cuando estén los datos de prueba (un usuario por tipo de actor)._

## Estructura

- `db/` — scripts SQL en orden de ejecución (eliminación, creación, FK entre bloques, lógica, seguridad, datos, modificación).
- `src/app/` — páginas y rutas de API.
- `src/modulos/` — lógica y componentes de cada módulo.
- `src/components/` y `src/lib/` — piezas compartidas.
- `docs/` — forma de trabajo del equipo, autoría y acuerdos con la profesora.
