'use client';
// Autor: Andrés Castellanos — carga una lista para un <select> desde /api/opciones/<tipo>
import { useEffect, useState } from 'react';

export default function useOpciones(tipo) {
  const [datos, setDatos] = useState([]);
  useEffect(() => {
    let activo = true;
    fetch(`/api/opciones/${tipo}`)
      .then((r) => r.json())
      .then((d) => activo && Array.isArray(d) && setDatos(d))
      .catch(() => {});
    return () => { activo = false; };
  }, [tipo]);
  return datos;
}
