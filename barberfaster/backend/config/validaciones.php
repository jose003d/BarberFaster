<?php

// Reglas compartidas para validar datos de identificación colombianos.

const DOCUMENTO_MIN_DIGITOS = 6;
const DOCUMENTO_MAX_DIGITOS = 10;
const MENSAJE_DOCUMENTO_INVALIDO = 'El número de documento debe tener entre 6 y 10 dígitos, solo números y sin empezar por 0.';

// Cédula de ciudadanía colombiana: entre 6 y 10 dígitos y no empieza por 0.
function documentoColombiaValido(string $documento): bool
{
    return preg_match('/^[1-9]\d{' . (DOCUMENTO_MIN_DIGITOS - 1) . ',' . (DOCUMENTO_MAX_DIGITOS - 1) . '}$/', $documento) === 1;
}

const MENSAJE_TELEFONO_INVALIDO = 'El teléfono debe tener 10 dígitos: un celular que empiece por 3 o un fijo que empiece por 60.';

// Deja solo dígitos y quita el indicativo 57 si viene con él.
function limpiarTelefonoColombia(string $telefono): string
{
    $digitos = preg_replace('/\D+/', '', $telefono) ?? '';
    if (strlen($digitos) > 10 && str_starts_with($digitos, '57')) {
        $digitos = substr($digitos, 2);
    }
    return $digitos;
}

// Teléfono colombiano de 10 dígitos: celular (empieza por 3) o fijo (empieza por 60).
// Debe coincidir con PATRON_TELEFONO de src/shared/utils/validacionesColombia.js.
function telefonoColombiaValido(string $telefono): bool
{
    return preg_match('/^(3\d{9}|60\d{8})$/', $telefono) === 1;
}

// Corta la petición con 422 si el teléfono no es válido. Si es opcional, acepta vacío.
// Devuelve el teléfono limpio (solo los 10 dígitos) para guardarlo.
function exigirTelefonoColombia(string $telefono, bool $obligatorio = true): string
{
    $limpio = limpiarTelefonoColombia($telefono);
    if ($limpio === '' && !$obligatorio) {
        return '';
    }
    if (!telefonoColombiaValido($limpio)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'mensaje' => MENSAJE_TELEFONO_INVALIDO], JSON_UNESCAPED_UNICODE);
        exit();
    }
    return $limpio;
}

const MENSAJE_NOMBRE_COMPLETO_INVALIDO = 'Escribe nombre y apellido separados por un espacio, sin números.';

// Nombre completo: al menos dos palabras de 2 letras o más, sin números.
// Debe coincidir con PATRON_NOMBRE_COMPLETO de src/shared/utils/validacionesColombia.js.
function nombreCompletoValido(string $nombre): bool
{
    return preg_match('/^[^0-9]*\p{L}{2,}\s+\p{L}{2,}[^0-9]*$/u', trim($nombre)) === 1;
}

// Corta la petición con 422 si el nombre completo no es válido.
function exigirNombreCompleto(string $nombre): void
{
    if (!nombreCompletoValido($nombre)) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'mensaje' => MENSAJE_NOMBRE_COMPLETO_INVALIDO], JSON_UNESCAPED_UNICODE);
        exit();
    }
}

// Los códigos que enviamos por WhatsApp o correo tienen exactamente 6 dígitos.
function codigoVerificacionValido(string $codigo): bool
{
    return preg_match('/^\d{6}$/', $codigo) === 1;
}
