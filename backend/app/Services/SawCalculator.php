<?php

namespace App\Services;

use App\Exceptions\CalculationBlockedException;

class SawCalculator
{
    /**
     * Perform SAW (Simple Additive Weighting) calculation.
     *
     * @param  array  $matrix  Associative array: [applicationId => [criterionId => value, ...], ...]
     * @param  array  $criteriaConfig  [criterionId => ['type' => 'benefit'|'cost', 'weight_percent' => float], ...]
     * @param  int    $quota
     * @return array  ['normalized_matrix', 'scores', 'ranks', 'recommendations']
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

        // Build column arrays
        $columns = [];
        foreach ($criterionIds as $cId) {
            $columns[$cId] = [];
            foreach ($applicationIds as $aId) {
                $columns[$cId][] = (float) ($matrix[$aId][$cId] ?? 0);
            }
        }

        // Normalize
        $normalizedMatrix = [];
        foreach ($applicationIds as $aId) {
            $normalizedMatrix[$aId] = [];
        }

        foreach ($criterionIds as $cId) {
            $type = $criteriaConfig[$cId]['type'];
            $colValues = $columns[$cId];

            if ($type === 'benefit') {
                $maxVal = max($colValues);
                foreach ($applicationIds as $i => $aId) {
                    if ($maxVal == 0) {
                        $normalizedMatrix[$aId][$cId] = 0.0;
                    } else {
                        $normalizedMatrix[$aId][$cId] = $colValues[$i] / $maxVal;
                    }
                }
            } else {
                // cost
                // Check for zero values in cost criteria
                foreach ($applicationIds as $i => $aId) {
                    if ($colValues[$i] == 0) {
                        throw new CalculationBlockedException(
                            "Nilai nol ditemukan pada kriteria cost (ID: {$cId}). Perhitungan tidak dapat dilanjutkan.",
                            [
                                'criterion_id' => $cId,
                                'application_id' => $aId,
                                'reason' => 'zero_value_in_cost_criterion',
                            ]
                        );
                    }
                }

                $minVal = min($colValues);
                foreach ($applicationIds as $i => $aId) {
                    $normalizedMatrix[$aId][$cId] = $minVal / $colValues[$i];
                }
            }
        }

        // Calculate scores: Vi = Σ(wj × rij)
        $scores = [];
        foreach ($applicationIds as $aId) {
            $vi = 0.0;
            foreach ($criterionIds as $cId) {
                if ($weights[$cId] == 0) {
                    continue; // skip zero weight
                }
                $vi += $weights[$cId] * $normalizedMatrix[$aId][$cId];
            }
            $scores[$aId] = $vi;
        }

        // Competition ranking with 1e-9 tolerance
        $ranks = $this->competitionRank($scores);

        // Recommendations
        $recommendations = $this->applyQuota($scores, $ranks, $quota);

        return [
            'normalized_matrix' => $normalizedMatrix,
            'scores' => $scores,
            'ranks' => $ranks,
            'recommendations' => $recommendations,
        ];
    }

    /**
     * Competition ranking (dense) with tolerance.
     */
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

    /**
     * Apply quota-based recommendations, flagging any tied group crossing the quota boundary.
     */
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
