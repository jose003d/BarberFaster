<?php
// backend/clientes/buscar.php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';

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
        // teléfono completo: solo sus 2 últimos dígitos para que el cliente reconozca
        // cuál registró. El número completo lo escribe él y se comprueba con el código.
        $digitos = preg_replace('/\D/', '', (string)$cliente['telefono']);
        $finalTelefono = strlen($digitos) >= 2 ? substr($digitos, -2) : '';
        echo json_encode([
            "status" => "success",
            "encontrado" => true,
            "datos" => [
                "dni" => $cliente['dni'],
                "nombre" => $cliente['nombre'],
                "telefono_oculto" => $finalTelefono !== '' ? '••• ••• ••' . $finalTelefono : '',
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