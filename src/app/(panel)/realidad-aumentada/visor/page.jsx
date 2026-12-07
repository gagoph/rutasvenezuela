'use client';
// Autor: Samuel Sangroni (C.I. 30.849.206) — V-10 Visor de realidad aumentada (REQ-CON-05)
import { useEffect, useState } from 'react';
import Aviso from '@/components/ui/Aviso';
import { Campo, estiloBoton, estiloBotonSecundario, estiloInput } from '@/components/ui/Formulario';
import { llamar, conParametros } from '@/lib/cliente';

function RadarRA({ anclajes, seleccionado, onSeleccionar }) {
  const maxDist = Math.max(
    5,
    ...anclajes.map((a) => Math.max(a.distancia_3d_metros * 1.4, a.radio_activacion)),
  );
  const cx = 130;
  const cy = 130;
  const radioSvg = 104;

  return (
    <div className="flex flex-col items-center rounded-lg border border-emerald-900/20 bg-slate-950 p-4 text-emerald-100">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
        Radar espacial 3D (escala {Math.round(maxDist)} m)
      </p>
      <svg viewBox="0 0 260 260" className="h-60 w-60" role="img" aria-label="Radar de puntos de anclaje RA cercanos">
        {[0.33, 0.66, 1].map((f) => (
          <circle
            key={f}
            cx={cx}
            cy={cy}
            r={radioSvg * f}
            fill="none"
            stroke="#10b981"
            strokeOpacity={f === 1 ? 0.45 : 0.2}
            strokeDasharray={f === 1 ? undefined : '4 4'}
          />
        ))}
        <line x1={cx} y1={cy - radioSvg} x2={cx} y2={cy + radioSvg} stroke="#10b981" strokeOpacity="0.2" />
        <line x1={cx - radioSvg} y1={cy} x2={cx + radioSvg} y2={cy} stroke="#10b981" strokeOpacity="0.2" />
        <text x={cx} y={18} textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="bold">N</text>
        <text x={cx} y={252} textAnchor="middle" fill="#6ee7b7" fontSize="11">S</text>
        <text x={246} y={cy + 4} textAnchor="middle" fill="#6ee7b7" fontSize="11">E</text>
        <text x={14} y={cy + 4} textAnchor="middle" fill="#6ee7b7" fontSize="11">O</text>

        {/* Visitante en el centro */}
        <circle cx={cx} cy={cy} r={5} fill="#38bdf8" />
        <circle cx={cx} cy={cy} r={10} fill="#38bdf8" fillOpacity="0.25" />

        {anclajes.map((a) => {
          const clave = `${a.nombre_estado}|${a.nombre_municipio}|${a.nombre_parroquia}|${a.nombre_hito}|${a.num_anclaje}`;
          const activo = seleccionado === clave;
          const distNorm = Math.min(1, a.distancia_3d_metros / maxDist);
          const rad = ((a.azimut - 90) * Math.PI) / 180;
          const px = cx + Math.cos(rad) * (distNorm * (radioSvg - 10));
          const py = cy + Math.sin(rad) * (distNorm * (radioSvg - 10));

          return (
            <g key={clave} className="cursor-pointer" onClick={() => onSeleccionar(clave)}>
              <circle
                cx={px}
                cy={py}
                r={activo ? 9 : 6}
                fill={activo ? '#fbbf24' : '#34d399'}
                stroke="#022c22"
                strokeWidth="2"
              />
              <text x={px} y={py - 11} textAnchor="middle" fill="#ecfdf5" fontSize="9" fontWeight="600">
                #{a.num_anclaje}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-[11px] text-emerald-200/80">
        Punto azul: tu posición · Puntos verdes/ámbar: recursos 3D dentro de su radio de activación.
      </p>
    </div>
  );
}

function MapaGoogleRA({ lat, lon, etiqueta, tipoMapa, zoom, onCambiarZoom }) {
  const src = `https://maps.google.com/maps?q=${lat},${lon}&t=${tipoMapa}&z=${zoom}&hl=es&output=embed`;
  const urlMaps = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  const urlStreetView = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`;

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-3 py-2 text-xs">
        <span className="truncate font-medium text-gray-700" title={etiqueta}>
          {etiqueta}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onCambiarZoom(Math.max(15, zoom - 1))}
            className="rounded border border-gray-300 bg-white px-2 py-0.5 font-semibold text-gray-700 hover:bg-gray-100"
            title="Alejar mapa"
          >
            −
          </button>
          <span className="w-10 text-center font-mono text-[11px] text-gray-600">z{zoom}</span>
          <button
            type="button"
            onClick={() => onCambiarZoom(Math.min(21, zoom + 1))}
            className="rounded border border-gray-300 bg-white px-2 py-0.5 font-semibold text-gray-700 hover:bg-gray-100"
            title="Acercar mapa"
          >
            +
          </button>
        </div>
      </div>

      <iframe
        title={`Google Maps - ${etiqueta}`}
        src={src}
        className="h-72 w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-gray-50 px-3 py-2 text-xs">
        <span className="font-mono text-[11px] text-gray-500">
          {Number(lat).toFixed(6)}, {Number(lon).toFixed(6)}
        </span>
        <div className="flex gap-2">
          <a
            href={urlStreetView}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-700 hover:underline"
          >
            Street View 360° ↗
          </a>
          <a
            href={urlMaps}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-blue-700 hover:underline"
          >
            Abrir en Maps ↗
          </a>
        </div>
      </div>
    </div>
  );
}

export default function PaginaVisorRA() {
  const [referencias, setReferencias] = useState([]);
  const [coords, setCoords] = useState({ lat: '', lon: '', elev: '' });
  const [resultado, setResultado] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [vistaMapa, setVistaMapa] = useState('satelite'); // 'satelite' | 'mapa' | 'radar'
  const [zoom, setZoom] = useState(19);
  const [buscando, setBuscando] = useState(false);
  const [gpsCargando, setGpsCargando] = useState(false);
  const [error, setError] = useState(null);

  async function consultarCercanos(lat, lon, elev) {
    setError(null);
    setBuscando(true);
    const url = conParametros('/api/anclajes/cercanos', { lat, lon, elev });
    const r = await llamar(url);
    setBuscando(false);
    if (!r.ok) {
      setResultado(null);
      return setError(r.error);
    }
    setResultado(r.datos);
    if (r.datos.anclajes?.length > 0) {
      const a = r.datos.anclajes[0];
      setSeleccionado(`${a.nombre_estado}|${a.nombre_municipio}|${a.nombre_parroquia}|${a.nombre_hito}|${a.num_anclaje}`);
    } else {
      setSeleccionado(null);
    }
  }

  useEffect(() => {
    llamar('/api/anclajes/cercanos?modo=referencias').then((r) => {
      if (!r.ok) return setError(r.error);
      const refs = r.datos.referencias ?? [];
      setReferencias(refs);
      if (refs.length > 0) {
        const primero = refs[0];
        const init = {
          lat: String(primero.latitud),
          lon: String(primero.longitud),
          elev: String(primero.elevacion),
        };
        setCoords(init);
        consultarCercanos(init.lat, init.lon, init.elev);
      }
    });
  }, []);

  function seleccionarReferencia(ref) {
    const nuevas = {
      lat: String(ref.latitud),
      lon: String(ref.longitud),
      elev: String(ref.elevacion),
    };
    setCoords(nuevas);
    consultarCercanos(nuevas.lat, nuevas.lon, nuevas.elev);
  }

  function usarMiGPS() {
    if (!navigator.geolocation) {
      return setError('Este navegador no soporta geolocalización GPS.');
    }
    setError(null);
    setGpsCargando(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCargando(false);
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        const elev = pos.coords.altitude !== null ? pos.coords.altitude.toFixed(2) : (coords.elev || '900');
        setCoords({ lat, lon, elev });
        consultarCercanos(lat, lon, elev);
      },
      (err) => {
        setGpsCargando(false);
        setError(`No se pudo obtener la ubicación GPS: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const anclajeActivo = resultado?.anclajes?.find(
    (a) => `${a.nombre_estado}|${a.nombre_municipio}|${a.nombre_parroquia}|${a.nombre_hito}|${a.num_anclaje}` === seleccionado,
  );

  const centroMapa = anclajeActivo
    ? {
        lat: anclajeActivo.latitud,
        lon: anclajeActivo.longitud,
        etiqueta: `${anclajeActivo.nombre_hito} · Anclaje #${anclajeActivo.num_anclaje}`,
      }
    : resultado
      ? {
          lat: resultado.posicion.latitud,
          lon: resultado.posicion.longitud,
          etiqueta: 'Tu posición consultada',
        }
      : null;

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600">
        Detección espacial de puntos de anclaje 3D por proximidad tridimensional (distancia Haversine + diferencia altitudinal) mediante{' '}
        <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">fn_anclajes_ra_cercanos</code> (REQ-CON-05).
      </p>

      <Aviso>{error}</Aviso>

      {/* Simulador de posición y puntos de referencia */}
      <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
        {referencias.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
              Simular posición en un hito con anclajes RA
            </span>
            <div className="flex flex-wrap gap-2">
              {referencias.map((ref) => {
                const k = `${ref.nombre_estado}|${ref.nombre_municipio}|${ref.nombre_parroquia}|${ref.nombre_hito}`;
                return (
                  <button
                    key={k}
                    type="button"
                    className={estiloBotonSecundario}
                    onClick={() => seleccionarReferencia(ref)}
                  >
                    {ref.nombre_hito} ({ref.total_anclajes} RA)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            consultarCercanos(coords.lat, coords.lon, coords.elev);
          }}
          className="grid grid-cols-1 gap-3 border-t border-gray-100 pt-3 sm:grid-cols-4 items-end"
        >
          <Campo etiqueta="Latitud *">
            <input
              required
              type="number"
              step="0.000001"
              min="-90"
              max="90"
              className={estiloInput}
              value={coords.lat}
              onChange={(e) => setCoords({ ...coords, lat: e.target.value })}
              placeholder="Ej.: 10.506000"
            />
          </Campo>
          <Campo etiqueta="Longitud *">
            <input
              required
              type="number"
              step="0.000001"
              min="-180"
              max="180"
              className={estiloInput}
              value={coords.lon}
              onChange={(e) => setCoords({ ...coords, lon: e.target.value })}
              placeholder="Ej.: -66.914500"
            />
          </Campo>
          <Campo etiqueta="Elevación (m s. n. m.) *">
            <input
              required
              type="number"
              step="0.01"
              className={estiloInput}
              value={coords.elev}
              onChange={(e) => setCoords({ ...coords, elev: e.target.value })}
              placeholder="Ej.: 902.00"
            />
          </Campo>
          <div className="flex gap-2">
            <button type="submit" disabled={buscando} className={`${estiloBoton} flex-1`}>
              {buscando ? 'Escaneando…' : 'Escanear RA'}
            </button>
            <button
              type="button"
              disabled={gpsCargando}
              onClick={usarMiGPS}
              className={estiloBotonSecundario}
              title="Usar ubicación actual del dispositivo"
            >
              {gpsCargando ? '…' : 'GPS'}
            </button>
          </div>
        </form>
      </div>

      {/* Resultado del escaneo espacial */}
      {resultado && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 space-y-3">
            {/* Selector de vista: Satélite / Mapa / Radar 3D */}
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-gray-200 bg-gray-100 p-1 text-xs font-medium">
              {[
                { id: 'satelite', texto: 'Satélite' },
                { id: 'mapa', texto: 'Mapa' },
                { id: 'radar', texto: 'Radar 3D' },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setVistaMapa(op.id)}
                  className={`rounded-md py-1.5 transition ${
                    vistaMapa === op.id
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {op.texto}
                </button>
              ))}
            </div>

            {vistaMapa === 'radar' ? (
              <RadarRA
                anclajes={resultado.anclajes}
                seleccionado={seleccionado}
                onSeleccionar={setSeleccionado}
              />
            ) : (
              centroMapa && (
                <MapaGoogleRA
                  lat={centroMapa.lat}
                  lon={centroMapa.lon}
                  etiqueta={centroMapa.etiqueta}
                  tipoMapa={vistaMapa === 'satelite' ? 'h' : 'm'}
                  zoom={zoom}
                  onCambiarZoom={setZoom}
                />
              )
            )}

            {anclajeActivo && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-xs">
                <p className="font-semibold uppercase tracking-wide text-emerald-800">
                  Recurso 3D enfocado · #{anclajeActivo.num_anclaje}
                </p>
                <p className="text-sm font-bold text-gray-900">{anclajeActivo.nombre_hito}</p>
                <p className="font-mono text-gray-800">{anclajeActivo.id_recurso_3d}</p>
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-gray-700">
                  <span>Distancia 3D: <strong>{anclajeActivo.distancia_3d_metros.toFixed(2)} m</strong></span>
                  <span>Radio: <strong>{anclajeActivo.radio_activacion.toFixed(1)} m</strong></span>
                  <span>Altitud: <strong>{anclajeActivo.altitud_snm.toFixed(2)} m</strong></span>
                  <span>Escala: <strong>{anclajeActivo.escala}x</strong></span>
                  <span>Azimut: <strong>{anclajeActivo.azimut}°</strong></span>
                  <span>Inclinación: <strong>{anclajeActivo.inclinacion}°</strong></span>
                  <span>Rotación: <strong>{anclajeActivo.rotacion}°</strong></span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900">
                Anclajes activados en tu rango ({resultado.total})
              </h2>
              <span className="text-xs text-gray-500">
                Posición: {resultado.posicion.latitud.toFixed(5)}, {resultado.posicion.longitud.toFixed(5)} · {resultado.posicion.elevacion} m
              </span>
            </div>

            {resultado.anclajes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
                No hay puntos de anclaje 3D cuyo radio de activación cubra estas coordenadas.
                Prueba seleccionar uno de los hitos de referencia arriba o ajustar la elevación.
              </div>
            ) : (
              <div className="space-y-3">
                {resultado.anclajes.map((a) => {
                  const clave = `${a.nombre_estado}|${a.nombre_municipio}|${a.nombre_parroquia}|${a.nombre_hito}|${a.num_anclaje}`;
                  const activo = seleccionado === clave;
                  return (
                    <div
                      key={clave}
                      onClick={() => setSeleccionado(clave)}
                      className={`cursor-pointer rounded-lg border p-4 transition ${
                        activo
                          ? 'border-emerald-500 bg-emerald-50/40 shadow-sm'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {a.nombre_hito}{' '}
                            <span className="font-normal text-gray-500">
                              — Anclaje #{a.num_anclaje}
                            </span>
                          </p>
                          <p className="text-xs text-gray-500">
                            {a.nombre_parroquia}, {a.nombre_municipio} ({a.nombre_estado})
                          </p>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          {a.distancia_3d_metros.toFixed(2)} m (radio {a.radio_activacion} m)
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-700">
                        <code className="rounded bg-gray-100 px-2 py-0.5 font-semibold text-gray-900">
                          {a.id_recurso_3d}
                        </code>
                        <span>Altitud s. n. m.: <strong>{a.altitud_snm.toFixed(2)} m</strong></span>
                        <span>· Azimut: <strong>{a.azimut}°</strong></span>
                        <span>· Inclinación: <strong>{a.inclinacion}°</strong></span>
                        <span>· Rotación: <strong>{a.rotacion}°</strong></span>
                        <span>· Escala: <strong>{a.escala}x</strong></span>
                      </div>

                      {a.hipervinculos.length > 0 && (
                        <div className="mt-3 border-t border-gray-100 pt-2">
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                            Hipervínculos culturales asociados
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {a.hipervinculos.map((url) => (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs text-blue-700 hover:bg-blue-100"
                              >
                                {url}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}