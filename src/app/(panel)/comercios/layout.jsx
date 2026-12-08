// Responsable: Héctor Gago (C.I. 31.065.384) — A-01 Gestión de actores: solo el administrador
import SoloAdministrador from '@/modulos/actores/componentes/SoloAdministrador';

export default function Layout({ children }) {
  return <SoloAdministrador>{children}</SoloAdministrador>;
}
