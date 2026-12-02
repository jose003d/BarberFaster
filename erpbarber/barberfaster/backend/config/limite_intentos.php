<?php

// Límite sencillo de intentos por clave (teléfono, documento, IP...) guardado en
// archivos temporales, igual que los códigos OTP. Sirve para frenar a quien prueba
// contraseñas o pide códigos de WhatsApp una y otra vez.

function rutaLimiteIntentos(string $clave): string
{
    return sys_get_temp_dir() . '/limite_' . hash('sha256', $clave) . '.json';
}

// Devuelve los momentos (time()) de los intentos que siguen dentro de la ventana.
function leerIntentosRecientes(string $clave, int $ventanaSegundos): array
{
    $ruta = rutaLimiteIntentos($clave);
    if (!is_file($ruta)) {
        return [];
    }
    $datos = json_decode((string) @file_get_contents($ruta), true);
    if (!is_array($datos)) {
        return [];
    }
    $desde = time() - $ventanaSegundos;
    return array_values(array_filter($datos, static fn ($t): bool => is_int($t) && $t > $desde));
}

// Segundos que faltan para poder intentar de nuevo, o 0 si todavía se puede.
function segundosHastaNuevoIntento(string $clave, int $maximo, int $ventanaSegundos): int
{
    $intentos = leerIntentosRecientes($clave, $ventanaSegundos);
    if (count($intentos) < $maximo) {
        return 0;
    }
    sort($intentos);
    // Se libera un cupo cuando el intento más antiguo que cuenta sale de la ventana.
    $liberaEn = $intentos[count($intentos) - $maximo] + $ventanaSegundos;
    return max(1, $liberaEn - time());
}

function registrarIntento(string $clave, int $ventanaSegundos): void
{
    $intentos = leerIntentosRecientes($clave, $ventanaSegundos);
    $intentos[] = time();
    @file_put_contents(rutaLimiteIntentos($clave), json_encode($intentos), LOCK_EX);
}

function borrarIntentos(string $clave): void
{
    $ruta = rutaLimiteIntentos($clave);
    if (is_file($ruta)) {
        @unlink($ruta);
    }
}

function ipCliente(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? 'desconocida');
}

// Texto amable con el tiempo de espera: "1 minuto", "12 minutos", "40 segundos".
function textoEspera(int $segundos): string
{
    if ($segundos < 60) {
        return $segundos . ' segundos';
    }
    $minutos = (int) ceil($segundos / 60);
    return $minutos === 1 ? '1 minuto' : $minutos . ' minutos';
}
