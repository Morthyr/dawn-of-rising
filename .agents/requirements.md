# Game Development Requirements

## Standing Requirements

- Keep implementations simple and maintainable; apply KISS.
- Prefer established, reusable code and suitable dependencies or public components over bespoke implementations and coding exercises.
- Verify a component's license, maintenance, security, compatibility, and fit before adopting it. Do not copy code blindly or introduce an unsuitable dependency just to maximize reuse. If documented research finds no viable component, allow the smallest justified custom implementation.
- For each incoming game-development task, update this document before implementation with testable requirements and acceptance criteria.
- Follow the required workflow for each requirement: (1) update this document, (2) add a test that checks whether the requirement is already met, (3) if that test does not attest it is met, search for a suitable existing component, and (4) integrate/adapt the component until the original test passes. If no suitable component exists, use the smallest justified custom implementation. Do not modify the test from step 2; if the test is invalid or the requirement changes, stop and ask before changing it.
- Use public repositories and current, well-established game-development components where they fit; check source, license, version, maintenance status, and platform constraints before recommending use.

## Incoming Task Requirements

Add each task's concrete requirements and acceptance criteria here before changing game code. Keep completed entries as a concise history; revise or supersede them when the user changes scope.

### Task Entry Template

#### [Task name]

- Requirement: [observable behavior or constraint]
- Acceptance check: [test or verification that demonstrates it]
- Status: Pending