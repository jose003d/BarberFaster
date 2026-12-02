<?php
// backend/barberias/notificar_solicitud.php
// El SUPERADMIN le escribe al solicitante explicando por qué su barbería no
// pudo aprobarse. El motivo se vuelve a calcular aquí (no se acepta del
// navegador) y el correo solo va a la dirección que el solicitante registró.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/auth.php';
require_once __DIR__ . '/../config/plantillas_correo.php';
require_once __DIR__ . '/motivos_solicitud.php';

// Evita enviar el mismo aviso varias veces seguidas (doble clic, recargas).
const ESPERA_ENTRE_AVISOS_SEGUNDOS = 300;

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'mensaje' => 'Método no permitido.']);
    exit();
}

try {
    requerirRol($pdo, ['SUPERADMIN']);
    $datos = json_decode(file_get_contents('php://input'), true);
    $idSolicitud = filter_var(is_array($datos) ? ($datos['id_solicitud'] ?? null) : null, FILTER_VALIDATE_INT);
    if (!$idSolicitud || $idSolicitud < 1) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'mensaje' => 'La solicitud no es válida.']);
        exit();
    }

    $stmt = $pdo->prepare("SELECT * FROM solicitudes_barberia WHERE id_solicitud = :id LIMIT 1");
    $stmt->execute([':id' => $idSolicitud]);
    $solicitud = $stmt->fetch();
    if (!$solicitud || $solicitud['estado'] !== 'PENDIENTE') {
        http_response_code(409);
        echo json_encode(['status' => 'error', 'mensaje' => 'La solicitud ya fue atendida o no existe.']);
        exit();
    }

    $motivo = motivoConflictoSolicitud($pdo, $solicitud);
    if ($motivo === null) {
        http_response_code(409);
        echo json_encode([
            'status' => 'error',
            'mensaje' => 'Esta solicitud ya no tiene conflictos. Puedes intentar aprobarla de nuevo.',
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $marca = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR
        . 'bf_aviso_solicitud_' . $idSolicitud . '_' . $motivo;
    $ultimoAviso = @filemtime($marca);
    if ($ultimoAviso !== false && time() - $ultimoAviso < ESPERA_ENTRE_AVISOS_SEGUNDOS) {
        http_response_code(429);
        echo json_encode([
            'status' => 'error',
            'mensaje' => 'Ya se envió un mensaje a esta solicitud hace poco. Espera unos minutos antes de reenviarlo.',
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $host = preg_replace('/[^a-z0-9.:-]/i', '', (string) ($_SERVER['HTTP_HOST'] ?? ''));
    $urlBase = rtrim(configValor('APP_URL') ?? ($host !== '' ? 'https://' . $host : ''), '/');

    $enviado = false;
    try {
        $enviado = enviarCorreoPlantilla($solicitud['correo_admin'], mensajeSolicitudNoAprobada([
            'nombre_admin' => (string) $solicitud['nombre_admin'],
            'nombre_barberia' => (string) $solicitud['nombre_barberia'],
            'id_solicitud' => (int) $solicitud['id_solicitud'],
            'url_solicitud' => $urlBase . '/solicitar-barberia',
            'url_login' => $urlBase . '/login',
        ], $motivo));
    } catch (Throwable $errorCorreo) {
        error_log('Correo de solicitud no aprobada: ' . $errorCorreo->getMessage());
    }

    if (!$enviado) {
        http_response_code(502);
        echo json_encode([
            'status' => 'error',
            'mensaje' => 'No se pudo enviar el mensaje. Revisa la configuración del servicio de correo.',
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    @touch($marca);
    echo json_encode([
        'status' => 'success',
        'mensaje' => 'Se envió un mensaje a ' . $solicitud['correo_admin'] . ' explicando por qué no se pudo aprobar la solicitud.',
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al notificar solicitud de barbería: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['status' => 'error', 'mensaje' => 'No se pudo enviar el mensaje.']);
}
