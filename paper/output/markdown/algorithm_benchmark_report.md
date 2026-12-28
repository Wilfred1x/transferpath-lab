# Algorithm Benchmark Report

**Author:** Wilfred Assolloh, Bunker Hill Community College  
**Contact:** wilfred.assolloh@bhcc.edu  
**Status:** Preliminary, unpublished research artifact from TransferPath Lab.  
**Generated:** 2026-12-28  

*AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.*

---

Source: `research/results/benchmark_results.json` (13 synthetic scenarios; 10 with both baseline and optimizer feasible; actual scheduled credits x $289/cr).

Note: Course pool sizes vary across archetypes (5–15 courses); credit totals and costs are NOT apples-to-apples across different archetypes.

```json
{
  "scenario_count": 13,
  "baseline_feasible_rate": 0.7692307692307693,
  "advanced_feasible_rate": 0.9230769230769231,
  "term_horizon_sentinel_count": 0,
  "unintended_term_horizon_sentinel_count": 0,
  "unintended_term_horizon_sentinel_ids": []
}
```

## Scenario Results

- `syn-zero-credits`: pool=15 (53.0 cr rem) | base=5t / 53.0cr / $15,317 | adv=5t / 53.0cr / $15,317
- `syn-partial-degree`: pool=6 (14.0 cr rem) | base=1t / 14.0cr / $4,046 | adv=1t / 14.0cr / $4,046
- `syn-developmental-math`: pool=15 (53.0 cr rem) | base=7t / 53.0cr / $15,317 | adv=7t / 53.0cr / $15,317
- `syn-full-time`: pool=6 (19.0 cr rem) | base=1t / 15.0cr / n/a | adv=2t / 19.0cr / $5,491
- `syn-part-time`: pool=6 (19.0 cr rem) | base=3t / 15.0cr / n/a | adv=4t / 19.0cr / $5,491
- `syn-employment-constraints`: pool=15 (49.0 cr rem) | base=6t / 49.0cr / $14,161 | adv=6t / 49.0cr / $14,161
- `syn-major-change`: pool=15 (53.0 cr rem) | base=5t / 53.0cr / $15,317 | adv=5t / 53.0cr / $15,317
- `syn-university-comparison`: pool=5 (12.0 cr rem) | base=1t / 12.0cr / $3,468 | adv=1t / 12.0cr / $3,468
- `syn-unknown-equivalencies`: pool=14 (39.0 cr rem) | base=4t / 39.0cr / $11,271 | adv=4t / 39.0cr / $11,271
- `syn-repeated-courses`: pool=15 (49.0 cr rem) | base=5t / 49.0cr / $14,161 | adv=5t / 49.0cr / $14,161
- `syn-alternative-prereqs`: pool=15 (53.0 cr rem) | base=5t / 53.0cr / $15,317 | adv=5t / 53.0cr / $15,317
- `syn-concurrent-requirements`: pool=6 (20.0 cr rem) | base=3t / 20.0cr / $5,780 | adv=3t / 20.0cr / $5,780
- `syn-infeasible-plan`: pool=6 (19.0 cr rem) | base=5t / 15.0cr / n/a | adv=5t / 15.0cr / n/a
