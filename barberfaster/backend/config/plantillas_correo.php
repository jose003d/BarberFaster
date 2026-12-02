<?php
// backend/config/plantillas_correo.php
// Diseño común de los correos de BarberFaster (HTML + texto plano) y de los PDF
// que se adjuntan. Cada caso tiene su función que devuelve el mensaje completo:
//   ['asunto' => ..., 'texto' => ..., 'html' => ..., 'adjuntos' => [...]]
// y se envía con enviarCorreoPlantilla($para, $mensaje).

require_once __DIR__ . '/correo.php';
require_once __DIR__ . '/pdf.php';

// Colores de la marca (DESIGN.md).
const CORREO_PETROLEO = '#0e3b40';
const CORREO_NARANJA = '#ea5728';
const CORREO_CIAN = '#2bcfce';
const CORREO_TEXTO = '#1a1a1a';
const CORREO_TENUE = '#4d5656';
const CORREO_SUPERFICIE = '#f3f7f7';
const CORREO_LINEA = '#d3dcdc';

if (!function_exists('enviarCorreoPlantilla')) {
    function enviarCorreoPlantilla(string $para, array $mensaje): bool
    {
        return enviarCorreo(
            $para,
            $mensaje['asunto'],
            $mensaje['texto'],
            $mensaje['html'] ?? null,
            $mensaje['adjuntos'] ?? []
        );
    }
}

if (!function_exists('fechaColombia')) {
    function fechaColombia(): string
    {
        $fecha = new DateTime('now', new DateTimeZone('America/Bogota'));
        return $fecha->format('d/m/Y H:i') . ' (hora de Colombia)';
    }
}

// ---------------------------------------------------------------------------
// Casos de correo
// ---------------------------------------------------------------------------

if (!function_exists('mensajeRecuperacionContrasena')) {
    // El código vence en 15 minutos: no lleva PDF, no tiene sentido guardarlo.
    function mensajeRecuperacionContrasena(string $codigo): array
    {
        $contenido = [
            'etiqueta' => 'Recuperación de contraseña',
            'titulo' => 'Tu código de verificación',
            'parrafos' => [
                'Recibimos una solicitud para restablecer la contraseña de tu cuenta en BarberFaster. Ingresa este código en la pantalla de recuperación:',
            ],
            'destacado' => $codigo,
            'notas' => [
                'El código vence en 15 minutos y solo puede usarse una vez.',
                'Si no solicitaste este cambio, ignora este mensaje: tu contraseña sigue igual.',
            ],
        ];

        return [
            'asunto' => 'Código de recuperación de contraseña - BarberFaster',
            'texto' => textoPlanoCorreo($contenido),
            'html' => htmlCorreo($contenido),
            'adjuntos' => [],
        ];
    }
}

