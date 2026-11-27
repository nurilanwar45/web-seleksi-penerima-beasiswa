<?php

namespace Tests\Unit;

use App\Exceptions\CalculationBlockedException;
use App\Services\SawCalculator;
use PHPUnit\Framework\TestCase;

class SawCalculatorTest extends TestCase
{
    private SawCalculator $calculator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->calculator = new SawCalculator();
    }

    public function test_manual_calculation_benefit_and_cost(): void
    {
        // A1: [4, 2], A2: [2, 4]
        // C1 (benefit, 60%): max=4 => r11=1.0, r21=0.5
        // C2 (cost, 40%):    min=2 => r12=1.0, r22=0.5
        // V1 = 0.6*1.0 + 0.4*1.0 = 1.0
        // V2 = 0.6*0.5 + 0.4*0.5 = 0.5
        $matrix = [
            1 => [10 => 4, 20 => 2],
            2 => [10 => 2, 20 => 4],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 60],
            20 => ['type' => 'cost', 'weight_percent' => 40],
        ];

        $result = $this->calculator->calculate($matrix, $criteria, 1);

        $this->assertEqualsWithDelta(1.0, $result['scores'][1], 1e-9);
        $this->assertEqualsWithDelta(0.5, $result['scores'][2], 1e-9);
        $this->assertSame(1, $result['ranks'][1]);
        $this->assertSame(2, $result['ranks'][2]);
        $this->assertSame('Direkomendasikan', $result['recommendations'][1]);
        $this->assertSame('Tidak direkomendasikan', $result['recommendations'][2]);
    }

    public function test_all_zero_benefit_column_gives_zero_contribution_and_finite_scores(): void
    {
        $matrix = [
            1 => [10 => 0, 20 => 4],
            2 => [10 => 0, 20 => 2],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 50],
            20 => ['type' => 'benefit', 'weight_percent' => 50],
        ];

        $result = $this->calculator->calculate($matrix, $criteria, 1);

        $this->assertEqualsWithDelta(0.5, $result['scores'][1], 1e-9);
        $this->assertEqualsWithDelta(0.25, $result['scores'][2], 1e-9);
        $this->assertTrue(is_finite($result['scores'][1]));
        $this->assertTrue(is_finite($result['scores'][2]));
    }

    public function test_zero_in_cost_criterion_blocks_calculation(): void
    {
        $matrix = [
            1 => [10 => 4, 20 => 0],
            2 => [10 => 3, 20 => 1000000],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 50],
            20 => ['type' => 'cost', 'weight_percent' => 50],
        ];

        $this->expectException(CalculationBlockedException::class);
        $this->calculator->calculate($matrix, $criteria, 1);
    }

    public function test_zero_weight_criterion_contributes_nothing(): void
    {
        $matrix = [
            1 => [10 => 4, 20 => 1],
            2 => [10 => 2, 20 => 100],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 100],
            20 => ['type' => 'benefit', 'weight_percent' => 0],
        ];

        $result = $this->calculator->calculate($matrix, $criteria, 1);

        $this->assertEqualsWithDelta(1.0, $result['scores'][1], 1e-9);
        $this->assertEqualsWithDelta(0.5, $result['scores'][2], 1e-9);
    }

    public function test_competition_ranking_and_quota_boundary_ties_marked_for_review(): void
    {
        // A1: score 1.0 (rank 1) -> Direkomendasikan
        // A2: score 0.5 (rank 2) -> Perlu tinjauan (ties across quota=2)
        // A3: score 0.5 (rank 2) -> Perlu tinjauan (ties across quota=2)
        // A4: score 0.25 (rank 4) -> Tidak direkomendasikan
        $matrix = [
            1 => [10 => 4],
            2 => [10 => 2],
            3 => [10 => 2],
            4 => [10 => 1],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 100],
        ];

        $result = $this->calculator->calculate($matrix, $criteria, 2);

        $this->assertSame(1, $result['ranks'][1]);
        $this->assertSame(2, $result['ranks'][2]);
        $this->assertSame(2, $result['ranks'][3]);
        $this->assertSame(4, $result['ranks'][4]);

        $this->assertSame('Direkomendasikan', $result['recommendations'][1]);
        $this->assertSame('Perlu tinjauan', $result['recommendations'][2]);
        $this->assertSame('Perlu tinjauan', $result['recommendations'][3]);
        $this->assertSame('Tidak direkomendasikan', $result['recommendations'][4]);
    }
}

