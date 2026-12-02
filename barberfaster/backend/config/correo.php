<?php
// backend/config/correo.php
// Envío de correos del sistema (recuperación de contraseña, aprobación de barberías, etc.).
//
// Si SMTP_HOST, SMTP_USER y SMTP_PASS están definidos en el .env del servidor,
// el correo sale por SMTP autenticado con un buzón real del dominio (en Hostinger:
// smtp.hostinger.com puerto 465, buzón tipo no-reply@barberfaster.site). Sin esa
// configuración se usa mail() de PHP, que en hosting compartido suele perderse o
// llegar a spam.
//
// El diseño de los mensajes (HTML y PDF) está en plantillas_correo.php.

require_once __DIR__ . '/env.php';

if (!function_exists('enviarCorreo')) {
    /**
     * Envía un correo. $html es opcional (se manda junto al texto plano) y
     * $adjuntos es una lista de ['nombre' => ..., 'tipo' => ..., 'contenido' => bytes].
     */
    function enviarCorreo(string $para, string $asunto, string $texto, ?string $html = null, array $adjuntos = []): bool
    {
        $remitente = configValor('PASSWORD_RESET_FROM') ?? configValor('SMTP_USER');
        if (!is_string($remitente) || !filter_var($remitente, FILTER_VALIDATE_EMAIL)) {
            error_log('Correo: falta PASSWORD_RESET_FROM o SMTP_USER con un correo válido.');
            return false;
        }
        if (!filter_var($para, FILTER_VALIDATE_EMAIL)) {
            return false;
        }
        $nombreRemitente = configValor('MAIL_FROM_NAME') ?? 'BarberFaster';

        $host = configValor('SMTP_HOST');
        $usuario = configValor('SMTP_USER');
        $clave = configValor('SMTP_PASS');
        if ($host !== null && $usuario !== null && $clave !== null) {
            try {
                // Hostinger solo deja enviar como el mismo buzón que inicia sesión.
                $remitenteSmtp = filter_var($usuario, FILTER_VALIDATE_EMAIL) ? $usuario : $remitente;
                [$cabecerasMime, $cuerpo] = construirCuerpoMime($texto, $html, $adjuntos);
                $dominio = substr(strrchr($remitenteSmtp, '@') ?: '@localhost', 1);
                $mensaje = 'Date: ' . date(DATE_RFC2822) . "\r\n"
                    . 'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $dominio . ">\r\n"
                    . 'From: ' . cabeceraCodificada($nombreRemitente) . " <{$remitenteSmtp}>\r\n"
                    . "To: <{$para}>\r\n"
                    . 'Subject: ' . cabeceraCodificada($asunto) . "\r\n"
                    . $cabecerasMime
                    . "\r\n"
                    . $cuerpo;
                return enviarCorreoSmtp(
                    $host,
                    (int) (configValor('SMTP_PORT', '465')),
                    $usuario,
                    $clave,
                    $remitenteSmtp,
                    $para,
                    $mensaje
                );
            } catch (Throwable $error) {
                error_log('Correo SMTP: ' . $error->getMessage());
                return false;
            }
        }

        [$cabecerasMime, $cuerpo] = construirCuerpoMime($texto, $html, $adjuntos);
        $cabeceras = 'From: ' . cabeceraCodificada($nombreRemitente) . " <{$remitente}>\r\n"
            . "Reply-To: {$remitente}\r\n"
            . rtrim($cabecerasMime, "\r\n");
        // -f fija el remitente del sobre; sin él muchos servidores rechazan el correo.
        return mail($para, cabeceraCodificada($asunto), $cuerpo, $cabeceras, '-f' . $remitente);
    }
}

if (!function_exists('cabeceraCodificada')) {
    // Codifica un texto con acentos para usarlo en una cabecera (asunto, nombre).
    function cabeceraCodificada(string $texto): string
    {
        $texto = str_replace(["\r", "\n"], ' ', $texto);
        return '=?UTF-8?B?' . base64_encode($texto) . '?=';
    }
}

