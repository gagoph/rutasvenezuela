'use client';

import { MapaEsquematico } from '@/components/ui/dominio/MapaEsquematico';
import { Campo } from '@/components/ui/formulario/Campo';
import { Entrada } from '@/components/ui/formulario/Entrada';

/** Siempre tres campos numéricos decimales separados + vista previa esquemática con marcador. */
export function CamposUbicacion({ latitud, longitud, elevacion, prefijo = '' }) {
    const num = (v) => (v === undefined ? undefined : String(v).replace('.', ','));
    return (<div className="col-span-full grid grid-cols-[1fr_1fr] gap-x-5 gap-y-5">
      <Campo etiqueta="Latitud" obligatorio ayuda="Latitud entre −90 y 90">
        <Entrada name={`${prefijo}latitud`} inputMode="decimal" defaultValue={num(latitud)} placeholder="10,5061"/>
      </Campo>
      <Campo etiqueta="Longitud" obligatorio ayuda="Longitud entre −180 y 180">
        <Entrada name={`${prefijo}longitud`} inputMode="decimal" defaultValue={num(longitud)} placeholder="−66,9146"/>
      </Campo>
      <Campo etiqueta="Elevación" obligatorio ayuda="Metros sobre el nivel del mar (m s. n. m.)">
        <Entrada name={`${prefijo}elevacion`} inputMode="decimal" defaultValue={num(elevacion)} sufijo="m s. n. m." className="pr-24"/>
      </Campo>
      <MapaEsquematico latitud={latitud} longitud={longitud} className="row-span-1"/>
    </div>);
}
