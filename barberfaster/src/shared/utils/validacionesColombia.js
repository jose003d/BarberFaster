// Reglas compartidas para documentos y códigos de clientes colombianos.
// Deben coincidir con backend/config/validaciones.php.

export const DOCUMENTO_MIN_DIGITOS = 6;
export const DOCUMENTO_MAX_DIGITOS = 10;
export const CODIGO_DIGITOS = 6;

// Cédula de ciudadanía: entre 6 y 10 dígitos y no empieza por 0.
export const PATRON_DOCUMENTO = `[1-9][0-9]{${DOCUMENTO_MIN_DIGITOS - 1},${DOCUMENTO_MAX_DIGITOS - 1}}`;
export const PATRON_CODIGO = `[0-9]{${CODIGO_DIGITOS}}`;

export const MENSAJE_DOCUMENTO_INVALIDO =
  'El número de documento debe tener entre 6 y 10 dígitos, solo números y sin empezar por 0.';
export const MENSAJE_CODIGO_INVALIDO = 'El código debe tener exactamente 6 dígitos.';

const regexDocumento = new RegExp(`^${PATRON_DOCUMENTO}$`);
const regexCodigo = new RegExp(`^${PATRON_CODIGO}$`);

// Limpia lo que escribe el usuario: solo dígitos, sin ceros iniciales y con el máximo permitido.
export function limpiarDocumento(valor) {
  return String(valor ?? '')
    .replace(/\D/g, '')
    .replace(/^0+/, '')
    .slice(0, DOCUMENTO_MAX_DIGITOS);
}

export function limpiarCodigo(valor) {
  return String(valor ?? '').replace(/\D/g, '').slice(0, CODIGO_DIGITOS);
}

export function documentoValido(valor) {
  return regexDocumento.test(String(valor ?? '').trim());
}

export function codigoValido(valor) {
  return regexCodigo.test(String(valor ?? '').trim());
}

// Props listas para un <input> de documento: el navegador bloquea el envío si no cumple.
// Sin maxLength a propósito: así un pegado como "1.023.456.789" no se corta antes de
// limpiarlo; limpiarDocumento ya recorta a 10 dígitos.
export const propsInputDocumento = {
  inputMode: 'numeric',
  minLength: DOCUMENTO_MIN_DIGITOS,
  pattern: PATRON_DOCUMENTO,
  title: MENSAJE_DOCUMENTO_INVALIDO,
  autoComplete: 'off',
};

// Teléfono colombiano de 10 dígitos: celular (empieza por 3) o fijo (empieza por 60).
export const TELEFONO_DIGITOS = 10;
export const PATRON_TELEFONO = '(3[0-9]{9}|60[0-9]{8})';
export const MENSAJE_TELEFONO_INVALIDO =
  'El teléfono debe tener 10 dígitos: un celular que empiece por 3 o un fijo que empiece por 60.';

const regexTelefono = new RegExp(`^${PATRON_TELEFONO}$`);

// Deja solo dígitos y quita el indicativo +57 si lo pegaron con él.
export function limpiarTelefono(valor) {
  let digitos = String(valor ?? '').replace(/\D/g, '');
  if (digitos.length > TELEFONO_DIGITOS && digitos.startsWith('57')) digitos = digitos.slice(2);
  return digitos.slice(0, TELEFONO_DIGITOS);
}

export function telefonoValido(valor) {
  return regexTelefono.test(String(valor ?? '').trim());
}

// Props listas para un <input> de teléfono: el navegador bloquea el envío si no cumple.
export const propsInputTelefono = {
  type: 'tel',
  inputMode: 'numeric',
  minLength: TELEFONO_DIGITOS,
  pattern: PATRON_TELEFONO,
  title: MENSAJE_TELEFONO_INVALIDO,
  placeholder: '3001234567',
  autoComplete: 'tel-national',
};

// Nombre completo: al menos dos palabras de 2 letras o más (nombre y apellido), sin números.
export const PATRON_NOMBRE_COMPLETO = '[^0-9]*\\p{L}{2,}\\s+\\p{L}{2,}[^0-9]*';
export const MENSAJE_NOMBRE_COMPLETO_INVALIDO =
  'Escribe nombre y apellido separados por un espacio, sin números.';

const regexNombreCompleto = new RegExp(`^${PATRON_NOMBRE_COMPLETO}$`, 'u');

export function nombreCompletoValido(valor) {
  return regexNombreCompleto.test(String(valor ?? '').trim());
}

export const propsInputNombreCompleto = {
  pattern: PATRON_NOMBRE_COMPLETO,
  title: MENSAJE_NOMBRE_COMPLETO_INVALIDO,
  placeholder: 'Nombre y apellido',
  autoComplete: 'name',
};

export const propsInputCodigo = {
  inputMode: 'numeric',
  minLength: CODIGO_DIGITOS,
  pattern: PATRON_CODIGO,
  title: MENSAJE_CODIGO_INVALIDO,
  autoComplete: 'one-time-code',
};
