'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// Contraseña y su confirmación, comunes a los formularios de actores.
// Al crear es obligatoria; al editar, vacía significa "no cambiarla".
// ayuda: texto opcional bajo la contraseña (el registro P-02 avisa el mínimo de 8 caracteres).
import { Campo, estiloInput } from '@/components/ui/Formulario';

export default function CamposContrasena({ editando, valor, confirmacion, onCambiar, ayuda }) {
  return (
    <>
      <Campo etiqueta={editando ? 'Nueva contraseña (opcional)' : 'Contraseña'}
        ayuda={ayuda ?? (editando ? 'Déjela vacía para no cambiarla' : 'Se guarda cifrada (bcrypt) en la base')}>
        <input type="password" autoComplete="new-password" className={estiloInput} value={valor}
          onChange={(e) => onCambiar('contrasena', e.target.value)} required={!editando} />
      </Campo>
      <Campo etiqueta="Confirmar contraseña">
        <input type="password" autoComplete="new-password" className={estiloInput} value={confirmacion}
          onChange={(e) => onCambiar('confirmacion', e.target.value)} required={!editando || valor !== ''} />
      </Campo>
    </>
  );
}

/** Devuelve el mensaje de error si las contraseñas no coinciden, o null. */
export function revisarContrasena(f) {
  return f.contrasena !== f.confirmacion ? 'La contraseña y su confirmación no coinciden' : null;
}
