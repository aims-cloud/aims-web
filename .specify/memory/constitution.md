<!--
Sync Impact Report
- Version change: (unversioned template) → 1.0.0
- Bump rationale: Initial ratification. All template placeholders replaced with concrete
  project governance, including the newly requested "Design System First" policy.
- Modified principles:
  - [PRINCIPLE_1_NAME] → I. Design System First (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] → II. Spec-Driven Development
  - [PRINCIPLE_3_NAME] → III. Reuse Before Creation
  - [PRINCIPLE_4_NAME] → IV. Type Safety and Explicit Error Handling
  - [PRINCIPLE_5_NAME] → V. Minimal Change Scope
- Added sections:
  - Technology Constraints (was [SECTION_2_NAME])
  - Development Workflow and Quality Gates (was [SECTION_3_NAME])
- Removed sections: none
- Deferred TODOs:
  - TODO(RATIFICATION_DATE): original adoption date unknown; using the date of this
    initial constitution authoring as the ratification date pending confirmation.
-->

# AIMS Cloud Front Constitution

## Core Principles

### I. Design System First (NON-NEGOTIABLE)

`innogrid-ui` is the official design system of this project, and every UI implementation MUST
use it as the first choice.

- Before implementing any UI, the agent MUST consult the `innogrid-ui` documentation exposed
  through MCP to determine the available components, Props, Variants, Sizes, States, and usage.
- Components or APIs of `innogrid-ui` that have NOT been verified through MCP MUST NOT be used
  or guessed at.
- Figma is the authority for the structure and visual requirements of the final UI; the
  `innogrid-ui` MCP is the authority for which components implement that UI in code. Neither
  source alone determines the full requirement.
- When a Figma UI element has a corresponding `innogrid-ui` component, that component MUST be
  used. Reimplementing an equivalent component directly in HTML/CSS/Tailwind is forbidden.
- Direct implementation is permitted ONLY after confirming that `innogrid-ui` provides no
  suitable component. The confirmation MUST be stated when the work is reported.
- Tailwind MAY be used for structural layout concerns — page layout, flex, grid, spacing,
  positioning — but MUST NOT be used to replicate the design of a component that `innogrid-ui`
  already provides.
- Where existing code violates this principle, replacing it with a design-system-based
  implementation takes priority over preserving the existing implementation.

Rationale: A single verified source of UI components keeps the product visually consistent,
makes design-system upgrades propagate automatically, and eliminates the drift and rework
caused by hand-rolled duplicates of components that already exist.

### II. Spec-Driven Development

Feature work MUST be grounded in written specification and verified external sources, not in
inference.

- When `specs/` contains a relevant specification, that specification is the basis of the
  implementation.
- API implementation MUST follow the Swagger/API specification when one is available. API
  endpoints, parameters, request bodies, responses, nullability, enums, and error shapes MUST
  NOT be guessed.
- Requirements absent from the specification — permissions, validation policy, pagination
  policy, deletion policy, business process, server behavior, data formats — MUST NOT be
  invented.
- When the user request, spec, Figma, MCP documentation, and existing code conflict, the
  conflict MUST be stated explicitly rather than silently resolved. Order of precedence:
  current user request, latest spec, existing project patterns, external documents, inference.

Rationale: Guessed contracts fail at integration time and are expensive to unwind; explicit
conflict reporting keeps decisions with the people who own them.

### III. Reuse Before Creation

Existing structure MUST be examined and reused before anything new is introduced.

- Before implementing, the agent MUST check for existing features, components, hooks, API
  modules, query keys, types, and stores that already cover the need.
- When an established pattern exists, it MUST be followed rather than replaced with a new one.
- New packages MUST NOT be installed without an explicit user request or approval; the need
  and the reason existing dependencies are insufficient MUST be stated first.
- New architectures, abstractions, or libraries MUST NOT be introduced on the agent's own
  initiative.

Rationale: Consistency of pattern is what makes a codebase navigable; unrequested abstraction
and dependency growth cost more than the duplication they remove.

### IV. Type Safety and Explicit Error Handling

The project MUST remain type-safe and MUST NOT conceal failures.

- Server responses, domain models, and component Props MUST have explicit types.
- Unnecessary `any`, unnecessary type assertions, `@ts-ignore`, and unnecessary non-null
  assertions are forbidden as means of silencing errors.
- Empty `catch` blocks are forbidden. API errors, user input errors, and foreseeable exception
  paths MUST be handled visibly.
- State MUST be placed according to its nature: server state in TanStack Query, shared global
  client state in Zustand, component-local state in `useState`/`useReducer`.

Rationale: Suppressed type errors and swallowed exceptions move failures from development time
to production, where they are far harder to diagnose.

### V. Minimal Change Scope

Changes MUST be limited to what the request requires.

- Only code directly related to the requested feature may be modified.
- Unrelated code MUST NOT be refactored opportunistically, and project-wide refactors MUST NOT
  be performed as a side effect of feature work.
- Functionality not present in the requirements MUST NOT be added.

Rationale: Bounded diffs are reviewable; incidental refactoring hides the actual change and
expands the blast radius of every review.

## Technology Constraints

The stack is React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, and React Router,
with `innogrid-ui` as the design system dependency.

- Source code follows a feature-oriented structure: `src/app/`, `src/features/`, `src/pages/`,
  `src/shared/`.
- `pages/` composes `features/` and `shared/` and MUST NOT carry detailed business logic.
- Domain-specific code MUST NOT be placed in `shared/`.
- API calls MUST NOT be written directly in UI components; they belong in a feature `api/`
  module or the `shared` API layer, and server data fetching integrates with TanStack Query.
- Styling uses Tailwind CSS within the bounds set by Principle I. New CSS files are minimized
  and inline styles are avoided; existing design tokens and Tailwind configuration take
  precedence.

## Development Workflow and Quality Gates

Implementation follows this order: confirm the user request, check the relevant spec, analyze
existing code structure, check existing shared components, check the Figma/UI document, check
the API specification, scope the change, implement, verify.

After a change, the following gates apply using the scripts actually defined in
`package.json` — scripts that do not exist MUST NOT be invented:

1. TypeScript check
2. ESLint (`npm run lint`)
3. Production build (`npm run build`)
4. Related tests, when they exist

Work is reported with: what changed, key design decisions, the main files touched, what was
verified, and any remaining issues. Reports stay concise.

## Governance

This constitution supersedes other development practices in this project. `CLAUDE.md` and
`.claude/rules/` provide runtime development guidance and MUST remain consistent with it; where
they conflict, this constitution governs.

- Amendments require an explicit request, a written record of the change in the Sync Impact
  Report at the top of this file, and a version bump.
- Versioning is semantic: MAJOR for backward-incompatible governance or principle
  removal/redefinition, MINOR for a new or materially expanded principle or section, PATCH for
  clarifications and non-semantic refinements.
- All reviews MUST verify compliance with these principles. A violation of Principle I is a
  blocking review finding, not a stylistic note.
- Any deviation MUST be justified in the change description; unjustified deviation is grounds
  for rejection.

**Version**: 1.0.0 | **Ratified**: 2026-08-27 | **Last Amended**: 2026-08-27
