'use client';
// Autor: Andrés Castellanos — botón "Imprimir / PDF" de los reportes (el navegador permite guardar como PDF)
import { estiloBotonSecundario } from './Formulario';

export default function BotonImprimir() {
  return (
    <button type="button" onClick={() => window.print()} className={`${estiloBotonSecundario} print:hidden`}>
      Imprimir / PDF
    </button>
  );
}