if (!function_exists('mensajeBarberiaAprobada')) {
    /**
     * @param array{nombre_admin:string, documento_admin:string, correo_admin:string,
     *   nombre_barberia:string, direccion:string, ciudad:string, telefono_barberia:string,
     *   contrasena_temporal:string, url_login:string, url_acceso?:string, id_solicitud?:int,
     *   telefono_admin?:string, fecha_solicitud?:string} $d
     */
    function mensajeBarberiaAprobada(array $d): array
    {
        $fecha = fechaColombia();
        $datosAcceso = [
            'Ingresa en' => $d['url_login'],
            'Usuario' => $d['documento_admin'] . ' (o tu correo ' . $d['correo_admin'] . ')',
            'Contraseña temporal' => $d['contrasena_temporal'],
        ];
        $datosBarberia = [
            'Barbería' => $d['nombre_barberia'],
            'Dirección' => $d['direccion'],
            'Ciudad' => $d['ciudad'],
            'Teléfono' => $d['telefono_barberia'],
            'Administrador' => $d['nombre_admin'],
            'Fecha de aprobación' => $fecha,
        ];

        $contenido = [
            'etiqueta' => 'Solicitud aprobada',
            'titulo' => '¡Bienvenido, ' . $d['nombre_admin'] . '!',
            'parrafos' => [
                'Tu solicitud fue aprobada y la barbería "' . $d['nombre_barberia'] . '" ya está activa en BarberFaster.',
                'Pulsa el botón «Iniciar sesión» y entrarás directamente, sin copiar la contraseña. El sistema te pedirá elegir una contraseña propia. Después podrás administrar tu personal, servicios, agenda y el perfil de tu barbería.',
            ],
            'bloques' => [
                ['titulo' => 'Datos para iniciar sesión', 'datos' => $datosAcceso],
                ['titulo' => 'Datos de tu barbería', 'datos' => $datosBarberia],
            ],
            'boton' => ['texto' => 'Iniciar sesión', 'url' => $d['url_acceso'] ?? $d['url_login']],
            'notas' => [
                'Adjuntamos la constancia de aprobación en PDF para que la conserves.',
                'Si no solicitaste esta barbería, ignora este mensaje y contacta al equipo de BarberFaster.',
            ],
        ];

        // El PDF se guarda y se reenvía: lleva el usuario pero nunca la contraseña.
        // Todo sale de lo que la barbería llenó en el formulario de solicitud.
        $numero = 'BF-' . date('Y') . '-' . str_pad((string) ($d['id_solicitud'] ?? 0), 5, '0', STR_PAD_LEFT);
        $datosAdministrador = ['Documento' => $d['documento_admin'], 'Nombre' => $d['nombre_admin']];
        if (($d['telefono_admin'] ?? '') !== '') {
            $datosAdministrador['Teléfono'] = $d['telefono_admin'];
        }
        $datosAdministrador['Correo registrado'] = $d['correo_admin'];
        $datosAdministrador['Acceso al panel'] = $d['url_login'];

        $pdf = pdfConstancia([
            'titulo_documento' => 'Constancia de aprobación',
            'numero' => $numero,
            'titulo' => $d['nombre_barberia'],
            'parrafos' => [
                'BarberFaster certifica que la solicitud de registro de la barbería "' . $d['nombre_barberia']
                    . '", ubicada en ' . $d['direccion'] . ', ' . $d['ciudad'] . ', presentada por '
                    . $d['nombre_admin'] . ' (documento ' . $d['documento_admin'] . '), fue revisada y aprobada.',
                'La barbería queda activa en la plataforma y su administrador puede gestionar personal, servicios, agenda y perfil desde el panel.',
            ],
            'bloques' => [
                ['titulo' => 'Datos de la solicitud', 'datos' => array_filter([
                    'Número de constancia' => $numero,
                    'Fecha de solicitud' => $d['fecha_solicitud'] ?? '',
                    'Fecha de aprobación' => $fecha,
                ], static fn ($v) => $v !== '')],
                ['titulo' => 'Datos de la barbería', 'datos' => [
                    'Nombre' => $d['nombre_barberia'],
                    'Dirección' => $d['direccion'],
                    'Ciudad' => $d['ciudad'],
                    'Teléfono' => $d['telefono_barberia'],
                ]],
                ['titulo' => 'Administrador', 'datos' => $datosAdministrador],
            ],
            'notas' => [
                'La contraseña temporal se envió solo en el cuerpo del correo y debe cambiarse en el primer inicio de sesión. Por seguridad no se incluye en este documento.',
            ],
            'fecha' => $fecha,
        ]);

        return [
            'asunto' => 'Tu barbería fue aprobada - Datos de acceso a BarberFaster',
            'texto' => textoPlanoCorreo($contenido),
            'html' => htmlCorreo($contenido),
            'adjuntos' => [[
                'nombre' => 'Constancia-' . $numero . '-' . nombreArchivoSeguro($d['nombre_barberia']) . '.pdf',
                'tipo' => 'application/pdf',
                'contenido' => $pdf,
            ]],
        ];
    }
}

