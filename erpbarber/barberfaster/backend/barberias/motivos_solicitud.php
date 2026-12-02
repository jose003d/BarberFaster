<?php
// backend/barberias/motivos_solicitud.php
// Motivos por los que una solicitud de barbería no puede aprobarse.
// Lo usan resolver_solicitud.php (para avisar al SUPERADMIN) y
// notificar_solicitud.php (para escribirle al solicitante). El motivo se
// calcula siempre en el servidor: el navegador nunca decide qué se envía.

const MOTIVO_DOCUMENTO_REGISTRADO = 'DOCUMENTO_REGISTRADO';
const MOTIVO_CORREO_REGISTRADO = 'CORREO_REGISTRADO';

const MENSAJES_MOTIVO_SOLICITUD = [
    MOTIVO_DOCUMENTO_REGISTRADO => 'El documento del administrador ya pertenece a una cuenta.',
    MOTIVO_CORREO_REGISTRADO => 'El correo del administrador ya pertenece a una cuenta.',
];

if (!function_exists('motivoConflictoSolicitud')) {
    /** Devuelve el código del motivo que impide aprobar la solicitud, o null si no hay conflicto. */
    function motivoConflictoSolicitud(PDO $pdo, array $solicitud): ?string
    {
        $stmt = $pdo->prepare("
            SELECT documento, correo
            FROM usuarios
            WHERE documento = :documento OR correo = :correo
            LIMIT 1
        ");
        $stmt->execute([
            ':documento' => $solicitud['documento_admin'],
            ':correo' => $solicitud['correo_admin'],
        ]);
        $duplicado = $stmt->fetch();
        if (!$duplicado) {
            return null;
        }
        return $duplicado['documento'] === $solicitud['documento_admin']
            ? MOTIVO_DOCUMENTO_REGISTRADO
            : MOTIVO_CORREO_REGISTRADO;
    }
}
