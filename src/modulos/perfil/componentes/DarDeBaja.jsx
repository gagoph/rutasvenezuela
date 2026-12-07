'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// V-11 "Dar de baja mi cuenta" (CRUD-08, solo el visitante). Pide la contraseña y llama a
// sp_dar_de_baja_visitante (07 paso 13). Si la base lo impide (credenciales, incidencias
// reportadas o rutas dinámicas), se muestra su mensaje y no se borra nada.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Aviso from '@/components/ui/Aviso';
import Modal from '@/components/ui/Modal';
import { Campo, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar } from '@/lib/cliente';
import Seccion from './Seccion';

export default function DarDeBaja() {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cerrar = () => { setAbierto(false); setContrasena(''); setError(null); };

  async function confirmar(e) {
    e.preventDefault();
    setEnviando(true);
    const r = await llamar('/api/perfil/baja', 'POST', { contrasena });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    // La sesión ya se cerró en el servidor: va al inicio de sesión con el aviso de baja
    router.replace('/login?baja=1');
  }

  return (
    <Seccion titulo="Dar de baja mi cuenta" peligro
      descripcion="Se borran su cuenta, sus datos personales, sus especificaciones de accesibilidad y su historial de recorridos, visitas y evaluaciones. No se puede deshacer.">
      <p className="mb-3 text-sm text-gray-600">
        No es posible si tiene credenciales, incidencias reportadas o rutas dinámicas: esos registros se conservan.
      </p>
      <button type="button" className={estiloBotonPeligro} onClick={() => setAbierto(true)}>Dar de baja mi cuenta</button>

      {abierto && (
        <Modal titulo="Dar de baja mi cuenta" onCerrar={cerrar} ancho="max-w-md">
          <form onSubmit={confirmar} className="space-y-4">
            <Aviso>{error}</Aviso>
            <p className="text-sm">¿Seguro que quiere borrar su cuenta? Escriba su contraseña para confirmar.</p>
            <Campo etiqueta="Contraseña">
              <input type="password" autoComplete="current-password" className={estiloInput} value={contrasena}
                onChange={(e) => setContrasena(e.target.value)} required autoFocus />
            </Campo>
            <div className="flex justify-end gap-2">
              <button type="button" className={estiloBotonSecundario} onClick={cerrar}>Cancelar</button>
              <button type="submit" disabled={enviando} className={estiloBotonPeligro}>
                {enviando ? 'Dando de baja…' : 'Dar de baja'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </Seccion>
  );
}
