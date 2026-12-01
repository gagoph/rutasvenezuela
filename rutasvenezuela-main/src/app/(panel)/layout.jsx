// Layout del panel (todo lo que requiere sesión). Héctor agrega el menú y la verificación de sesión.
export default function PanelLayout({ children }) {
  return <main className="min-h-screen">{children}</main>;
}
