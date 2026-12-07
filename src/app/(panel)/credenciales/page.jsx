// Autor: Samuel Sangroni (C.I. 30.849.206) — Validación de rol en servidor
import Aviso from "@/components/ui/Aviso";
import { leerSesion } from "@/lib/sesion";
import Vista from "./Vista";

const ROLES_PERMITIDOS = ["visitante","administrador"];

export default async function Pagina() {
  const sesion = await leerSesion();
  if (!ROLES_PERMITIDOS.includes(sesion?.rol)) {
    return <Aviso>Solo los visitantes pueden consultar sus credenciales digitales.</Aviso>;
  }
  return <Vista />;
}