if (!function_exists('mensajeSolicitudNoAprobada')) {
    /**
     * Aviso al solicitante de por qué su barbería no pudo aprobarse.
     * Solo explica el problema con los datos que él mismo envió: nunca dice
     * a qué cuenta, rol o barbería pertenecen el documento o el correo.
     *
     * @param array{nombre_admin:string, nombre_barberia:string, id_solicitud:int,
     *   url_solicitud:string, url_login:string} $d
     * @param string $motivo DOCUMENTO_REGISTRADO | CORREO_REGISTRADO
     */
    function mensajeSolicitudNoAprobada(array $d, string $motivo): array
    {
        $explicaciones = [
            'DOCUMENTO_REGISTRADO' => [
                'parrafo' => 'El documento de identidad que indicaste para el administrador ya está asociado a una cuenta en BarberFaster, y cada documento solo puede tener una cuenta.',
                'pasos' => [
                    'Si ya tienes una cuenta en BarberFaster, contacta al equipo de BarberFaster para revisar cómo vincular tu barbería.',
                    'Si el documento quedó mal escrito, envía una nueva solicitud con el número correcto.',
                ],
            ],
            'CORREO_REGISTRADO' => [
                'parrafo' => 'El correo electrónico que indicaste para el administrador ya está asociado a una cuenta en BarberFaster, y cada correo solo puede tener una cuenta.',
                'pasos' => [
                    'Envía una nueva solicitud usando un correo electrónico diferente para el administrador.',
                    'Si olvidaste la contraseña de tu cuenta, puedes recuperarla desde la pantalla de inicio de sesión.',
                ],
            ],
        ];
        $explicacion = $explicaciones[$motivo] ?? [
            'parrafo' => 'Algunos de los datos del administrador no pudieron validarse.',
            'pasos' => ['Revisa la información y envía una nueva solicitud.'],
        ];

        $contenido = [
            'etiqueta' => 'Solicitud no aprobada',
            'titulo' => 'Hola, ' . $d['nombre_admin'],
            'parrafos' => [
                'Revisamos tu solicitud para unir la barbería "' . $d['nombre_barberia'] . '" a BarberFaster, pero por ahora no pudimos aprobarla.',
                $explicacion['parrafo'],
            ],
            'bloques' => [
                ['titulo' => 'Qué puedes hacer', 'datos' => array_combine(
                    array_map(static fn ($i) => 'Opción ' . ($i + 1), array_keys($explicacion['pasos'])),
                    $explicacion['pasos']
                )],
                ['titulo' => 'Tu solicitud', 'datos' => [
                    'Número' => '#' . $d['id_solicitud'],
                    'Barbería' => $d['nombre_barberia'],
                    'Fecha de revisión' => fechaColombia(),
                ]],
            ],
            'boton' => ['texto' => 'Enviar una nueva solicitud', 'url' => $d['url_solicitud']],
            'notas' => [
                'Por seguridad no compartimos información de otras cuentas.',
                'Si no enviaste esta solicitud, ignora este mensaje.',
            ],
        ];

        return [
            'asunto' => 'Tu solicitud de barbería necesita una corrección - BarberFaster',
            'texto' => textoPlanoCorreo($contenido),
            'html' => htmlCorreo($contenido),
            'adjuntos' => [],
        ];
    }
}

// ---------------------------------------------------------------------------
// Diseño
// ---------------------------------------------------------------------------

if (!function_exists('mayusculas')) {
    // strtoupper() no convierte letras acentuadas (á, ñ) en UTF-8.
    function mayusculas(string $texto): string
    {
        return function_exists('mb_strtoupper') ? mb_strtoupper($texto, 'UTF-8') : strtoupper($texto);
    }
}

if (!function_exists('nombreArchivoSeguro')) {
    function nombreArchivoSeguro(string $texto): string
    {
        $base = strtr($texto, [
            'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n',
            'Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U', 'Ü' => 'U', 'Ñ' => 'N',
        ]);
        $base = preg_replace('/[^A-Za-z0-9]+/', '-', $base) ?? '';
        $base = trim($base, '-');
        return $base !== '' ? substr($base, 0, 60) : 'barberia';
    }
}

