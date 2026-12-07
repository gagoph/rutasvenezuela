'use client';
// Autor: Héctor Gago (C.I. 31.065.384) — formulario de institución (CRUD-11)
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput, estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import CamposContrasena, { revisarContrasena } from './CamposContrasena';

export const NIVELES_COMPETENCIA = ['nacional', 'estadal', 'municipal', 'parroquial'];

const VACIO = {
  rif: '', denominacion_oficial: '', nivel_competencia: 'nacional', nombre_funcionario_enlace: '',
  decreto_adscripcion: '', contrasena: '', confirmacion: '',
};

// perfil = true: lo usa "Mi perfil" (modulos/perfil) para que el actor edite sus propios datos.
// Ahí no se muestra la contraseña (tiene su propia sección, que pide la actual) y Cancelar es opcional.
export default function FormInstitucion({ inicial, urlRegistro, onGuardado, onCancelar, perfil = false }) {
  const editando = Boolean(inicial);
  const [f, setF] = useState(inicial ? { ...VACIO, ...inicial } : VACIO);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const poner = (campo, valor) => setF((x) => ({ ...x, [campo]: valor }));
  const cambiar = (campo) => (e) => poner(campo, e.target.value);

  async function guardar(e) {
    e.preventDefault();
    const problema = revisarContrasena(f);
    if (problema) return setError(problema);
    setError(null);
    setEnviando(true);
    const { confirmacion: _c, ...cuerpo } = f;
    const r = await llamar(editando ? urlRegistro : '/api/instituciones', editando ? 'PUT' : 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Institución actualizada' : 'Institución creada', r.datos);
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="RIF institucional" ayuda={editando ? 'No se puede cambiar' : 'Formato G-20000123-4. Un RIF no puede ser a la vez comercio e institución (Restricción 16)'}>
          <input className={estiloInput} value={f.rif} onChange={cambiar('rif')} disabled={editando} required maxLength={15} />
        </Campo>
        <Campo etiqueta="Nivel territorial de competencia" ayuda="Restricción 8">
          <select className={estiloInput} value={f.nivel_competencia} onChange={cambiar('nivel_competencia')}>
            {NIVELES_COMPETENCIA.map((n) => <option key={n}>{n}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Denominación oficial" ayuda="No puede repetirse (Restricción 15)" className="sm:col-span-2">
          <input className={estiloInput} value={f.denominacion_oficial} onChange={cambiar('denominacion_oficial')} required maxLength={150} />
        </Campo>
        <Campo etiqueta="Nombre del funcionario enlace">
          <input className={estiloInput} value={f.nombre_funcionario_enlace} onChange={cambiar('nombre_funcionario_enlace')} required maxLength={120} />
        </Campo>
        <Campo etiqueta="Decreto de adscripción patrimonial" ayuda="Ej.: Decreto N.º 118 de la Alcaldía de Caracas (2019)">
          <input className={estiloInput} value={f.decreto_adscripcion} onChange={cambiar('decreto_adscripcion')} required maxLength={150} />
        </Campo>
        {!perfil && <CamposContrasena editando={editando} valor={f.contrasena} confirmacion={f.confirmacion} onCambiar={poner} />}
      </div>

      <div className="flex justify-end gap-2">
        {onCancelar && <button type="button" onClick={onCancelar} className={estiloBotonSecundario}>Cancelar</button>}
        <button type="submit" disabled={enviando} className={estiloBoton}>
          {enviando ? 'Guardando…' : perfil ? 'Guardar cambios' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
