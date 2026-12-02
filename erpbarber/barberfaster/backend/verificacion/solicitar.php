<?php

// Genera un código OTP temporal y solicita su envío al teléfono del cliente.

declare(strict_types=1);

// Carga normalización, utilidades OTP, mensajería y respuestas comunes.
require_once __DIR__ . '/comun.php';
require_once __DIR__ . '/../config/validaciones.php';

// Configura CORS y termina solicitudes preflight del navegador.
setCorsHeaders();
manejarPreflight();

$datos = obtenerJsonBody();
$telefono = obtenerTexto($datos, 'telefono');
$dniCliente = obtenerTexto($datos, 'dni_cliente');
$nombreCliente = obtenerTexto($datos, 'nombre_cliente');
$contexto = [];

// Rechaza números vacíos o que no tengan un formato admitido.
if ($telefono === '') {
    responder(400, false, 'El número de teléfono es obligatorio.');
}

// Si la pantalla autorrellenó el teléfono oculto (••••••4567), se usa el número
// registrado para esa cédula. El código llega al dueño real del número.
$telefonoEnviado = $telefono;
$telefonoOculto = telefonoEstaOculto($telefono);
if ($telefonoOculto) {
    $telefono = resolverTelefonoOculto($telefono, $dniCliente) ?? '';
    if ($telefono === '') {
        responder(422, false, 'No encontramos ese teléfono para esta cédula. Escribe tu número completo.');
    }
}

$telefonoNormalizado = normalizarTelefono($telefono);
if (!telefonoValido($telefono)) {
    responder(422, false, 'El número de teléfono no es válido. Usa formato internacional o celular colombiano.');
}

if ($dniCliente !== '' || $nombreCliente !== '') {
    if ($dniCliente === '' || $nombreCliente === '') {
        responder(400, false, 'Ingresa el nombre y el DNI de tu perfil.');
    }
    if (!documentoColombiaValido($dniCliente)) {
        responder(422, false, MENSAJE_DOCUMENTO_INVALIDO);
    }
    if (longitudCaracteres($nombreCliente) > 100) {
        responder(422, false, 'El nombre no puede superar 100 caracteres.');
    }

    try {
        require_once __DIR__ . '/../config/database.php';
        $stmt = $pdo->prepare('SELECT telefono FROM clientes WHERE dni = ?');
        $stmt->execute([$dniCliente]);
        $cliente = $stmt->fetch();
    } catch (Throwable $e) {
        error_log('Error al validar cliente antes del OTP: ' . $e->getMessage());
        responder(500, false, 'No se pudieron validar los datos del cliente.');
    }

    // Un documento sin registro de cliente se crea al verificar el código. Esto incluye
    // a administradores y barberos: su cuenta de trabajo (usuarios) es aparte y
    // también pueden reservar como clientes.
    if ($cliente && normalizarTelefono((string)$cliente['telefono']) !== $telefonoNormalizado) {
        responder(422, false, 'Esta cédula está registrada con otro teléfono (' . ocultarTelefono((string)$cliente['telefono']) . '). Usa ese número o pide ayuda a la barbería.');
    }

    $contexto = ['dni_cliente' => $dniCliente, 'nombre_cliente' => $nombreCliente, 'cliente_nuevo' => !$cliente];
}

// Evita que alguien pida códigos sin parar (cada uno es un mensaje de WhatsApp pagado
// y una molestia para el dueño del número): 1 por minuto y 5 por hora para cada
// teléfono, y 20 por hora para cada conexión.
require_once __DIR__ . '/../config/limite_intentos.php';
$claveTelefonoMinuto = 'otp_min_' . $telefonoNormalizado;
$claveTelefonoHora = 'otp_hora_' . $telefonoNormalizado;
$claveIpOtp = 'otp_ip_' . ipCliente();
$esperaOtp = max(
    segundosHastaNuevoIntento($claveTelefonoMinuto, 1, 60),
    segundosHastaNuevoIntento($claveTelefonoHora, 5, 3600),
    segundosHastaNuevoIntento($claveIpOtp, 20, 3600)
);
if ($esperaOtp > 0) {
    responder(429, false, 'Ya pediste varios códigos. Espera ' . textoEspera($esperaOtp) . ' antes de pedir otro.');
}
registrarIntento($claveTelefonoMinuto, 60);
registrarIntento($claveTelefonoHora, 3600);
registrarIntento($claveIpOtp, 3600);

try {
    // Guarda el código con vencimiento y lo envía al proveedor WhatsApp.
    $codigo = generarCodigoOtp();
    guardarOtp($telefonoNormalizado, $codigo, 300, $contexto);
    $resultado = enviarMensajeWuapi($telefonoNormalizado, $codigo);
} catch (Throwable $e) {
    error_log('Error interno al preparar envío Wuapi: ' . $e->getMessage());
    $codigoError = strpos($e->getMessage(), 'Falta la variable de entorno') !== false
        ? 'credenciales_no_configuradas'
        : 'error_interno';
    responder(500, false, 'No se pudo generar o guardar el código de verificación.', [
        'codigo_error' => $codigoError,
    ]);
}

// Informa fallos del proveedor o confirma la entrega del código.
if ($resultado['ok'] !== true) {
    $codigoError = ($resultado['http_code'] ?? null) === 500 &&
        strpos($resultado['mensaje'] ?? '', 'extensión cURL') !== false
        ? 'curl_no_disponible'
        : 'error_proveedor';
    responder(502, false, 'No se pudo enviar el código por WhatsApp.', [
        'codigo_error' => $codigoError,
        'http_code' => $resultado['http_code'] ?? null,
        'codigo_proveedor' => $resultado['provider_code'] ?? null,
    ]);
}

responder(200, true, 'Código enviado correctamente.', [
    // Nunca se devuelve el número completo si la pantalla solo conocía el oculto.
    'telefono' => $telefonoOculto ? $telefonoEnviado : $telefonoNormalizado,
    'expira_en' => time() + 300,
]);
