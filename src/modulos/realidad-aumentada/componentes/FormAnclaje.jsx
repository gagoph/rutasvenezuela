'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — Formulario de Punto de Anclaje RA (REQ-CRUD-05)
import { useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloBoton, estiloBotonPeligro, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { codificarClave } from '@/modulos/territorio/clave';
import { llamar } from '@/lib/cliente';

export default function FormAnclaje({ hitoFijo, hitosDisponibles = [], inicial, onGuardado, onCancelar }) {
  const esEdicion = Boolean(inicial);
  const [form, setForm] = useState({
    claveHito: hitoFijo
      ? `${hitoFijo.nombre_estado}|${hitoFijo.nombre_municipio}|${hitoFijo.nombre_parroquia}|${hitoFijo.nombre_hito}`
      : inicial
        ? `${inicial.nombre_estado}|${inicial.nombre_municipio}|${inicial.nombre_parroquia}|${inicial.nombre_hito}`
        : '',
    id_recurso_3d: inicial?.id_recurso_3d ?? '',
    latitud: inicial?.latitud ?? hitoFijo?.latitud ?? '',
    longitud: inicial?.longitud ?? hitoFijo?.longitud ?? '',
    altitud_suelo: inicial?.altitud_suelo ?? '1.50',
    azimut: inicial?.azimut ?? '0',
    inclinacion: inicial?.inclinacion ?? '0',
    rotacion: inicial?.rotacion ?? '0',
    radio_activacion: inicial?.radio_activacion ?? '25',
    escala: inicial?.escala ?? '1.000',
    hipervinculos: inicial?.hipervinculos?.length ? [...inicial.hipervinculos] : [''],
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  function cambiarHito(valor) {
    const encontrado = hitosDisponibles.find(
      (h) => `${h.nombre_estado}|${h.nombre_municipio}|${h.nombre_parroquia}|${h.nombre_hito}` === valor,
    );
    setForm((f) => ({
      ...f,
      claveHito: valor,
      latitud: encontrado ? encontrado.latitud : f.latitud,
      longitud: encontrado ? encontrado.longitud : f.longitud,
    }));
  }

  function actualizarLink(idx, val) {
    setForm((f) => {
      const copia = [...f.hipervinculos];
      copia[idx] = val;
      return { ...f, hipervinculos: copia };
    });
  }

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    const [nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito] = form.claveHito.split('|');
    if (!nombre_hito) return setError('Debe seleccionar un hito');

    setEnviando(true);
    const cuerpo = {
      nombre_estado,
      nombre_municipio,
      nombre_parroquia,
      nombre_hito,
      id_recurso_3d: form.id_recurso_3d,
      latitud: form.latitud,
      longitud: form.longitud,
      altitud_suelo: form.altitud_suelo,
      azimut: form.azimut,
      inclinacion: form.inclinacion,
      rotacion: form.rotacion,
      radio_activacion: form.radio_activacion,
      escala: form.escala,
      hipervinculos: form.hipervinculos.map((u) => u.trim()).filter(Boolean),
    };

    const url = esEdicion
      ? `/api/anclajes/${codificarClave([
          inicial.nombre_estado,
          inicial.nombre_municipio,
          inicial.nombre_parroquia,
          inicial.nombre_hito,
          inicial.num_anclaje,
        ])}`
      : '/api/anclajes';

    const r = await llamar(url, esEdicion ? 'PUT' : 'POST', cuerpo);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    onGuardado(esEdicion ? 'Punto de anclaje actualizado' : 'Punto de anclaje registrado');
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Aviso>{error}</Aviso>

      {!hitoFijo && (
        <Campo etiqueta="Hito asociado *">
          <select
            required
            disabled={esEdicion}
            className={estiloInput}
            value={form.claveHito}
            onChange={(e) => cambiarHito(e.target.value)}
          >
            <option value="">Seleccione un hito…</option>
            {hitosDisponibles.map((h) => {
              const k = `${h.nombre_estado}|${h.nombre_municipio}|${h.nombre_parroquia}|${h.nombre_hito}`;
              return (
                <option key={k} value={k}>
                  {h.nombre_hito} — {h.nombre_parroquia}, {h.nombre_estado}
                </option>
              );
            })}
          </select>
        </Campo>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Campo etiqueta="ID del recurso 3D *" className="sm:col-span-2">
          <input
            required
            className={estiloInput}
            value={form.id_recurso_3d}
            onChange={(e) => setForm({ ...form, id_recurso_3d: e.target.value })}
            placeholder="Ej.: MOD3D-ESTATUA-BOLIVAR-V1"
          />
        </Campo>
        <Campo etiqueta="Latitud *" ayuda="Entre -90 y 90">
          <input required type="number" step="0.000001" className={estiloInput} value={form.latitud} onChange={(e) => setForm({ ...form, latitud: e.target.value })} />
        </Campo>
        <Campo etiqueta="Longitud *" ayuda="Entre -180 y 180">
          <input required type="number" step="0.000001" className={estiloInput} value={form.longitud} onChange={(e) => setForm({ ...form, longitud: e.target.value })} />
        </Campo>
        <Campo etiqueta="Altitud sobre el suelo (m) *" ayuda="≥ 0">
          <input required type="number" step="0.01" min="0" className={estiloInput} value={form.altitud_suelo} onChange={(e) => setForm({ ...form, altitud_suelo: e.target.value })} />
        </Campo>
        <Campo etiqueta="Radio de activación (m) *" ayuda="> 0">
          <input required type="number" step="0.01" min="0.01" className={estiloInput} value={form.radio_activacion} onChange={(e) => setForm({ ...form, radio_activacion: e.target.value })} />
        </Campo>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Campo etiqueta="Azimut (°) *" ayuda="[0, 360)">
          <input required type="number" step="0.01" min="0" max="359.99" className={estiloInput} value={form.azimut} onChange={(e) => setForm({ ...form, azimut: e.target.value })} />
        </Campo>
        <Campo etiqueta="Inclinación (°) *" ayuda="[-90, 90]">
          <input required type="number" step="0.01" min="-90" max="90" className={estiloInput} value={form.inclinacion} onChange={(e) => setForm({ ...form, inclinacion: e.target.value })} />
        </Campo>
        <Campo etiqueta="Rotación (°) *" ayuda="(-180, 180]">
          <input required type="number" step="0.01" min="-179.99" max="180" className={estiloInput} value={form.rotacion} onChange={(e) => setForm({ ...form, rotacion: e.target.value })} />
        </Campo>
        <Campo etiqueta="Escala *" ayuda="> 0">
          <input required type="number" step="0.001" min="0.001" className={estiloInput} value={form.escala} onChange={(e) => setForm({ ...form, escala: e.target.value })} />
        </Campo>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Hipervínculos culturales / informativos</span>
          <button
            type="button"
            className={estiloBotonSecundario}
            onClick={() => setForm((f) => ({ ...f, hipervinculos: [...f.hipervinculos, ''] }))}
          >
            + Agregar enlace
          </button>
        </div>
        {form.hipervinculos.map((url, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              type="url"
              className={estiloInput}
              value={url}
              onChange={(e) => actualizarLink(idx, e.target.value)}
              placeholder="https://rutasvenezuela.ve/..."
            />
            {form.hipervinculos.length > 1 && (
              <button
                type="button"
                className={estiloBotonPeligro}
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    hipervinculos: f.hipervinculos.filter((_, i) => i !== idx),
                  }))
                }
              >
                Quitar
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={estiloBotonSecundario} onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className={estiloBoton}>
          {enviando ? 'Guardando…' : 'Guardar anclaje'}
        </button>
      </div>
    </form>
  );
}