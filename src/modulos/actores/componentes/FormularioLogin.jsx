'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// P-01 Inicio de sesión (REQ-CRUD-16). Los campos de identificación cambian según el tipo
// de usuario; la contraseña se comprueba en la base (POST /api/sesion → fn_login).
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, Route } from 'lucide-react';
import { Campo } from '@/components/ui/formulario/Campo';
import { Entrada } from '@/components/ui/formulario/Entrada';
import { Selector } from '@/components/ui/formulario/Selector';
import { Boton } from '@/components/ui/Boton';
import Aviso from '@/components/ui/Aviso';
import { llamar } from '@/lib/cliente';

const TIPOS = [
  { valor: 'visitante', etiqueta: 'Visitante' },
  { valor: 'guia', etiqueta: 'Guía' },
  { valor: 'comercio', etiqueta: 'Comercio' },
  { valor: 'institucion', etiqueta: 'Institución' },
  { valor: 'administrador', etiqueta: 'Administrador' },
];

const TIPOS_DOCUMENTO = [
  { valor: 'cédula', etiqueta: 'Cédula' },
  { valor: 'pasaporte', etiqueta: 'Pasaporte' },
];

// Campos de identificación de cada tipo de usuario (id1 e id2 son los de fn_login).
const CAMPOS = {
  visitante: [
    { nombre: 'id1', etiqueta: 'Tipo de documento', opciones: TIPOS_DOCUMENTO },
    { nombre: 'id2', etiqueta: 'Número de documento', ayuda: 'Solo números para la cédula; puede llevar puntos.' },
  ],
  guia: [
    { nombre: 'id1', etiqueta: 'N.º de Registro Turístico Nacional (RTN)' },
    { nombre: 'id2', etiqueta: 'Código de licencia' },
  ],
  comercio: [{ nombre: 'id1', etiqueta: 'RIF', marcador: 'J-12345678-9', ayuda: 'RIF jurídico, formato J-12345678-9.' }],
  institucion: [{ nombre: 'id1', etiqueta: 'RIF institucional', marcador: 'G-20000123-4', ayuda: 'Formato G-20000123-4.' }],
  administrador: [{ nombre: 'id1', etiqueta: 'Usuario' }],
};

const vacio = (tipo) => ({ id1: tipo === 'visitante' ? 'cédula' : '', id2: '', contrasena: '' });

/** aviso: mensaje opcional arriba del formulario (por ejemplo, después de dar de baja la cuenta). */
export default function FormularioLogin({ aviso = null }) {
  const router = useRouter();
  const [tipo, setTipo] = useState('visitante');
  const [valores, setValores] = useState(vacio('visitante'));
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const campos = CAMPOS[tipo];

  function cambiarTipo(nuevo) {
    setTipo(nuevo);
    setValores(vacio(nuevo));
    setErrores({});
    setError('');
  }

  function cambiar(nombre, valor) {
    setValores((v) => ({ ...v, [nombre]: valor }));
    setErrores((e) => ({ ...e, [nombre]: undefined }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setError('');

    const faltan = {};
    for (const c of campos) if (!valores[c.nombre].trim()) faltan[c.nombre] = 'Este campo es obligatorio.';
    if (!valores.contrasena) faltan.contrasena = 'Este campo es obligatorio.';
    setErrores(faltan);
    if (Object.keys(faltan).length) return;

    setEnviando(true);
    const r = await llamar('/api/sesion', 'POST', { tipo, ...valores });
    if (!r.ok) {
      setEnviando(false);
      setError(r.error);
      setValores((v) => ({ ...v, contrasena: '' }));
      return;
    }
    router.replace(r.datos.destino);
    router.refresh();
  }

  return (
    <main className="grid min-h-screen place-items-center bg-fondo px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-primario text-white">
            <Route size={18} strokeWidth={1.75} aria-hidden />
          </span>
          <div>
            <p className="text-seccion leading-tight tracking-tight text-primario-800">RutasVenezuela</p>
            <p className="text-ayuda text-texto-suave">Rutas turísticas y culturales</p>
          </div>
        </div>

        <section className="rounded-tarjeta border border-borde bg-superficie p-6 shadow-tarjeta">
          <h1 className="text-seccion text-texto">Iniciar sesión</h1>
          <p className="mb-5 mt-0.5 text-cuerpo text-texto-suave">Elige tu tipo de usuario e identifícate.</p>
          {aviso && <div className="mb-4"><Aviso tipo="ok">{aviso}</Aviso></div>}

          <form onSubmit={enviar} noValidate className="space-y-4">
            <Campo etiqueta="Tipo de usuario" obligatorio>
              <Selector opciones={TIPOS} value={tipo} onChange={(e) => cambiarTipo(e.target.value)} />
            </Campo>

            {campos.map((c) => (
              <Campo key={`${tipo}-${c.nombre}`} etiqueta={c.etiqueta} obligatorio ayuda={c.ayuda} error={errores[c.nombre]}>
                {c.opciones ? (
                  <Selector opciones={c.opciones} value={valores[c.nombre]} onChange={(e) => cambiar(c.nombre, e.target.value)} />
                ) : (
                  <Entrada
                    value={valores[c.nombre]}
                    onChange={(e) => cambiar(c.nombre, e.target.value)}
                    placeholder={c.marcador}
                    autoComplete="username"
                  />
                )}
              </Campo>
            ))}

            <Campo etiqueta="Contraseña" obligatorio error={errores.contrasena}>
              <Entrada
                type="password"
                value={valores.contrasena}
                onChange={(e) => cambiar('contrasena', e.target.value)}
                autoComplete="current-password"
              />
            </Campo>

            <Aviso tipo="error">{error}</Aviso>

            <Boton type="submit" icono={LogIn} disabled={enviando} className="w-full">
              {enviando ? 'Entrando…' : 'Entrar'}
            </Boton>
          </form>
        </section>

        {/* P-02: el visitante puede crear su propia cuenta */}
        <p className="mt-5 text-center text-cuerpo text-texto-suave">
          ¿No tienes cuenta?{' '}
          <Link href="/registro" className="font-medium text-primario hover:underline">Registrarme como visitante</Link>
        </p>
      </div>
    </main>
  );
}
