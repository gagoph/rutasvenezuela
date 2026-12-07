'use client';
// Autor: Héctor Gago (C.I. 31.065.384)
// P-02 Registro de visitante (REQ-CRUD-08). Usa el mismo formulario de visitante de A-01
// (FormVisitante): mismos campos y validaciones, pero guarda en /api/registro, que crea la
// cuenta sin sesión y deja al visitante dentro, en V-01 Explorar rutas.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Route } from 'lucide-react';
import FormVisitante from '@/modulos/actores/componentes/FormVisitante';

export default function FormularioRegistro() {
  const router = useRouter();

  function registrado(_texto, datos) {
    router.replace(datos.destino);
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-fondo px-4 py-12">
      <div className="mx-auto w-full max-w-2xl">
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
          <h1 className="text-seccion text-texto">Registrarme como visitante</h1>
          <p className="mb-5 mt-0.5 text-cuerpo text-texto-suave">
            Crea tu cuenta para explorar rutas, registrar tus recorridos y evaluar los lugares que visitas.
          </p>
          <FormVisitante
            urlAlta="/api/registro"
            textoGuardar="Crear mi cuenta"
            ayudaContrasena="Al menos 8 caracteres. Se guarda cifrada (bcrypt) en la base."
            onGuardado={registrado}
          />
        </section>

        <p className="mt-5 text-center text-cuerpo text-texto-suave">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-medium text-primario hover:underline">Inicia sesión</Link>
        </p>
      </div>
    </main>
  );
}
