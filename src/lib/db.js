// Autor: Héctor Gago (C.I. 31.065.384)
// Conexión a PostgreSQL (Supabase) con pg. Solo se usa del lado del servidor
// (consultas.js de cada módulo y rutas de API), nunca desde un componente 'use client'.
import { Pool } from 'pg';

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

/**
 * Ejecuta una consulta parametrizada y devuelve las filas.
 * Ejemplo: consultar('SELECT * FROM visitante WHERE id_usuario = $1', [id])
 * Nunca concatenes texto del usuario dentro del SQL: va siempre en `parametros`.
 */
export async function consultar(sql, parametros = []) {
  const { rows } = await pool.query(sql, parametros);
  return rows;
}

/**
 * Ejecuta varias consultas en una sola transacción. Si algo falla, se deshace todo.
 * Ejemplo:
 *   await transaccion(async (c) => {
 *     await c.query('INSERT INTO usuario ...', [...]);
 *     await c.query('INSERT INTO visitante ...', [...]);
 *   });
 * Más adelante lib/sesion.js la usará para aplicar SET LOCAL ROLE con el rol del actor.
 */
export async function transaccion(trabajo) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await trabajo(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}
