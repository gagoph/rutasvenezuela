'use client';
// Autor: Héctor Gago (C.I. 31.065.384) — formulario de guía o baquiano (CRUD-09)
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloInput, estiloBoton, estiloBotonSecundario } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import CamposContrasena, { revisarContrasena } from './CamposContrasena';
import CampoLista from './CampoLista';

const VACIO = {
  num_rtn: '', cod_licencia: '', nombres: '', apellidos: '', acreditacion_oficial: '', anos_trayectoria: '0',
  tarifa_horaria: '', zona: '', idiomas: ['español'], especialidades: [], contrasena: '', confirmacion: '',
};

// perfil = true: lo usa "Mi perfil" (modulos/perfil) para que el actor edite sus propios datos.
// Ahí no se muestra la contraseña (tiene su propia sección, que pide la actual) y Cancelar es opcional.
export default function FormGuia({ inicial, urlRegistro, onGuardado, onCancelar, perfil = false }) {
  const editando = Boolean(inicial);
  const [f, setF] = useState(inicial ? { ...VACIO, ...inicial, contrasena: '', confirmacion: '' } : VACIO);
  const [sugerencias, setSugerencias] = useState({ idiomas: [], especialidades: [] });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const poner = (campo, valor) => setF((x) => ({ ...x, [campo]: valor }));
  const cambiar = (campo) => (e) => poner(campo, e.target.value);

  useEffect(() => {
    llamar('/api/guias/opciones').then((r) => r.ok && setSugerencias(r.datos));
  }, []);

  async function guardar(e) {
    e.preventDefault();
    const problema = revisarContrasena(f);
    if (problema) return setError(problema);
    setError(null);
    setEnviando(true);
    const { confirmacion: _c, ...cuerpo } = f;
    const r = await llamar(editando ? urlRegistro : '/api/guias', editando ? 'PUT' : 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(editando ? 'Guía actualizado' : 'Guía creado', r.datos);
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Aviso>{error}</Aviso>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="N.º de Registro Turístico Nacional (RTN)" ayuda={editando ? 'No se puede cambiar' : 'Ej.: 0457-DC'}>
          <input className={estiloInput} value={f.num_rtn} onChange={cambiar('num_rtn')} disabled={editando} required maxLength={20} />
        </Campo>
        <Campo etiqueta="Código de licencia" ayuda={editando ? 'No se puede cambiar' : 'Ej.: GL-2023-1182'}>
          <input className={estiloInput} value={f.cod_licencia} onChange={cambiar('cod_licencia')} disabled={editando} required maxLength={20} />
        </Campo>
        <Campo etiqueta="Nombres"><input className={estiloInput} value={f.nombres} onChange={cambiar('nombres')} required maxLength={60} /></Campo>
        <Campo etiqueta="Apellidos"><input className={estiloInput} value={f.apellidos} onChange={cambiar('apellidos')} required maxLength={60} /></Campo>
        <Campo etiqueta="Acreditación oficial" ayuda="Ej.: Guía especializado de montaña – INATUR" className="sm:col-span-2">
          <input className={estiloInput} value={f.acreditacion_oficial} onChange={cambiar('acreditacion_oficial')} required maxLength={150} />
        </Campo>
        <Campo etiqueta="Años de trayectoria" ayuda="Mayor o igual a 0 (Restricción 4)">
          <input type="number" step="1" className={estiloInput} value={f.anos_trayectoria} onChange={cambiar('anos_trayectoria')} required />
        </Campo>
        <Campo etiqueta="Tarifa horaria (Bs.)" ayuda="Mayor que 0 (Restricción 5)">
          <input type="number" step="0.01" className={estiloInput} value={f.tarifa_horaria} onChange={cambiar('tarifa_horaria')} required />
        </Campo>
        <Campo etiqueta="Zona geográfica asignada" ayuda="Ej.: Parque Nacional Waraira Repano" className="sm:col-span-2">
          <input className={estiloInput} value={f.zona} onChange={cambiar('zona')} required maxLength={100} />
        </Campo>
        <CampoLista etiqueta="Idiomas dominados" valores={f.idiomas} onChange={(v) => poner('idiomas', v)}
          sugerencias={sugerencias.idiomas} ayuda="Al menos uno (Restricción 28)" />
        <CampoLista etiqueta="Especialidades temáticas" valores={f.especialidades} onChange={(v) => poner('especialidades', v)}
          sugerencias={sugerencias.especialidades} ayuda="Al menos una (Restricción 28)" />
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
