---
schema_version: 1
open_count: 1
waived_count: 0
fixed_count: 0
total_count: 1
last_updated: 2026-12-05T19:27:52.483Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01.2 | deviation | scripts/glass-layout.cjs | 119 | 01.2-01: LCP gate accepts ev-cover img or masthead h1; UI-SPEC claim that ev-cover wins LCP at 1440x900 is wrong (h1 text ~181k px2 vs ~100k px2 of cover in view) | open |  | 2026-12-05T19:27:52.483Z |  |

````json
[
  {
    "id": 1,
    "kind": "deviation",
    "phase": "01.2",
    "file": "scripts/glass-layout.cjs",
    "line": 119,
    "description": "01.2-01: LCP gate accepts ev-cover img or masthead h1; UI-SPEC claim that ev-cover wins LCP at 1440x900 is wrong (h1 text ~181k px2 vs ~100k px2 of cover in view)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-05T19:27:52.483Z",
    "resolved_at": null,
    "milestone": "v1.0"
  }
]
````
