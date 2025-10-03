Read README.md and CONTRIBUTING.md first. Follow the workflow (grep → unified diff → post-edit proofs). Do not deploy; provide diffs only.

Goal: Greg (studentId 565d9445-bbcc-4e7b-b6e9-854f52334cca) has a progress entry on 2025-10-03 that appears in the student journal but does not show in the progress report:
/progress-reports/view?studentId=565d9445-bbcc-4e7b-b6e9-854f52334cca&fromDate=2025-10-01&toDate=2025-10-03

We already use dayRangeUTC() and gte/lt. Find why the entry is missing and fix.

Diagnostics (show outputs):

DB row exists & timestamp

SQL: select latest progress rows for that student for 2025-10-03 (UTC and in Africa/Johannesburg).

Framework linkage

For the missing student_progress.lesson_id, show whether it exists in framework_lessons tied to the framework used by the report. If the UI chooses “auto”, show which framework id the endpoint resolves to.

Service join & filters

Grep and show the query in server/services/progressReportsService.ts used by generateProgressReport. Confirm:

gte(recordedAt, fromDate) and lt(recordedAt, toDate) present.

Join to framework_lessons doesn’t inner-join exclude rows when a lesson isn’t mapped.

Endpoint parameters

Show how frameworkId is computed in the endpoints (POST and download). Verify "auto" behavior.

Frontend cache invalidation

In ProgressReportView.tsx, show the useQuery key and options. Confirm staleTime: 0 and that mutations creating progress invalidate the report query (or that the query key changes after creation).

Fix rules:

If the lesson isn’t mapped to the selected framework, either:
A) Map it in the seed/lookup used by the report or
B) Change the service to LEFT JOIN framework_lessons and include unmatched lessons under a “General / Unmapped” section (but still filtered by date).
(Prefer A if the product requires framework-only; otherwise implement B with a clear label.)

Keep date filtering via dayRangeUTC() and gte/lt.

Ensure the frontend query key includes studentId, fromDate, toDate, and frameworkId, and that the create-progress mutation invalidates/refetches this key.

Deliverables:

Grep/SQL proofs for each step.

Unified diffs for any code changes (server and/or client).

Post-edit snippets proving:

LEFT JOIN (if applied) or correct mapping added.

Query has both bounds (gte + lt).

useQuery key/options and mutation invalidation.

A curl example hitting /api/reports/student-progress for the dates above returning the Oct 3 row.