<?php

declare(strict_types=1);

require_once '../config/database.php';
require_once '../verificacion/comun.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responder(405, false, 'Método no permitido.');
}

try {
    $cliente = obtenerClienteAutenticado($pdo);
} catch (Throwable $e) {
    error_log('Error al validar sesión para listar citas: ' . $e->getMessage());
    responder(500, false, 'No se pudieron cargar las citas.');
}
if ($cliente === false) {
    responder(401, false, 'La sesión venció o los datos no coinciden. Verifica nuevamente tu WhatsApp.');
}

// Mantenimiento: marca como atendidas las citas confirmadas del cliente que ya
// terminaron, para que pueda calificarlas sin esperar a que el barbero abra su agenda.
// Misma regla que listar_barbero_perfil.php. Si falla, se registra y el listado sigue.
$ahora = (new DateTimeImmutable('now', new DateTimeZone('America/Bogota')))->format('Y-m-d H:i:s');

try {
    $actualizarVencidas = $pdo->prepare("
        UPDATE citas
        SET estado = 'COMPLETADA'
        WHERE dni_cliente = ?
          AND estado = 'CONFIRMADA'
          AND NOT EXISTS (
              SELECT 1
              FROM wompi_pagos p
              WHERE p.id_cita = citas.id_cita AND p.estado <> 'APPROVED'
          )
          AND CONCAT(fecha, ' ', hora_fin) <= ?
    ");
    $actualizarVencidas->execute([$cliente['dni'], $ahora]);
} catch (Throwable $errorMantenimiento) {
    error_log('Citas del cliente: no se pudo actualizar el estado de las citas: ' . $errorMantenimiento->getMessage());
}

try {
    $stmt = $pdo->prepare("
        -- Los servicios van en una subconsulta: sin GROUP BY la consulta funciona
        -- también con ONLY_FULL_GROUP_BY (modo estricto de MySQL en producción).
        SELECT
            c.id_cita,
            c.id_barberia,
            b.nombre AS nombre_barberia,
            c.id_barbero,
            bar.nombre_completo AS nombre_barbero,
            c.fecha,
            c.hora_inicio,
            c.hora_fin,
            c.precio_total,
            c.estado,
            c.notas,
            r.calificacion,
            (CONCAT(c.fecha, ' ', c.hora_fin) <= ?) AS finalizada,
            (
                r.id_resena IS NULL
                AND (
                    c.estado = 'COMPLETADA'
                    OR (c.estado = 'CONFIRMADA' AND CONCAT(c.fecha, ' ', c.hora_fin) <= ?)
                )
            ) AS calificable,
            (
                SELECT GROUP_CONCAT(s.nombre SEPARATOR ', ')
                FROM cita_servicios cs
                INNER JOIN servicios s ON cs.id_servicio = s.id_servicio
                WHERE cs.id_cita = c.id_cita
            ) AS servicios_nombres
        FROM citas c
        INNER JOIN barberias b ON c.id_barberia = b.id_barberia
        INNER JOIN usuarios bar
            ON c.id_barbero = bar.id_usuario AND (bar.rol = 'BARBERO' OR (bar.rol = 'ADMINISTRADOR' AND bar.atiende_clientes = 1))
        LEFT JOIN resenas r ON r.id_cita = c.id_cita
        WHERE c.dni_cliente = ?
        ORDER BY c.fecha DESC, c.hora_inicio DESC
    ");
    $stmt->execute([$ahora, $ahora, $cliente['dni']]);
    $citas = array_map(static function (array $cita): array {
        $cita['finalizada'] = (bool)$cita['finalizada'];
        $cita['calificable'] = (bool)$cita['calificable'];
        return $cita;
    }, $stmt->fetchAll());
    responder(200, true, 'Citas del cliente cargadas.', ['datos' => $citas]);
} catch (Throwable $e) {
    error_log('Error al listar las citas del cliente: ' . $e->getMessage());
    // TEMPORAL (diagnóstico): el cliente ya está autenticado por WhatsApp.
    responder(500, false, 'No se pudieron cargar las citas.', ['detalle' => $e->getMessage()]);
}
