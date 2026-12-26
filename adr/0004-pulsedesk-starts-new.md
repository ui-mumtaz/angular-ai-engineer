# ADR-0004: PulseDesk AI starts new, as a copy of the lab's modules

**Status:** Accepted, 2026-12-26 (replaces the part of ADR-0001 about an existing PulseDesk repository)

## Context
ADR-0001 expected a PulseDesk repository with code of its own. There was none, and the user decided to start the project new. The lab has the modules, but it is 33 lessons next to each other: demo routes, scripts, and several versions of the same idea.

## Decision
- PulseDesk AI is one application in `capstone/pulsedesk/`, with its own packages, its own database and its own image.
- We **copy** the modules from the lab and join them. We don't make a shared package. The lab must stay as the videos show it, and PulseDesk must be able to change.
- `desk.ts` puts everything together, `ai/desk-ai.ts` is the only way to a model, and `http/routes.ts` is the only list of addresses.

## Consequences
- A fix in PulseDesk doesn't reach the lab. That is intended, and written down here.
- 42 of 84 files of the server are the same as in the lab when the project starts, 29 were changed, and 13 are new.
- Joining the modules showed gaps that no module had alone, for example a fallback that didn't know tools. Lesson 35 is about them.
