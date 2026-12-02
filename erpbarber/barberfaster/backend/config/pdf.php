<?php
// backend/config/pdf.php
// Generador de PDF mínimo, sin librerías externas (el hosting no usa Composer).
// Dibuja texto con Helvetica / Helvetica-Bold (acentos y ñ vía WinAnsi),
// rectángulos de color y líneas en páginas A4. Las coordenadas van en puntos,
// medidas desde la esquina superior izquierda.

if (!class_exists('PdfSimple')) {
    final class PdfSimple
    {
        private const ANCHO = 595.28;
        private const ALTO = 841.89;

        /** @var string[] contenido de cada página */
        private array $paginas = [];
        private string $titulo;
        /** @var array<int, array{rgb:string, alfa:?string, ancho:int, alto:int}> */
        private array $imagenes = [];

        // Anchos de Helvetica (AFM estándar) para ASCII 32..126, en milésimas de em.
        private const ANCHOS_REGULAR = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
        private const ANCHOS_NEGRITA = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

        public function __construct(string $titulo = '')
        {
            $this->titulo = $titulo;
        }

        public function nuevaPagina(): void
        {
            $this->paginas[] = '';
        }

        public function ancho(): float
        {
            return self::ANCHO;
        }

        public function alto(): float
        {
            return self::ALTO;
        }

        /** Rectángulo relleno. $color en hexadecimal (#rrggbb). */
        public function rectangulo(float $x, float $y, float $ancho, float $alto, string $color): void
        {
            $this->agregar(sprintf(
                "%s rg %.2F %.2F %.2F %.2F re f\n",
                $this->color($color),
                $x,
                self::ALTO - $y - $alto,
                $ancho,
                $alto
            ));
        }

        /**
         * Imagen RGB de 8 bits ya comprimida con zlib (y opcionalmente su canal
         * alfa, también comprimido). $ancho y $alto en puntos; $px/$py en píxeles.
         */
        public function imagen(float $x, float $y, float $ancho, float $alto, string $rgbZ, ?string $alfaZ, int $px, int $py): void
        {
            $indice = count($this->imagenes);
            $this->imagenes[] = ['rgb' => $rgbZ, 'alfa' => $alfaZ, 'ancho' => $px, 'alto' => $py];
            $this->agregar(sprintf(
                "q %.2F 0 0 %.2F %.2F %.2F cm /Im%d Do Q
",
                $ancho,
                $alto,
                $x,
                self::ALTO - $y - $alto,
                $indice
            ));
        }

        public function linea(float $x1, float $y1, float $x2, float $y2, string $color, float $grosor = 0.8): void
        {
            $this->agregar(sprintf(
                "%s RG %.2F w %.2F %.2F m %.2F %.2F l S\n",
                $this->color($color),
                $grosor,
                $x1,
                self::ALTO - $y1,
                $x2,
                self::ALTO - $y2
            ));
        }

        /** Texto en una línea; $y es la línea base. */
        public function texto(float $x, float $y, string $texto, float $tamano, string $color, bool $negrita = false, float $espaciado = 0): void
        {
            $this->agregar(sprintf(
                "BT /%s %.2F Tf %.2F Tc %s rg %.2F %.2F Td (%s) Tj ET\n",
                $negrita ? 'F2' : 'F1',
                $tamano,
                $espaciado,
                $this->color($color),
                $x,
                self::ALTO - $y,
                $this->escapar($this->aWinAnsi($texto))
            ));
        }

        /** Texto alineado a la derecha terminando en $xDerecha. */
        public function textoDerecha(float $xDerecha, float $y, string $texto, float $tamano, string $color, bool $negrita = false): void
        {
            $this->texto($xDerecha - $this->medir($texto, $tamano, $negrita), $y, $texto, $tamano, $color, $negrita);
        }

        /**
         * Párrafo con ajuste de línea. Devuelve la coordenada y debajo del último renglón.
         */
        public function parrafo(float $x, float $y, float $ancho, string $texto, float $tamano, string $color, bool $negrita = false, float $interlineado = 1.45): float
        {
            foreach ($this->partirLineas($texto, $ancho, $tamano, $negrita) as $linea) {
                $this->texto($x, $y, $linea, $tamano, $color, $negrita);
                $y += $tamano * $interlineado;
            }
            return $y;
        }

        /** @return string[] */
        public function partirLineas(string $texto, float $ancho, float $tamano, bool $negrita = false): array
        {
            $lineas = [];
            foreach (preg_split('/\R/u', $texto) ?: [''] as $parrafo) {
                $actual = '';
                foreach (preg_split('/\s+/u', trim($parrafo)) ?: [] as $palabra) {
                    if ($palabra === '') {
                        continue;
                    }
                    $prueba = $actual === '' ? $palabra : $actual . ' ' . $palabra;
                    if ($actual !== '' && $this->medir($prueba, $tamano, $negrita) > $ancho) {
                        $lineas[] = $actual;
                        $actual = $palabra;
                    } else {
                        $actual = $prueba;
                    }
                }
                $lineas[] = $actual;
            }
            return $lineas;
        }

        public function medir(string $texto, float $tamano, bool $negrita = false): float
        {
            $tabla = $negrita ? self::ANCHOS_NEGRITA : self::ANCHOS_REGULAR;
            $total = 0;
            $base = $this->sinAcentos($texto);
            $largo = strlen($base);
            for ($i = 0; $i < $largo; $i++) {
                $codigo = ord($base[$i]);
                $total += ($codigo >= 32 && $codigo <= 126) ? $tabla[$codigo - 32] : 556;
            }
            return $total * $tamano / 1000;
        }

        public function salida(): string
        {
            if ($this->paginas === []) {
                $this->nuevaPagina();
            }

            $objetos = [];
            $objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
            // 2 = árbol de páginas (se arma al final), 3 y 4 = fuentes, 5 = info.
            $objetos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
            $objetos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
            $objetos[5] = sprintf(
                '<< /Title (%s) /Producer (BarberFaster) /CreationDate (D:%s) >>',
                $this->escapar($this->aWinAnsi($this->titulo)),
                gmdate('YmdHis') . 'Z'
            );

            $siguiente = 6;
            $xobjetos = '';
            foreach ($this->imagenes as $indice => $imagen) {
                $idMascara = null;
                if ($imagen['alfa'] !== null) {
                    $idMascara = $siguiente++;
                    $objetos[$idMascara] = sprintf(
                        "<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length %d >>
stream
%s
endstream",
                        $imagen['ancho'],
                        $imagen['alto'],
                        strlen($imagen['alfa']),
                        $imagen['alfa']
                    );
                }
                $idImagen = $siguiente++;
                $objetos[$idImagen] = sprintf(
                    "<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode%s /Length %d >>
stream
%s
endstream",
                    $imagen['ancho'],
                    $imagen['alto'],
                    $idMascara !== null ? ' /SMask ' . $idMascara . ' 0 R' : '',
                    strlen($imagen['rgb']),
                    $imagen['rgb']
                );
                $xobjetos .= ' /Im' . $indice . ' ' . $idImagen . ' 0 R';
            }
            $recursoImagenes = $xobjetos !== '' ? ' /XObject <<' . $xobjetos . ' >>' : '';

            $hijos = [];
            foreach ($this->paginas as $contenido) {
                $comprimido = gzcompress($contenido);
                $idContenido = $siguiente++;
                $idPagina = $siguiente++;
                $objetos[$idContenido] = '<< /Length ' . strlen($comprimido) . " /Filter /FlateDecode >>\nstream\n" . $comprimido . "\nendstream";
                $objetos[$idPagina] = sprintf(
                    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2F %.2F] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>%s >> /Contents %d 0 R >>',
                    self::ANCHO,
                    self::ALTO,
                    $recursoImagenes,
                    $idContenido
                );
                $hijos[] = $idPagina . ' 0 R';
            }
            $objetos[2] = '<< /Type /Pages /Kids [' . implode(' ', $hijos) . '] /Count ' . count($hijos) . ' >>';
            ksort($objetos);

            $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
            $posiciones = [];
            foreach ($objetos as $id => $cuerpo) {
                $posiciones[$id] = strlen($pdf);
                $pdf .= $id . " 0 obj\n" . $cuerpo . "\nendobj\n";
            }
            $inicioXref = strlen($pdf);
            $total = max(array_keys($objetos)) + 1;
            $pdf .= "xref\n0 {$total}\n0000000000 65535 f \n";
            for ($i = 1; $i < $total; $i++) {
                $pdf .= sprintf("%010d 00000 n \n", $posiciones[$i] ?? 0);
            }
            $pdf .= "trailer\n<< /Size {$total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n{$inicioXref}\n%%EOF\n";
            return $pdf;
        }

        private function agregar(string $operaciones): void
        {
            if ($this->paginas === []) {
                $this->nuevaPagina();
            }
            $this->paginas[count($this->paginas) - 1] .= $operaciones;
        }

        private function color(string $hex): string
        {
            $hex = ltrim($hex, '#');
            if (!preg_match('/^[0-9a-f]{6}$/i', $hex)) {
                $hex = '000000';
            }
            return sprintf(
                '%.3F %.3F %.3F',
                hexdec(substr($hex, 0, 2)) / 255,
                hexdec(substr($hex, 2, 2)) / 255,
                hexdec(substr($hex, 4, 2)) / 255
            );
        }

        private function aWinAnsi(string $texto): string
        {
            $convertido = @iconv('UTF-8', 'Windows-1252//TRANSLIT', $texto);
            if ($convertido === false && function_exists('mb_convert_encoding')) {
                $convertido = mb_convert_encoding($texto, 'Windows-1252', 'UTF-8');
            }
            return is_string($convertido) ? $convertido : $this->sinAcentos($texto);
        }

        // Para medir: cada letra acentuada ocupa lo mismo que su letra base.
        private function sinAcentos(string $texto): string
        {
            $mapa = [
                'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n',
                'Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U', 'Ü' => 'U', 'Ñ' => 'N',
                '¿' => '?', '¡' => '!', '·' => '.', '—' => '--', '–' => '-', '“' => '"', '”' => '"',
                '‘' => "'", '’' => "'", '…' => '...', '°' => 'o',
            ];
            $base = strtr($texto, $mapa);
            return preg_replace('/[^\x20-\x7E]/u', 'n', $base) ?? $base;
        }

        private function escapar(string $texto): string
        {
            return strtr($texto, ['\\' => '\\\\', '(' => '\\(', ')' => '\\)', "\r" => '', "\n" => ' ']);
        }
    }
}
