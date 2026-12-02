'use client';

import clsx from 'clsx';
import { CLASES_CONTROL } from '@/components/ui/formulario/Entrada';

export function AreaTexto({ invalido, className, ...resto }) {
    return <textarea aria-invalid={invalido || undefined} rows={5} className={clsx(CLASES_CONTROL, 'h-auto py-2.5 leading-6', invalido ? 'border-rojo-texto' : 'border-borde-fuerte', className)} {...resto}/>;
}
