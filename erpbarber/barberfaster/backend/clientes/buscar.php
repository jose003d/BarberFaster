<?php
// backend/clientes/buscar.php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';
require_once __DIR__ . '/../verificacion/comun.php';

$dni = isset($_GET['dni']) && is_string($_GET['dni']) ? trim($_GET['dni']) : '';

if (!preg_match('/^\d{1,10}$/', $dni)) {
    http_response_code(422);
    echo json_encode(["status" => "error", "mensaje" => "El DNI debe tener máximo 10 dígitos."]);
    exit();
}

try {
    $stmt = $pdo->prepare("SELECT dni, nombre, telefono FROM clientes WHERE dni = ?");
    $stmt->execute([$dni]);
    $cliente = $stmt->fetch();

    if ($cliente) {
        // Este endpoint es público (lo usa la reserva), así que nunca devuelve el
        // teléfono completo: solo "••••••4567". La pantalla lo autorrellena así y el
        // servidor usa el número registrado al enviar el código (resolverTelefonoOculto).
        echo json_encode([
            "status" => "success",
            "encontrado" => true,
            "datos" => [
                "dni" => $cliente['dni'],
                "nombre" => $cliente['nombre'],
                "telefono_oculto" => ocultarTelefono((string)$cliente['telefono']),
            ]
        ]);
    } else {
        echo json_encode([
            "status" => "success",
            "encontrado" => false,
            "mensaje" => "Cliente no registrado."
        ]);
    }
} catch (Exception $e) {
    error_log('Error al buscar cliente: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(["status" => "error", "mensaje" => "No se pudo buscar el cliente."]);
}