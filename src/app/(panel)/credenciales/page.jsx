// Autor: Samuel Sangroni (C.I. 30.849.206) — Validación de rol en servidor
import Aviso from "@/components/ui/Aviso";
import { leerSesion } from "@/lib/sesion";
import Vista from "./Vista";

const ROLES_PERMITIDOS = ["visitante", "guia", "comercio", "administrador"];

export default async function Pagina() {
  const sesion = await leerSesion();
  if (!ROLES_PERMITIDOS.includes(sesion?.rol)) {
    return <Aviso>Solo visitantes, guías, comercios y el administrador pueden consultar credenciales.</Aviso>;
  }
  return <Vista rol={sesion.rol} />;
}
