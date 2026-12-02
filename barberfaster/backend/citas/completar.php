<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/auth.php';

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
    $usuario = requerirRol($pdo, ['ADMINISTRADOR']);
    $data = json_decode(file_get_contents('php://input'), true);
    $idCita = filter_var(
        is_array($data) ? ($data['id_cita'] ?? null) : null,
        FILTER_VALIDATE_INT
    );
    if (!$idCita || $idCita < 1) {
        http_response_code(422);
        echo json_encode(['status' => 'error', 'mensaje' => 'Indica una cita válida.']);
        exit();
    }

    // Solo se puede completar una cita que ya empezó: así nadie califica un servicio
    // que aún no recibe. Se permite desde la hora de inicio por si el barbero termina antes.
    $ahora = (new DateTimeImmutable('now', new DateTimeZone('America/Bogota')))->format('Y-m-d H:i:s');
    $sql = "
        UPDATE citas
        SET estado = 'COMPLETADA'
        WHERE id_cita = :id_cita
          AND estado = 'CONFIRMADA'
          AND CONCAT(fecha, ' ', hora_inicio) <= :ahora
          AND NOT EXISTS (
              SELECT 1
              FROM wompi_pagos p
              WHERE p.id_cita = citas.id_cita AND p.estado <> 'APPROVED'
          )
    ";
    $parametros = [':id_cita' => $idCita, ':ahora' => $ahora];
    if ($usuario['rol'] === 'ADMINISTRADOR') {
        $sql .= ' AND id_barberia = :id_barberia';
        $parametros[':id_barberia'] = $usuario['id_barberia'];
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($parametros);
    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'mensaje' => 'La cita no existe, aún no está confirmada, todavía no ha empezado o pertenece a otra barbería.']);
        exit();
    }

    echo json_encode(['status' => 'success', 'mensaje' => 'La cita ha sido marcada como completada.']);
} catch (Throwable $error) {
    error_log('Error al completar una cita: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['status' => 'error', 'mensaje' => 'No se pudo completar la cita.']);
}
