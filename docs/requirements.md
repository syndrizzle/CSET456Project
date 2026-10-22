# Requirements and assessment traceability

Source: all five original PDFs in `docs/references/`, read on 2026-10-22. This is an AI-assisted extraction, not Assessment 1's independent submission.

## Project requirement

`CSET456 Projects.pdf`, topic 9: analyze and visualize CI/CD pipelines including build, test, Docker image creation, scanning, and deployment. These stages must eventually be demonstrated with real execution data. The first milestone need not implement every stage.

## Users, inputs, outputs

- Student/developer: locate a failed job and inspect its steps, timing, and GitHub logs.
- Evaluator: reproduce the build/deployment, inspect tests and commit history, and ask the student to explain or modify the implementation.
- Repository owner: expects read-only access and protected credentials.
- Inputs: public GitHub owner/repository, workflow runs, jobs/steps, and verified dependency definitions.
- Outputs: run selection, job status/duration visualization, dependency provenance, step details, and GitHub links.

## Functional requirements

1. Validate a repository identifier and retrieve recent workflow runs server-side.
2. Select a run and retrieve its jobs/steps.
3. Show actual execution status and conclusions, valid durations, and missing timing honestly.
4. Draw dependency edges only when a verified mapping exists; disclose when it does not.
5. Select a job to inspect steps and open its GitHub execution/log page.
6. Handle empty repositories, unavailable runs, invalid input, API errors, and rate limits.
7. Later: refresh active runs, parse YAML at the run commit, history/analytics, and build/container/scan/deployment demonstration.

## Non-functional requirements

- Type-safe boundaries, meaningful unit tests, reproducible locked dependencies, and documented commands.
- Server-only credentials; initially unauthenticated public data. Private access requires a deliberate authentication design.
- Keyboard-accessible controls, status text as well as color, and usable narrow layouts.
- Bounded API work, request timeout/error handling, no uncontrolled polling.
- Cloudflare preview deployments gated by CI, with production remaining a separate action.

## Assessment 1 (requirements PDF, page 1)

Two reports: independently authored first, then AI-polished requirements and analysis of the AI results. Cover problem/inputs/outputs, stakeholders, dependencies, functional/non-functional requirements, components/interactions, stack, and assumptions. PDF submission before the next lab. Student independent report is outstanding/unknown; do not manufacture it.

## Assessment 2 (deliverable PDF, pages 1-2)

Finalize title/description; UI/data/logic components; architecture; a minimal four-day deliverable; users; component interfaces; stack. Save and commit `output/Assessemnt-2.md` before implementation (spelling from source). Then implement and unit-test, commit meaningful changes, and update README learnings. Deadline: 2026-09-28. Commits on at least two different days are required.

## Assessment 3 (working miniproject PDF, page 1)

One near-complete feature or a few substantial features through UI, logic, and testing. Prefer depth over breadth. Update README and commit changes. Deadline: 2026-10-06; demo: 2026-10-08. Commit on at least two days per week. Keep source locally and in GitHub and record the first five LLM interactions under `output/LLM-interaction/`. Share the repository through the instructor's form.

## Final guidelines (pages 1-4)

Six equally weighted categories, 5 marks each: problem analysis/architecture; AI-assisted development; implementation/testing; design reasoning; DevOps/CI/CD; deployment/demonstration. Preserve rationale and alternatives, test normal/boundary/invalid/failure cases, use CI throughout development, and record significant AI decisions and model/tool versions. Be able to explain, modify, debug, and defend the system without relying on GenAI to operate it.

## Evidence policy

Documentation describes actual status. No backdated commits, invented interactions, fabricated live data, or claims of completed assessments. Docker packaging, security scanning, and deployment stages remain tracked work until demonstrated. Multiple local commits today do not satisfy the multi-day requirement.