if (!function_exists('textoPlanoCorreo')) {
    // Versión en texto plano: la leen los clientes de correo que no muestran HTML.
    function textoPlanoCorreo(array $c): string
    {
        $lineas = [mayusculas($c['etiqueta']), '', $c['titulo'], ''];
        foreach ($c['parrafos'] ?? [] as $parrafo) {
            $lineas[] = $parrafo;
            $lineas[] = '';
        }
        if (isset($c['destacado'])) {
            $lineas[] = '    ' . $c['destacado'];
            $lineas[] = '';
        }
        foreach ($c['bloques'] ?? [] as $bloque) {
            $lineas[] = mayusculas($bloque['titulo']);
            foreach ($bloque['datos'] as $etiqueta => $valor) {
                $lineas[] = $etiqueta . ': ' . $valor;
            }
            $lineas[] = '';
        }
        foreach ($c['notas'] ?? [] as $nota) {
            $lineas[] = $nota;
        }
        $lineas[] = '';
        $lineas[] = '-- ';
        $lineas[] = 'BarberFaster · Las barberías de Sonsón en un solo lugar';
        return implode("\n", $lineas);
    }
}

if (!function_exists('htmlCorreo')) {
    // Correo HTML con tablas y estilos en línea (lo que Gmail y Outlook respetan).
    function htmlCorreo(array $c): string
    {
        $e = static fn (string $t): string => htmlspecialchars($t, ENT_QUOTES, 'UTF-8');
        $fuente = "font-family:'Segoe UI',Helvetica,Arial,sans-serif;";
        $cuerpo = '';

        $cuerpo .= '<p style="margin:0 0 10px;' . $fuente . 'font-size:12px;letter-spacing:2px;text-transform:uppercase;color:' . CORREO_TENUE . ';">' . $e($c['etiqueta']) . '</p>';
        $cuerpo .= '<h1 style="margin:0 0 20px;' . $fuente . 'font-size:26px;line-height:1.2;font-weight:800;color:' . CORREO_PETROLEO . ';">' . $e($c['titulo']) . '</h1>';

        foreach ($c['parrafos'] ?? [] as $parrafo) {
            $cuerpo .= '<p style="margin:0 0 16px;' . $fuente . 'font-size:15px;line-height:1.6;color:' . CORREO_TEXTO . ';">' . $e($parrafo) . '</p>';
        }

        if (isset($c['destacado'])) {
            $cuerpo .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr>'
                . '<td align="center" style="background:' . CORREO_SUPERFICIE . ';border-left:4px solid ' . CORREO_NARANJA . ';padding:22px 12px;' . $fuente . 'font-size:34px;font-weight:800;letter-spacing:10px;color:' . CORREO_PETROLEO . ';">'
                . $e($c['destacado']) . '</td></tr></table>';
        }

        foreach ($c['bloques'] ?? [] as $bloque) {
            $filas = '';
            foreach ($bloque['datos'] as $etiqueta => $valor) {
                $filas .= '<p style="margin:0 0 8px;' . $fuente . 'word-break:break-word;overflow-wrap:anywhere;font-size:14px;line-height:1.5;color:' . CORREO_TEXTO . ';"><strong>' . $e($etiqueta) . ':</strong> ' . $e($valor) . '</p>';
            }
            $cuerpo .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr>'
                . '<td style="background:' . CORREO_SUPERFICIE . ';border-left:4px solid ' . CORREO_NARANJA . ';padding:18px 22px 10px;">'
                . '<p style="margin:0 0 12px;' . $fuente . 'font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:' . CORREO_PETROLEO . ';">' . $e($bloque['titulo']) . '</p>'
                . $filas . '</td></tr></table>';
        }

        if (isset($c['boton'])) {
            $cuerpo .= '<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:8px auto 24px;"><tr>'
                . '<td style="background:' . CORREO_NARANJA . ';">'
                . '<a href="' . $e($c['boton']['url']) . '" style="display:inline-block;padding:14px 34px;' . $fuente . 'font-size:15px;font-weight:700;color:#000000;text-decoration:none;">' . $e($c['boton']['texto']) . '</a>'
                . '</td></tr></table>';
        }

        foreach ($c['notas'] ?? [] as $nota) {
            $cuerpo .= '<p style="margin:0 0 10px;' . $fuente . 'font-size:13px;line-height:1.55;color:' . CORREO_TENUE . ';">' . $e($nota) . '</p>';
        }

        $anio = date('Y');
        // El mismo ícono de la pestaña del navegador, servido desde el sitio público.
        $urlSitio = configValor('APP_URL');
        $logo = is_string($urlSitio) && str_starts_with($urlSitio, 'https://')
            ? rtrim($urlSitio, '/') . '/favicon.png'
            : null;
        return '<!doctype html><html lang="es"><head><meta charset="utf-8">'
            . '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $e($c['titulo']) . '</title>'
            . '<style>@media (max-width:520px){.bf-celda{padding-left:22px!important;padding-right:22px!important}.bf-marco{padding:0!important}}</style></head>'
            . '<body style="margin:0;padding:0;background:#e8eeee;">'
            . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8eeee;"><tr><td align="center" class="bf-marco" style="padding:32px 12px;">'
            . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">'
            // Encabezado: franja petróleo con el nombre de la marca y línea naranja.
            . '<tr><td align="center" style="background:' . CORREO_PETROLEO . ';border-right:6px solid ' . CORREO_CIAN . ';padding:26px 24px;">'
            . '<table role="presentation" cellpadding="0" cellspacing="0"><tr>'
            . ($logo !== null
                ? '<td style="padding-right:16px;vertical-align:middle;"><img src="' . $e($logo) . '" width="104" height="56" alt="" style="display:block;border:0;width:104px;height:56px;"></td>'
                : '')
            . '<td style="vertical-align:middle;' . $fuente . 'font-size:28px;line-height:28px;font-weight:900;letter-spacing:-0.5px;">'
            . '<span style="color:' . CORREO_NARANJA . ';">BARBER</span><br><span style="color:#ffffff;">FASTER</span>'
            . '</td></tr></table>'
            . '</td></tr>'
            . '<tr><td style="height:4px;line-height:4px;font-size:0;background:' . CORREO_NARANJA . ';">&nbsp;</td></tr>'
            . '<tr><td class="bf-celda" style="padding:36px 40px 28px;">' . $cuerpo . '</td></tr>'
            . '<tr><td class="bf-celda" style="border-top:1px solid ' . CORREO_LINEA . ';padding:20px 40px 28px;' . $fuente . 'font-size:12px;line-height:1.5;color:' . CORREO_TENUE . ';">'
            . 'Este es un mensaje automático de BarberFaster; por favor no respondas a este correo.<br>© ' . $anio . ' BarberFaster</td></tr>'
            . '</table></td></tr></table></body></html>';
    }
}

