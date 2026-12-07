'use client';
// Autor: Héctor Gago (C.I. 31.065.384) — formulario de visitante (CRUD-08, mismos campos de P-02)
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput, estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';

// estiloInput trae w-full, que le gana a w-36/w-32: en las filas (horarios, accesibilidad) se usa sin él
const estiloCorto = estiloInput.replace('w-full', '');
import { llamar } from '@/lib/cliente';
import CamposContrasena, { revisarContrasena } from './CamposContrasena';

export const TIPOS_DOCUMENTO = ['cédula', 'pasaporte'];
export const GRUPOS_SANGUINEOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const TIPOS_ACCESIBILIDAD = ['física', 'sensorial'];

const VACIO = {
  tipo_documento: 'cédula', num_documento: '', nombres: '', apellidos: '', correo: '', pais_origen: 'Venezuela',
  idioma: 'español', telefono_em: '', grupo_sang: 'O+', accesibilidad: [], contrasena: '', confirmacion: '',
};

// perfil = true: lo usa "Mi perfil" (modulos/perfil) para que el actor edite sus propios datos.
// Ahí no se muestra la contraseña (tiene su propia sección, que pide la actual) y Cancelar es opcional.
// urlAlta, textoGuardar y ayudaContrasena: los cambia el registro de visitante (P-02), que crea la
// cuenta en /api/registro sin sesión; en A-01 se usan los valores por defecto.
export default function FormVisitante({
  inicial, urlRegistro, onGuardado, onCancelar, perfil = false,
  urlAlta = '/api/visitantes', textoGuardar, ayudaContrasena,
}) {
  const editando = Boolean(inicial);
  const [f, setF] = useState(inicial ? { ...VACIO, ...inicial } : VACIO);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const poner = (campo, valor) => setF((x) => ({ ...x, [campo]: valor }));
  const cambiar = (campo) => (e) => poner(campo, e.target.value);

  // Filas de accesibilidad (atributo multivaluado opcional)
  const cambiarFila = (i, campo, valor) =>
    poner('accesibilidad', f.accesibilidad.map((a, j) => (j === i ? { ...a, [campo]: valor } : a)));
  const agregarFila = () => poner('accesibilidad', [...f.accesibilidad, { tipo: 'física', especificacion: '' }]);
  const quitarFila = (i) => poner('accesibilidad', f.accesibilidad.filter((_, j) => j !== i));

  async function guardar(e) {
    e.preventDefault();
    const problema = revisarContrasena(f);
    if (problema) return setError(problema);
    setError(null);
    setEnviando(true);
    const { confirmacion: _c, ...cuerpo } = f;
    const r = await llamar(editando ? urlRegistro : urlAlta, editando ? 'PUT' : 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Visitante actualizado' : 'Visitante creado', r.datos);
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Tipo de documento" ayuda={editando ? 'No se puede cambiar' : undefined}>
          <select className={estiloInput} value={f.tipo_documento} onChange={cambiar('tipo_documento')} disabled={editando}>
            {TIPOS_DOCUMENTO.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Número de documento" ayuda={editando ? 'No se puede cambiar' : 'Ej.: 18456789 o C4F7K21'}>
          <input className={estiloInput} value={f.num_documento} onChange={cambiar('num_documento')} disabled={editando} required maxLength={20} />
        </Campo>
        <Campo etiqueta="Nombres"><input className={estiloInput} value={f.nombres} onChange={cambiar('nombres')} required maxLength={60} /></Campo>
        <Campo etiqueta="Apellidos"><input className={estiloInput} value={f.apellidos} onChange={cambiar('apellidos')} required maxLength={60} /></Campo>
        <Campo etiqueta="Correo electrónico" ayuda="Se usa para los avisos de incidencias (FVA-02)">
          <input type="email" className={estiloInput} value={f.correo} onChange={cambiar('correo')} required maxLength={120} />
        </Campo>
        <Campo etiqueta="País de origen"><input className={estiloInput} value={f.pais_origen} onChange={cambiar('pais_origen')} required maxLength={60} /></Campo>
        <Campo etiqueta="Idioma nativo"><input className={estiloInput} value={f.idioma} onChange={cambiar('idioma')} required maxLength={30} /></Campo>
        <Campo etiqueta="Teléfono de emergencia"><input className={estiloInput} value={f.telefono_em} onChange={cambiar('telefono_em')} required maxLength={20} /></Campo>
        <Campo etiqueta="Grupo sanguíneo">
          <select className={estiloInput} value={f.grupo_sang} onChange={cambiar('grupo_sang')}>
            {GRUPOS_SANGUINEOS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Campo>
        <div />
        {!perfil && <CamposContrasena editando={editando} valor={f.contrasena} confirmacion={f.confirmacion}
          onCambiar={poner} ayuda={ayudaContrasena} />}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-gray-700">Especificaciones de accesibilidad (opcional)</legend>
        {f.accesibilidad.map((a, i) => (
          <div key={i} className="flex gap-2">
            <select aria-label={`Tipo de accesibilidad ${i + 1}`} className={`${estiloCorto} w-36`} value={a.tipo}
              onChange={(e) => cambiarFila(i, 'tipo', e.target.value)}>
              {TIPOS_ACCESIBILIDAD.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input aria-label={`Descripción de accesibilidad ${i + 1}`} className={estiloInput} value={a.especificacion}
              placeholder="Ej.: Usuario de silla de ruedas" maxLength={100} required
              onChange={(e) => cambiarFila(i, 'especificacion', e.target.value)} />
            <button type="button" className={estiloBotonSecundario} onClick={() => quitarFila(i)}>Quitar</button>
          </div>
        ))}
        <button type="button" className={estiloBotonSecundario} onClick={agregarFila}>+ Agregar especificación</button>
      </fieldset>

      <div className="flex justify-end gap-2">
        {onCancelar && <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>}
        <button type="submit" disabled={enviando} className={estiloBoton}>
          {enviando ? 'Guardando…' : textoGuardar ?? (perfil ? 'Guardar cambios' : 'Guardar')}
        </button>
      </div>
    </form>
  );
}
