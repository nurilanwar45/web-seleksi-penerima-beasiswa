<?php

namespace App\Services;

class CsvExportService
{
    /**
     * Generate CSV content with UTF-8 BOM and formula injection protection.
     *
     * @param  array  $headers  Column headers
     * @param  array  $rows     Array of row arrays
     * @return string
     */
    public function generate(array $headers, array $rows): string
    {
        $output = fopen('php://temp', 'r+');

        // Write UTF-8 BOM
        fwrite($output, "\xEF\xBB\xBF");

        // Write headers
        fputcsv($output, $headers);

        // Write rows with formula injection protection
        foreach ($rows as $row) {
            $sanitizedRow = array_map(function ($cell) {
                return $this->sanitizeCell($cell);
            }, $row);
            fputcsv($output, $sanitizedRow);
        }

        rewind($output);
        $content = stream_get_contents($output);
        fclose($output);

        return $content;
    }

    /**
     * Sanitize a cell value to prevent CSV formula injection.
     * Prefix cells starting with =, +, -, @, \t, \r with single quote.
     */
    private function sanitizeCell(mixed $value): string
    {
        $str = (string) $value;

        if ($str === '') {
            return $str;
        }

        $firstChar = $str[0];
        if (in_array($firstChar, ['=', '+', '-', '@', "\t", "\r"])) {
            return "'" . $str;
        }

        return $str;
    }
}
