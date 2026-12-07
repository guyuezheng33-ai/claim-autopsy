# Current task: independent re-check (do NOT change business code)

Deadline 2026-12-11 13:00. This round is verification only; no code changes.

## Do
1. Run `python -m core.audit final` and paste the complete output.
2. Compare every final number in the output against the numbers stated in SUBMISSION.md and list all mismatches.
3. Verify the real status of the 4 open items in SUBMISSION.md: demo URL, video, external review, Devpost fields.
4. Check two specific points: the actual value of A40_session_evidence; whether external review records are still 0.

## Do not
- Do not modify any business logic under core/.
- Do not edit conclusion wording in SUBMISSION.md to make the numbers agree.

## Acceptance
Produce a verification report with four sections: numbers consistent or not / which items are still empty / which must be done by the owner / any code-level blocker.
