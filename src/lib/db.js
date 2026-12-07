// Autor: Héctor Gago (C.I. 31.065.384)
// Conexión a PostgreSQL (Supabase) con pg. Solo se usa del lado del servidor
// (consultas.js de cada módulo y rutas de API), nunca desde un componente 'use client'.
//
// Roles (db/08_seguridad_hector.sql): la app se conecta como app_rutas, que es NOINHERIT
// y por sí solo no puede leer ni escribir nada. Cada consulta se hace dentro de una
// transacción que primero ejecuta  SET LOCAL ROLE <rol del actor con sesión>
// (rol_visitante, rol_guia, ..., o rol_anonimo sin sesión). SET LOCAL dura solo hasta el
// COMMIT, así la conexión vuelve al pool limpia para la siguiente petición.
//
// Si DATABASE_URL usa otro usuario (por ejemplo postgres, mientras se desarrolla), no se
// cambia de rol: las consultas funcionan igual, pero sin aplicar los privilegios del actor.
import { Pool } from 'pg';
import { rolActual } from '@/lib/sesion';

// En desarrollo Next.js recarga los módulos en cada cambio; guardamos el pool en
// globalThis para no abrir un pool nuevo (y conexiones de más) en cada recarga.
const global = globalThis;

export const pool =
  global._poolRutas ??
  new Pool({
    connectionString: process.env.DATABASE_URL, // va en .env.local, nunca en el código
    ssl: { rejectUnauthorized: false }, // Supabase exige conexión cifrada
    max: 5,
  });

if (process.env.NODE_ENV !== 'production') global._poolRutas = pool;

// Cada conexión nueva trabaja dentro de nuestro esquema, así las consultas
// pueden escribir "visitante" en lugar de "rutas.visitante".
pool.on('connect', (cliente) => cliente.query('SET search_path TO rutas'));

// ¿La app entra como app_rutas? En Supabase el usuario del pooler es "app_rutas.<ref>".
export const USA_ROLES = /:\/\/app_rutas[.:@]/.test(process.env.DATABASE_URL ?? '');

// Únicos roles que se pueden poner en SET LOCAL ROLE. El nombre de un rol no puede ir como
// parámetro ($1), así que se valida contra esta lista antes de escribirlo en el SQL.
const ROLES_PERMITIDOS = new Set([
  'rol_anonimo', 'rol_visitante', 'rol_guia', 'rol_comercio', 'rol_institucion', 'rol_admin',
]);

/**
 * Abre una transacción, aplica el rol y ejecuta el trabajo. Si algo falla, se deshace todo.
 * opciones.rol: fuerza un rol (por ejemplo 'rol_anonimo' en el inicio de sesión).
 */
async function conRol(trabajo, { rol } = {}) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    if (USA_ROLES) {
      const rolConsulta = rol ?? (await rolActual());
      if (!ROLES_PERMITIDOS.has(rolConsulta)) throw new Error(`Rol no permitido: ${rolConsulta}`);
      await cliente.query(`SET LOCAL ROLE ${rolConsulta}`);
    }
    const resultado = await trabajo(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }
}

/**
 * Ejecuta una consulta parametrizada con el rol del actor y devuelve el resultado
 * completo de pg ({ rows, rowCount, ... }).
 */
export async function ejecutar(sql, parametros = [], opciones = {}) {
  if (!USA_ROLES) return pool.query(sql, parametros); // sin app_rutas no se cambia de rol
  return conRol((cliente) => cliente.query(sql, parametros), opciones);
}

/**
 * Ejecuta una consulta parametrizada y devuelve las filas.
 * Ejemplo: consultar('SELECT * FROM visitante WHERE id_usuario = $1', [id])
 * Nunca concatenes texto del usuario dentro del SQL: va siempre en `parametros`.
 */
export async function consultar(sql, parametros = [], opciones = {}) {
  const { rows } = await ejecutar(sql, parametros, opciones);
  return rows;
}

/**
 * Ejecuta varias consultas en una sola transacción, con el rol del actor.
 * Si algo falla, se deshace todo.
 * Ejemplo:
 *   await transaccion(async (c) => {
 *     await c.query('INSERT INTO usuario ...', [...]);
 *     await c.query('INSERT INTO visitante ...', [...]);
 *   });
 */
export async function transaccion(trabajo, opciones = {}) {
  return conRol(trabajo, opciones);
}
