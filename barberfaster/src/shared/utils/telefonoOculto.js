// Teléfono autorrellenado al escribir la cédula: el servidor solo entrega "••••••4567"
// para que nadie lea el número de otra persona. Al pedir el código, el servidor usa el
// número registrado para esa cédula (ver backend/verificacion/comun.php).

export const telefonoEstaOculto = (telefono) => String(telefono || "").includes("•");

// Un teléfono sirve para pedir el código si son 10 dígitos o el oculto "••••••4567".
export const telefonoListo = (telefono) =>
  /^\d{10}$/.test(telefono) || /^•{6}\d{4}$/.test(telefono);

// Al escribir sobre un teléfono oculto se empieza de cero con lo que el cliente teclea,
// en vez de mezclar los 4 dígitos visibles con los nuevos.
export const actualizarTelefono = (actual, valorEscrito) => {
  if (telefonoEstaOculto(actual)) {
    const escritoNuevo = String(valorEscrito).length > actual.length
      ? String(valorEscrito).replace(/•/g, "").slice(4)
      : "";
    return escritoNuevo.replace(/\D/g, "").slice(0, 10);
  }
  let digitos = String(valorEscrito).replace(/\D/g, "");
  if (digitos.startsWith("57") && digitos.length > 10) digitos = digitos.slice(2);
  return digitos.slice(0, 10);
};
