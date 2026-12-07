'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// CRUD-16: cambiar la contraseña desde "Mi perfil" (los cuatro actores). Pide la actual: la comprueba
// la base en sp_cambiar_contrasena (07 paso 5), y la nueva se guarda cifrada (trigger de bcrypt).
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloBoton, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import Seccion from './Seccion';

const VACIO = { actual: '', nueva: '', confirmacion: '' };

export default function CambiarContrasena() {
  const [f, setF] = useState(VACIO);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => setF((x) => ({ ...x, [campo]: e.target.value }));

  async function guardar(e) {
    e.preventDefault();
    setMensaje(null);
    if (f.nueva.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres');
    if (f.nueva !== f.confirmacion) return setError('La nueva contraseña y su confirmación no coinciden');
    setError(null);
    setEnviando(true);
    const r = await llamar('/api/perfil/contrasena', 'PUT', { actual: f.actual, nueva: f.nueva });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    setF(VACIO);
    setMensaje('Contraseña cambiada. Úsela la próxima vez que inicie sesión.');
  }

  return (
    <Seccion titulo="Cambiar contraseña" descripcion="Por seguridad se pide la contraseña actual. La nueva se guarda cifrada.">
      <form onSubmit={guardar} className="space-y-3">
        <Aviso>{error}</Aviso>
        <Aviso tipo="ok">{mensaje}</Aviso>
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo etiqueta="Contraseña actual">
            <input type="password" autoComplete="current-password" className={estiloInput} value={f.actual}
              onChange={cambiar('actual')} required />
          </Campo>
          <Campo etiqueta="Nueva contraseña" ayuda="Al menos 8 caracteres">
            <input type="password" autoComplete="new-password" className={estiloInput} value={f.nueva}
              onChange={cambiar('nueva')} required minLength={8} maxLength={72} />
          </Campo>
          <Campo etiqueta="Confirmar nueva contraseña">
            <input type="password" autoComplete="new-password" className={estiloInput} value={f.confirmacion}
              onChange={cambiar('confirmacion')} required />
          </Campo>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={enviando} className={estiloBoton}>
            {enviando ? 'Cambiando…' : 'Cambiar contraseña'}
          </button>
        </div>
      </form>
    </Seccion>
  );
}