if (!function_exists('pdfConstancia')) {
    // Documento A4 con el mismo diseño del correo: encabezado petróleo, bloques de datos y pie.
    function pdfConstancia(array $c): string
    {
        $pdf = new PdfSimple($c['titulo_documento'] . ' - BarberFaster');
        $pdf->nuevaPagina();
        $ancho = $pdf->ancho();
        $margen = 56;
        $util = $ancho - $margen * 2;

        // Encabezado: franja petróleo, logo (el mismo ícono de la pestaña del
        // navegador) y la marca apilada: BARBER en naranja, FASTER en blanco.
        $altoEncabezado = 112;
        $pdf->rectangulo(0, 0, $ancho, $altoEncabezado, CORREO_PETROLEO);
        $pdf->rectangulo($ancho - 6, 0, 6, $altoEncabezado, CORREO_CIAN);
        $pdf->rectangulo(0, $altoEncabezado, $ancho, 4, CORREO_NARANJA);

        $xMarca = $margen;
        $rgb = @file_get_contents(__DIR__ . '/recursos/logo-rgb.bin');
        $alfa = @file_get_contents(__DIR__ . '/recursos/logo-alfa.bin');
        if (is_string($rgb) && is_string($alfa)) {
            $altoLogo = 60;
            $anchoLogo = $altoLogo * 359 / 192;
            $pdf->imagen($margen, ($altoEncabezado - $altoLogo) / 2, $anchoLogo, $altoLogo, $rgb, $alfa, 359, 192);
            $xMarca = $margen + $anchoLogo + 16;
        }
        $pdf->texto($xMarca, 54, 'BARBER', 25, CORREO_NARANJA, true, -0.5);
        $pdf->texto($xMarca, 79, 'FASTER', 25, '#ffffff', true, -0.5);

        $pdf->textoDerecha($ancho - $margen, 50, mayusculas($c['titulo_documento']), 10, '#ffffff', true);
        if (isset($c['numero'])) {
            $pdf->textoDerecha($ancho - $margen, 66, $c['numero'], 9, CORREO_NARANJA, true);
        }
        $pdf->textoDerecha($ancho - $margen, 81, $c['fecha'], 8.5, '#b8d3d5');

        // Título y párrafos.
        $y = 166;
        $pdf->texto($margen, $y, mayusculas($c['titulo_documento']), 9, CORREO_TENUE, false, 1.5);
        $y += 30;
        foreach ($pdf->partirLineas($c['titulo'], $util, 22, true) as $linea) {
            $pdf->texto($margen, $y, $linea, 22, CORREO_PETROLEO, true);
            $y += 27;
        }
        $y += 6;
        foreach ($c['parrafos'] ?? [] as $parrafo) {
            $y = $pdf->parrafo($margen, $y, $util, $parrafo, 11, CORREO_TEXTO) + 8;
        }

        // Pie de cada página; si el contenido no cabe, sigue en una página nueva.
        $alto = $pdf->alto();
        $limite = $alto - 84;
        $pie = static function () use ($pdf, $alto, $ancho, $margen, $c): void {
            $pdf->linea($margen, $alto - 64, $ancho - $margen, $alto - 64, CORREO_LINEA);
            $pdf->texto($margen, $alto - 46, 'BarberFaster · Las barberías de Sonsón en un solo lugar', 8.5, CORREO_TENUE);
            $pdf->textoDerecha(
                $ancho - $margen,
                $alto - 46,
                isset($c['numero']) ? 'Constancia ' . $c['numero'] : 'Documento generado automáticamente',
                8.5,
                CORREO_TENUE
            );
        };
        $asegurarEspacio = static function (float $necesario) use (&$y, $limite, $pdf, $pie): void {
            if ($y + $necesario > $limite) {
                $pie();
                $pdf->nuevaPagina();
                $pdf->rectangulo(0, 0, $pdf->ancho(), 6, CORREO_NARANJA);
                $y = 60;
            }
        };

        // Bloques de datos con borde naranja a la izquierda.
        foreach ($c['bloques'] ?? [] as $bloque) {
            $y += 6;
            $filas = [];
            foreach ($bloque['datos'] as $etiqueta => $valor) {
                $prefijo = $etiqueta . ': ';
                $anchoPrefijo = $pdf->medir($prefijo, 10.5, true);
                $lineas = $pdf->partirLineas((string) $valor, $util - 44 - $anchoPrefijo, 10.5);
                $filas[] = [$prefijo, $anchoPrefijo, $lineas];
            }
            $altoBloque = 38;
            foreach ($filas as $fila) {
                $altoBloque += count($fila[2]) * 14 + 4;
            }
            $asegurarEspacio($altoBloque);
            $pdf->rectangulo($margen, $y, $util, $altoBloque, CORREO_SUPERFICIE);
            $pdf->rectangulo($margen, $y, 4, $altoBloque, CORREO_NARANJA);
            $pdf->texto($margen + 22, $y + 22, mayusculas($bloque['titulo']), 9, CORREO_PETROLEO, true, 1.2);
            $yFila = $y + 42;
            foreach ($filas as [$prefijo, $anchoPrefijo, $lineas]) {
                $pdf->texto($margen + 22, $yFila, $prefijo, 10.5, CORREO_TEXTO, true);
                foreach ($lineas as $linea) {
                    $pdf->texto($margen + 22 + $anchoPrefijo, $yFila, $linea, 10.5, CORREO_TEXTO);
                    $yFila += 14;
                }
                $yFila += 4;
            }
            $y += $altoBloque + 10;
        }

        $y += 10;
        foreach ($c['notas'] ?? [] as $nota) {
            $lineasNota = $pdf->partirLineas($nota, $util, 9.5);
            $asegurarEspacio(count($lineasNota) * 9.5 * 1.45);
            $y = $pdf->parrafo($margen, $y, $util, $nota, 9.5, CORREO_TENUE) + 6;
        }
        $pie();

        return $pdf->salida();
    }
}
