'use client';

import { Boton } from '@/components/ui/Boton';

/** Pie de formulario: "Guardar" y "Cancelar". */
export function BotonesFormulario({ guardar = 'Guardar', cancelarA }) {
    return (<div className="mt-8 flex justify-end gap-3 border-t border-borde pt-5">
      <Boton variante="secundario" to={cancelarA}>Cancelar</Boton>
      <Boton type="submit">{guardar}</Boton>
    </div>);
}
