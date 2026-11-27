<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SelectionPeriod;
use App\Services\AuditService;
use App\Services\CsvExportService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ExportController extends Controller
{
    public function __construct(
        private CsvExportService $csvExportService,
        private AuditService $auditService
    ) {}

    public function resultsCsv(Request $request, SelectionPeriod $period): Response
    {
        Gate::authorize('view', $period);

        $latestRun = $period->calculationRuns()
            ->with('results')
            ->latest('id')
            ->first();

        if (!$latestRun) {
            abort(404, 'Belum ada hasil perhitungan untuk diekspor.');
        }

        $headers = [
            'Peringkat',
            'NIM',
            'Nama Lengkap',
            'Program Studi',
            'Metode',
            'Skor Preferensi',
            'Status Rekomendasi',
            'Status Hasil',
        ];

        $resultStatusLabel = match (true) {
            $period->isFinalized() => 'Final',
            (int) $latestRun->period_revision !== (int) $period->revision => 'Kedaluwarsa',
            default => 'Terkini',
        };

        $rows = $latestRun->results->map(function ($result) use ($latestRun, $resultStatusLabel) {
            $identity = $result->student_identity_snapshot ?? [];

            return [
                $result->rank,
                $identity['nim'] ?? '-',
                $identity['name'] ?? '-',
                $identity['study_program'] ?? '-',
                $latestRun->method,
                number_format((float) $result->score, 4, '.', ''),
                $result->recommendation_status,
                $resultStatusLabel,
            ];
        })->all();

        $csv = $this->csvExportService->generate($headers, $rows);

        $this->auditService->log(
            $request->user(),
            'results.exported_csv',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['calculation_run_id' => $latestRun->id]
        );

        $filename = "hasil-seleksi-periode-{$period->id}.csv";

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }
}

