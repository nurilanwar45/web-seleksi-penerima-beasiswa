<?php

namespace Tests\Unit;

use App\Services\TopsisCalculator;
use PHPUnit\Framework\TestCase;

class TopsisCalculatorTest extends TestCase
{
    private TopsisCalculator $calculator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->calculator = new TopsisCalculator();
    }

    public function test_manual_topsis_calculation(): void
    {
        // A1: [3, 4], A2: [4, 3]
        // Norm C1: sqrt(9+16) = 5 -> r11=0.6, r21=0.8
        // Norm C2: sqrt(16+9) = 5 -> r12=0.8, r22=0.6
        // Weights: C1 (benefit) = 0.5, C2 (cost) = 0.5
        // Weighted: y11=0.3, y21=0.4 | y12=0.4, y22=0.3
        // A+ = [0.4, 0.3], A- = [0.3, 0.4]
        // A1: D+ = sqrt((0.3-0.4)^2 + (0.4-0.3)^2) = sqrt(0.02)
        //     D- = sqrt((0.3-0.3)^2 + (0.4-0.4)^2) = 0 -> V1 = 0
        // A2: D+ = 0, D- = sqrt(0.02) -> V2 = 1
        $matrix = [
            1 => [10 => 3, 20 => 4],
            2 => [10 => 4, 20 => 3],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 50],
            20 => ['type' => 'cost', 'weight_percent' => 50],
        ];

        $result = $this->calculator->calculate($matrix, $criteria, 1);

        $this->assertEqualsWithDelta(0.0, $result['scores'][1], 1e-9);
        $this->assertEqualsWithDelta(1.0, $result['scores'][2], 1e-9);
        $this->assertSame(1, $result['ranks'][2]);
        $this->assertSame(2, $result['ranks'][1]);
        $this->assertSame('Direkomendasikan', $result['recommendations'][2]);
        $this->assertSame('Tidak direkomendasikan', $result['recommendations'][1]);
    }

    public function test_identical_alternatives_produce_neutral_score_and_explanation(): void
    {
        $matrix = [
            1 => [10 => 3.5, 20 => 2000000],
            2 => [10 => 3.5, 20 => 2000000],
        ];
        $criteria = [
            10 => ['type' => 'benefit', 'weight_percent' => 50],
            20 => ['type' => 'cost', 'weight_percent' => 50],
        ];

        $result = $this->calculator->calculate($matrix, $criteria, 1);

        $this->assertEqualsWithDelta(0.5, $result['scores'][1], 1e-9);
        $this->assertEqualsWithDelta(0.5, $result['scores'][2], 1e-9);
        $this->assertSame(1, $result['ranks'][1]);
        $this->assertSame(1, $result['ranks'][2]);
        $this->assertArrayHasKey('explanations', $result);
        $this->assertSame('Perlu tinjauan', $result['recommendations'][1]);
        $this->assertSame('Perlu tinjauan', $result['recommendations'][2]);
    }

    public function test_zero_norm_column_does_not_produce_nan_or_infinity(): void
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

        $this->assertTrue(is_finite($result['scores'][1]));
        $this->assertTrue(is_finite($result['scores'][2]));
        $this->assertEqualsWithDelta(1.0, $result['scores'][1], 1e-9);
        $this->assertEqualsWithDelta(0.0, $result['scores'][2], 1e-9);
    }
}

