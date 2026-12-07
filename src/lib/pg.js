// Autor: Andrés Castellanos (C.I. 30.990.283)
// Adaptador sobre lib/db.js de Héctor para los módulos de vialidad y rutas.
//
// lib/db.js expone consultar(sql, params) que devuelve solo las filas, y transaccion(trabajo) que le da
// al trabajo el cliente de pg. Mis consultas necesitan además rowCount y trabajar con una función q(sql, params)
// que devuelva el resultado completo, así que estas dos funciones lo envuelven SIN modificar db.js:
//   consultar(sql, params)             -> { rows, rowCount }
//   transaccion(async (q) => {...})    -> BEGIN ... COMMIT; q(sql, params) -> { rows, rowCount }
import { ejecutar, transaccion as transaccionBase } from '@/lib/db';

export function consultar(sql, parametros = [], opciones = {}) {
  return ejecutar(sql, parametros, opciones);
}

export function transaccion(trabajo, opciones = {}) {
  return transaccionBase(
    (cliente) => trabajo((sql, parametros = []) => cliente.query(sql, parametros)),
    opciones
  );
}