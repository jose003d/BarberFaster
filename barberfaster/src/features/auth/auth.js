import { BASE_URL, handleResponse } from "../../shared/services/api.js";

const leerHosts = (valor) => (valor || "")
  .split(",")
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

const HOST_ACTUAL = window.location.hostname.toLowerCase();

// Dominios dedicados al panel SUPERADMIN (VITE_SUPERADMIN_HOSTS, separados por coma):
// en ellos la raíz "/" abre directamente el panel.
const HOSTS_SUPERADMIN = leerHosts(import.meta.env.VITE_SUPERADMIN_HOSTS);

// Dominios públicos donde el panel también funciona dentro de la app sin saltar
// al dominio dedicado (VITE_SUPERADMIN_HOSTS_COMPARTIDOS). La raíz sigue siendo pública.
const HOSTS_SUPERADMIN_COMPARTIDOS = leerHosts(import.meta.env.VITE_SUPERADMIN_HOSTS_COMPARTIDOS);

export const ES_HOST_SUPERADMIN = HOSTS_SUPERADMIN.includes(HOST_ACTUAL);

// En desarrollo también se permite localhost.
export const SUPERADMIN_HABILITADO = ES_HOST_SUPERADMIN
  || HOSTS_SUPERADMIN_COMPARTIDOS.includes(HOST_ACTUAL)
  || (import.meta.env.DEV && ["localhost", "127.0.0.1", "[::1]"].includes(HOST_ACTUAL));

// Abre el panel SUPERADMIN siempre en el dominio actual (p. ej. barberfaster.site/superadmin),
// sin redirigir nunca a otro dominio.
export function irAlPanelSuperadmin(navigate) {
  navigate("/superadmin");
}

export const PANEL_POR_ROL = {
  SUPERADMIN: "/superadmin",
  ADMINISTRADOR: "/dashboard",
  BARBERO: "/barbero",
};

export async function loginUsuario(identificador, password) {
  const response = await fetch(`${BASE_URL}/Auth/login.php`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identificador, password }),
  });
  return handleResponse(response);
}

export async function solicitarRecuperacionContrasena(correo) {
  const response = await fetch(`${BASE_URL}/Auth/solicitar_recuperacion.php`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo }),
  });
  return handleResponse(response);
}

export async function restablecerContrasena(correo, codigo, contrasenaNueva) {
  const response = await fetch(`${BASE_URL}/Auth/restablecer_contrasena.php`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, codigo, contrasena_nueva: contrasenaNueva }),
  });
  return handleResponse(response);
}

export async function cerrarSesion() {
  const response = await fetch(`${BASE_URL}/Auth/logout.php`, {
    method: "POST",
    credentials: "same-origin",
  });
  return handleResponse(response);
}

// Clave de sessionStorage con la contraseña temporal cuando se entra desde el
// botón del correo de aprobación; la usa el cambio obligatorio de contraseña.
export const CLAVE_CONTRASENA_TEMPORAL = "bf_contrasena_temporal";
