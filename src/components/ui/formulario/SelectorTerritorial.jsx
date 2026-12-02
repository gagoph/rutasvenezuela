'use client';

import { useState } from 'react';
import { estados, municipios, parroquias } from '@/datos-ejemplo/territorio';
import { Campo } from '@/components/ui/formulario/Campo';
import { Selector } from '@/components/ui/formulario/Selector';

/** Cascada Estado → Municipio → Parroquia. Los homónimos se distinguen por su cascada. */
export function SelectorTerritorial({ estadoId = '', municipioId = '', parroquiaId = '', obligatorio = true }) {
    const [e, setE] = useState(estadoId);
    const [m, setM] = useState(municipioId);
    const [p, setP] = useState(parroquiaId);
    const muns = municipios.filter((x) => x.estadoId === e);
    const pars = parroquias.filter((x) => x.municipioId === m);
    return (<>
      <Campo etiqueta="Estado" obligatorio={obligatorio}>
        <Selector marcador="Selecciona un estado" value={e} onChange={(ev) => { setE(ev.target.value); setM(''); setP(''); }} opciones={estados.map((x) => ({ valor: x.id, etiqueta: x.nombre }))}/>
      </Campo>
      <Campo etiqueta="Municipio" obligatorio={obligatorio} ayuda="Único dentro de su estado">
        <Selector marcador="Selecciona un municipio" value={m} disabled={!e} onChange={(ev) => { setM(ev.target.value); setP(''); }} opciones={muns.map((x) => ({ valor: x.id, etiqueta: x.nombre }))}/>
      </Campo>
      <Campo etiqueta="Parroquia" obligatorio={obligatorio} ayuda="Única dentro de su municipio">
        <Selector marcador="Selecciona una parroquia" value={p} disabled={!m} onChange={(ev) => setP(ev.target.value)} opciones={pars.map((x) => ({ valor: x.id, etiqueta: x.nombre }))}/>
      </Campo>
    </>);
}
