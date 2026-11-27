<?php

namespace App\Services;

class TopsisCalculator
{
    /**
     * Perform TOPSIS calculation.
     *
     * @param  array  $matrix  [applicationId => [criterionId => value, ...], ...]
     * @param  array  $criteriaConfig  [criterionId => ['type' => 'benefit'|'cost', 'weight_percent' => float], ...]
     * @param  int    $quota
     * @return array
     */
    public function calculate(array $matrix, array $criteriaConfig, int $quota): array
    {
        $applicationIds = array_keys($matrix);
        $criterionIds = array_keys($criteriaConfig);

        // Convert weights to fractions
        $weights = [];
        foreach ($criteriaConfig as $cId => $config) {
            $weights[$cId] = (float) $config['weight_percent'] / 100.0;
        }

        // Step 1: Vector normalization — rij = xij / sqrt(Σ xij²)
        $normalizedMatrix = [];
        foreach ($applicationIds as $aId) {
            $normalizedMatrix[$aId] = [];
        }

        foreach ($criterionIds as $cId) {
            // Calculate column norm
            $sumSquares = 0.0;
            foreach ($applicationIds as $aId) {
                $val = (float) ($matrix[$aId][$cId] ?? 0);
                $sumSquares += $val * $val;
            }
            $norm = sqrt($sumSquares);

            foreach ($applicationIds as $aId) {
                $val = (float) ($matrix[$aId][$cId] ?? 0);
                if ($norm == 0) {
                    $normalizedMatrix[$aId][$cId] = 0.0;
                } else {
                    $normalizedMatrix[$aId][$cId] = $val / $norm;
                }
            }
        }

        // Step 2: Weighted normalized matrix — yij = wj × rij
        $weightedMatrix = [];
        foreach ($applicationIds as $aId) {
            $weightedMatrix[$aId] = [];
            foreach ($criterionIds as $cId) {
                if ($weights[$cId] == 0) {
                    $weightedMatrix[$aId][$cId] = 0.0;
                } else {
                    $weightedMatrix[$aId][$cId] = $weights[$cId] * $normalizedMatrix[$aId][$cId];
                }
            }
        }

        // Step 3: Determine ideal positive (A+) and ideal negative (A-)
        $idealPositive = [];
        $idealNegative = [];

        foreach ($criterionIds as $cId) {
            if ($weights[$cId] == 0) {
                $idealPositive[$cId] = 0.0;
                $idealNegative[$cId] = 0.0;
                continue;
            }

            $colValues = [];
            foreach ($applicationIds as $aId) {
                $colValues[] = $weightedMatrix[$aId][$cId];
            }

            $type = $criteriaConfig[$cId]['type'];
            if ($type === 'benefit') {
                $idealPositive[$cId] = max($colValues);
                $idealNegative[$cId] = min($colValues);
            } else {
                // cost
                $idealPositive[$cId] = min($colValues);
                $idealNegative[$cId] = max($colValues);
            }
        }

        // Step 4: Calculate D+ and D-
        $dPlus = [];
        $dMinus = [];
        $explanations = [];

        foreach ($applicationIds as $aId) {
            $sumPlus = 0.0;
            $sumMinus = 0.0;

            foreach ($criterionIds as $cId) {
                if ($weights[$cId] == 0) {
                    continue;
                }
                $diffPlus = $weightedMatrix[$aId][$cId] - $idealPositive[$cId];
                $diffMinus = $weightedMatrix[$aId][$cId] - $idealNegative[$cId];
                $sumPlus += $diffPlus * $diffPlus;
                $sumMinus += $diffMinus * $diffMinus;
            }

            $dPlus[$aId] = sqrt($sumPlus);
            $dMinus[$aId] = sqrt($sumMinus);
        }

        // Step 5: Calculate preference scores Vi = D- / (D+ + D-)
        $scores = [];
        foreach ($applicationIds as $aId) {
            $denominator = $dPlus[$aId] + $dMinus[$aId];
            if ($denominator == 0) {
                $scores[$aId] = 0.5;
                $explanations[$aId] = 'D+ dan D- keduanya nol; skor diatur ke 0.5 (semua alternatif identik pada kriteria berbobot).';
            } else {
                $scores[$aId] = $dMinus[$aId] / $denominator;
            }

            // Ensure finite score
            if (!is_finite($scores[$aId])) {
                $scores[$aId] = 0.0;
            }
        }

        // Competition ranking with tolerance
        $ranks = $this->competitionRank($scores);

        // Recommendations
        $recommendations = $this->applyQuota($scores, $ranks, $quota);

        $result = [
            'normalized_matrix' => $normalizedMatrix,
            'weighted_matrix' => $weightedMatrix,
            'ideal_positive' => $idealPositive,
            'ideal_negative' => $idealNegative,
            'd_plus' => $dPlus,
            'd_minus' => $dMinus,
            'scores' => $scores,
            'ranks' => $ranks,
            'recommendations' => $recommendations,
        ];

        if (!empty($explanations)) {
            $result['explanations'] = $explanations;
        }

        return $result;
    }

    private function competitionRank(array $scores): array
    {
        $tolerance = 1e-9;
        $sorted = $scores;
        arsort($sorted);

        $ranks = [];
        $rank = 0;
        $prevScore = null;
        $position = 0;

        foreach ($sorted as $id => $score) {
            $position++;
            if ($prevScore === null || abs($score - $prevScore) > $tolerance) {
                $rank = $position;
            }
            $ranks[$id] = $rank;
            $prevScore = $score;
        }

        return $ranks;
    }

    private function applyQuota(array $scores, array $ranks, int $quota): array
    {
        $tolerance = 1e-9;
        $recommendations = [];

        foreach ($scores as $id => $score) {
            $strictlyBetterCount = 0;
            $groupCount = 0;

            foreach ($scores as $otherScore) {
                if ($otherScore - $score > $tolerance) {
                    $strictlyBetterCount++;
                } elseif (abs($otherScore - $score) <= $tolerance) {
                    $groupCount++;
                }
            }

            if ($strictlyBetterCount >= $quota) {
                $recommendations[$id] = 'Tidak direkomendasikan';
            } elseif ($strictlyBetterCount + $groupCount <= $quota) {
                $recommendations[$id] = 'Direkomendasikan';
            } else {
                $recommendations[$id] = 'Perlu tinjauan';
            }
        }

        return $recommendations;
    }
}