if (!function_exists('construirCuerpoMime')) {
    /**
     * Arma el cuerpo MIME: texto plano, HTML opcional (multipart/alternative) y
     * adjuntos opcionales (multipart/mixed). Todo va en base64, así que ninguna
     * línea puede empezar con "." y cortar el DATA de SMTP.
     *
     * @return array{0:string,1:string} [cabeceras MIME terminadas en CRLF, cuerpo]
     */
    function construirCuerpoMime(string $texto, ?string $html, array $adjuntos): array
    {
        $b64 = static fn (string $datos): string => chunk_split(base64_encode($datos), 76, "\r\n");
        $crlf = static fn (string $t): string => str_replace("\n", "\r\n", str_replace(["\r\n", "\r"], "\n", $t));

        $parteTexto = "Content-Type: text/plain; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . $b64($crlf($texto));

        // Parte principal: solo texto, o texto + HTML como alternativas.
        if ($html !== null) {
            $limiteAlt = 'alt_' . bin2hex(random_bytes(10));
            $principalCabeceras = "Content-Type: multipart/alternative; boundary=\"{$limiteAlt}\"\r\n";
            $principalCuerpo = "--{$limiteAlt}\r\n" . $parteTexto
                . "--{$limiteAlt}\r\n"
                . "Content-Type: text/html; charset=UTF-8\r\n"
                . "Content-Transfer-Encoding: base64\r\n\r\n"
                . $b64($crlf($html))
                . "--{$limiteAlt}--\r\n";
        } else {
            $principalCabeceras = "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n";
            $principalCuerpo = $b64($crlf($texto));
        }

        if ($adjuntos === []) {
            return ["MIME-Version: 1.0\r\n" . $principalCabeceras, $principalCuerpo];
        }

        $limite = 'mix_' . bin2hex(random_bytes(10));
        $cuerpo = "--{$limite}\r\n" . $principalCabeceras . "\r\n" . $principalCuerpo;
        foreach ($adjuntos as $adjunto) {
            $nombre = preg_replace('/[^A-Za-z0-9._-]/', '_', (string) ($adjunto['nombre'] ?? 'adjunto'));
            $tipo = preg_replace('/[^a-z0-9.+\/-]/i', '', (string) ($adjunto['tipo'] ?? 'application/octet-stream'));
            $cuerpo .= "--{$limite}\r\n"
                . "Content-Type: {$tipo}; name=\"{$nombre}\"\r\n"
                . "Content-Disposition: attachment; filename=\"{$nombre}\"\r\n"
                . "Content-Transfer-Encoding: base64\r\n\r\n"
                . $b64((string) ($adjunto['contenido'] ?? ''));
        }
        $cuerpo .= "--{$limite}--\r\n";
        return ["MIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"{$limite}\"\r\n", $cuerpo];
    }
}

if (!function_exists('enviarCorreoSmtp')) {
    // Cliente SMTP mínimo: SSL implícito (465) o STARTTLS (587), AUTH LOGIN.
    // $mensaje es el correo completo (cabeceras + cuerpo MIME) ya armado.
    function enviarCorreoSmtp(
        string $host,
        int $puerto,
        string $usuario,
        string $clave,
        string $remitente,
        string $para,
        string $mensaje
    ): bool {
        $ssl = $puerto === 465;
        $conexion = @stream_socket_client(
            ($ssl ? 'ssl://' : 'tcp://') . $host . ':' . $puerto,
            $codigoError,
            $mensajeError,
            15,
            STREAM_CLIENT_CONNECT,
            stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]])
        );
        if ($conexion === false) {
            throw new RuntimeException("No se pudo conectar a {$host}:{$puerto} ({$mensajeError}).");
        }
        stream_set_timeout($conexion, 30);

        $leer = static function () use ($conexion): string {
            $respuesta = '';
            while (($linea = fgets($conexion, 515)) !== false) {
                $respuesta .= $linea;
                // La última línea de una respuesta tiene un espacio tras el código.
                if (strlen($linea) < 4 || $linea[3] === ' ') {
                    break;
                }
            }
            return $respuesta;
        };
        // $etiqueta es lo que se registra en el log si falla (nunca las credenciales ni el mensaje).
        $comando = static function (?string $linea, array $esperados, string $etiqueta) use ($conexion, $leer): string {
            if ($linea !== null) {
                fwrite($conexion, $linea . "\r\n");
            }
            $respuesta = $leer();
            $codigo = (int) substr($respuesta, 0, 3);
            if (!in_array($codigo, $esperados, true)) {
                throw new RuntimeException("SMTP respondió '" . trim($respuesta) . "' en el paso {$etiqueta}.");
            }
            return $respuesta;
        };

        try {
            $dominioLocal = preg_replace('/[^a-z0-9.-]/i', '', substr(strrchr($remitente, '@') ?: '@localhost', 1)) ?: 'localhost';
            $comando(null, [220], 'saludo');
            $comando('EHLO ' . $dominioLocal, [250], 'EHLO');
            if (!$ssl) {
                $comando('STARTTLS', [220], 'STARTTLS');
                if (!stream_socket_enable_crypto($conexion, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    throw new RuntimeException('No se pudo iniciar TLS.');
                }
                $comando('EHLO ' . $dominioLocal, [250], 'EHLO');
            }
            $comando('AUTH LOGIN', [334], 'AUTH');
            $comando(base64_encode($usuario), [334], 'AUTH usuario');
            $comando(base64_encode($clave), [235], 'AUTH contraseña (revisa SMTP_USER / SMTP_PASS)');
            $comando('MAIL FROM:<' . $remitente . '>', [250], 'MAIL FROM (el remitente debe ser el buzón de SMTP_USER)');
            $comando('RCPT TO:<' . $para . '>', [250, 251], 'RCPT TO');
            $comando('DATA', [354], 'DATA');
            $comando(rtrim($mensaje, "\r\n") . "\r\n.", [250], 'envío del mensaje');
            fwrite($conexion, "QUIT\r\n");
            return true;
        } finally {
            fclose($conexion);
        }
    }
}
