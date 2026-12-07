'use client';
// Autor: Héctor Gago (C.I. 31.065.384) — formulario de comercio o aliado comercial (CRUD-10)
import { useEffect, useId, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import useOpciones from '@/components/ui/useOpciones';
import { Campo, estiloInput, estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';

// estiloInput trae w-full, que le gana a w-36/w-32: en las filas (horarios, accesibilidad) se usa sin él
const estiloCorto = estiloInput.replace('w-full', '');
import { llamar } from '@/lib/cliente';
import CamposContrasena, { revisarContrasena } from './CamposContrasena';

export const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const VACIO = {
  rif: '', razon_social: '', categoria_com: '', aforo: '', num_permiso_san: '', cuenta_bancaria: '',
  latitud: '', longitud: '', elevacion: '', tramo: '', distancia_inicio: '0',
  horarios: [{ dia_semana: 'lunes', hora_apert: '08:00', hora_cierr: '17:00' }],
  contrasena: '', confirmacion: '',
};

// La API devuelve cod_via y num_tramo; el formulario los junta en un solo <select> ("1|2")
const aFormulario = (c) => ({ ...VACIO, ...c, tramo: `${c.cod_via}|${c.num_tramo}`, contrasena: '', confirmacion: '' });

// perfil = true: lo usa "Mi perfil" (modulos/perfil) para que el actor edite sus propios datos.
// Ahí no se muestra la contraseña (tiene su propia sección, que pide la actual) y Cancelar es opcional.
export default function FormComercio({ inicial, urlRegistro, onGuardado, onCancelar, perfil = false }) {
  const editando = Boolean(inicial);
  const [f, setF] = useState(inicial ? aFormulario(inicial) : VACIO);
  const [categorias, setCategorias] = useState([]);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const tramos = useOpciones('tramos'); // lista de Andrés: /api/opciones/tramos
  const idCategorias = useId();
  const poner = (campo, valor) => setF((x) => ({ ...x, [campo]: valor }));
  const cambiar = (campo) => (e) => poner(campo, e.target.value);

  useEffect(() => {
    llamar('/api/comercios/opciones').then((r) => r.ok && setCategorias(r.datos.categorias));
  }, []);

  const tramoElegido = tramos.find((t) => `${t.cod_via}|${t.num_tramo}` === f.tramo);

  // Filas del horario comercial (atributo multivaluado)
  const cambiarHorario = (i, campo, valor) =>
    poner('horarios', f.horarios.map((h, j) => (j === i ? { ...h, [campo]: valor } : h)));
  const agregarHorario = () => {
    const ultimo = f.horarios.at(-1) ?? VACIO.horarios[0];
    const siguiente = DIAS_SEMANA[(DIAS_SEMANA.indexOf(ultimo.dia_semana) + 1) % 7];
    poner('horarios', [...f.horarios, { ...ultimo, dia_semana: siguiente }]);
  };
  const quitarHorario = (i) => poner('horarios', f.horarios.filter((_, j) => j !== i));

  async function guardar(e) {
    e.preventDefault();
    const problema = revisarContrasena(f) ?? (!f.tramo ? 'Seleccione el tramo donde se encuentra el comercio' : null);
    if (problema) return setError(problema);
    setError(null);
    setEnviando(true);
    const [cod_via, num_tramo] = f.tramo.split('|');
    const { confirmacion: _c, tramo: _t, ...resto } = f;
    const r = await llamar(editando ? urlRegistro : '/api/comercios', editando ? 'PUT' : 'POST', { ...resto, cod_via, num_tramo });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Comercio actualizado' : 'Comercio creado', r.datos);
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="RIF" ayuda={editando ? 'No se puede cambiar' : 'Formato J-12345678-9. Un RIF no puede ser a la vez comercio e institución (Restricción 16)'}>
          <input className={estiloInput} value={f.rif} onChange={cambiar('rif')} disabled={editando} required maxLength={15} />
        </Campo>
        <Campo etiqueta="Razón social" ayuda="No puede repetirse (Restricción 15)">
          <input className={estiloInput} value={f.razon_social} onChange={cambiar('razon_social')} required maxLength={150} />
        </Campo>
        <Campo etiqueta="Categoría comercial" ayuda="Lista abierta: elija una sugerencia o escriba otra">
          <input list={idCategorias} className={estiloInput} value={f.categoria_com} onChange={cambiar('categoria_com')} required maxLength={60} />
          <datalist id={idCategorias}>{categorias.map((c) => <option key={c} value={c} />)}</datalist>
        </Campo>
        <Campo etiqueta="Aforo (personas)" ayuda="Mayor que 0 (Restricción 5)">
          <input type="number" step="1" className={estiloInput} value={f.aforo} onChange={cambiar('aforo')} required />
        </Campo>
        <Campo etiqueta="N.º de permiso sanitario" ayuda="No puede repetirse entre comercios (Restricción 15)">
          <input className={estiloInput} value={f.num_permiso_san} onChange={cambiar('num_permiso_san')} required maxLength={30} />
        </Campo>
        <Campo etiqueta="Cuenta bancaria" ayuda="20 dígitos">
          <input inputMode="numeric" className={estiloInput} value={f.cuenta_bancaria} onChange={cambiar('cuenta_bancaria')} required maxLength={20} />
        </Campo>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-gray-700">Ubicación</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo etiqueta="Latitud" ayuda="Entre −90 y 90 (Restricción 7)">
            <input type="number" step="any" className={estiloInput} value={f.latitud} onChange={cambiar('latitud')} required />
          </Campo>
          <Campo etiqueta="Longitud" ayuda="Entre −180 y 180 (Restricción 7)">
            <input type="number" step="any" className={estiloInput} value={f.longitud} onChange={cambiar('longitud')} required />
          </Campo>
          <Campo etiqueta="Elevación (m s. n. m.)">
            <input type="number" step="any" className={estiloInput} value={f.elevacion} onChange={cambiar('elevacion')} required />
          </Campo>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Tramo donde se encuentra">
            <select className={estiloInput} value={f.tramo} onChange={cambiar('tramo')} required>
              <option value="">— Seleccione —</option>
              {tramos.map((t) => (
                <option key={`${t.cod_via}|${t.num_tramo}`} value={`${t.cod_via}|${t.num_tramo}`}>
                  Vía {t.cod_via}{t.via_nombre ? ` · ${t.via_nombre}` : ''} · tramo {t.num_tramo} ({Number(t.longitud)} m)
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Distancia desde el inicio del tramo (m)"
            ayuda={`Entre 0 y ${tramoElegido ? `${Number(tramoElegido.longitud)} m, la longitud del tramo` : 'la longitud del tramo'} (Restricción 14)`}>
            <input type="number" step="any" className={estiloInput} value={f.distancia_inicio} onChange={cambiar('distancia_inicio')} required />
          </Campo>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-gray-700">Horario comercial</legend>
        <p className="text-xs text-gray-500">
          Al menos uno (Restricción 28). La apertura es anterior al cierre (Restricción 12) y los horarios de un mismo día no se solapan (Restricción 13).
        </p>
        {f.horarios.map((h, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <select aria-label={`Día del horario ${i + 1}`} className={`${estiloCorto} w-36`} value={h.dia_semana}
              onChange={(e) => cambiarHorario(i, 'dia_semana', e.target.value)}>
              {DIAS_SEMANA.map((d) => <option key={d}>{d}</option>)}
            </select>
            <input type="time" aria-label={`Apertura del horario ${i + 1}`} className={`${estiloCorto} w-32`} value={h.hora_apert}
              onChange={(e) => cambiarHorario(i, 'hora_apert', e.target.value)} required />
            <span className="self-center text-sm text-gray-500">a</span>
            <input type="time" aria-label={`Cierre del horario ${i + 1}`} className={`${estiloCorto} w-32`} value={h.hora_cierr}
              onChange={(e) => cambiarHorario(i, 'hora_cierr', e.target.value)} required />
            <button type="button" className={estiloBotonSecundario} onClick={() => quitarHorario(i)}>Quitar</button>
          </div>
        ))}
        <button type="button" className={estiloBotonSecundario} onClick={agregarHorario}>+ Agregar horario</button>
      </fieldset>

      {!perfil && (
        <div className="grid gap-3 sm:grid-cols-2">
          <CamposContrasena editando={editando} valor={f.contrasena} confirmacion={f.confirmacion} onCambiar={poner} />
        </div>
      )}

      <div className="flex justify-end gap-2">
        {onCancelar && <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>}
        <button type="submit" disabled={enviando} className={estiloBoton}>
          {enviando ? 'Guardando…' : perfil ? 'Guardar cambios' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
