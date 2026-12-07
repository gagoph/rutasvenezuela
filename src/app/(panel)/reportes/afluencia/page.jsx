// Autor: Samuel Sangroni (C.I. 30.849.206) — Validación de rol en servidor
import Aviso from "@/components/ui/Aviso";
import { leerSesion } from "@/lib/sesion";
import Vista from "./Vista";

const ROLES_PERMITIDOS = ["institucion","administrador"];

export default async function Pagina() {
  const sesion = await leerSesion();
  if (!ROLES_PERMITIDOS.includes(sesion?.rol)) {
    return <Aviso>Solo las instituciones y el administrador pueden consultar el reporte de afluencia, calidad y seguridad.</Aviso>;
  }
  return <Vista />;
}
