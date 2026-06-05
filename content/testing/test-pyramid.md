---
title: "Unit, integration, E2E — where do you draw the line for a frontend test suite?"
tags: [testing]
difficulty: medium
---

# Question

You're setting up tests for a React app from scratch. How do you decide what to test as a unit, what as integration, and what end-to-end?

# Answer

The classic pyramid (many unit, some integration, few E2E) was written for backend services. Frontend has different economics:

- **Unit tests of components in isolation** are often low-signal — components mostly compose. Mocking everything tests your mocks, not your app.
- **Browser-driven E2E tests are slower and flakier than they used to be**, but tools like Playwright closed most of the gap.
- **Integration tests in JSDOM with React Testing Library** are usually the highest-signal-per-second to write.

A more realistic shape for a frontend app is closer to a **diamond** or **trophy** (Kent C. Dodds' term): heavy integration, modest unit, modest E2E.

**Where each kind earns its keep:**

| Type | Tooling | Use it for |
|---|---|---|
| **Unit** | Vitest, Jest | Pure functions, hooks with non-trivial logic, utilities, reducers, parsers, formatters. |
| **Component (integration-ish)** | React Testing Library + JSDOM | A component or small subtree, with its real children, real reducers, mocked network. Test user-visible behavior — "type 3 chars, see 3 suggestions." |
| **E2E** | Playwright, Cypress | Critical paths through real APIs (or close stand-ins). Login, checkout, the one flow that loses you money if it breaks. |
| **Visual regression** | Chromatic, Percy, Playwright snapshots | Components in your design system; complex CSS where logic-only tests would miss visual breakage. |

**A working heuristic:**

1. **Logic without UI** → unit test.
2. **UI that has logic** → component-level integration test with RTL. Render the component, drive it as a user would, assert on what the user sees.
3. **Whole flow that has to keep working** → one E2E test per critical path. Aim for under 10 in total for a typical app.
4. **Don't write a test if a TypeScript type already covers it.** Type-level guarantees are free at runtime.

**Anti-patterns:**

- **Testing implementation details.** Asserting on internal state, calling private methods, checking that a hook was called. These tests break on refactor without catching real bugs. RTL's "query by accessible role" philosophy steers you away from this.
- **Mock-heavy "unit" tests of components.** If you mock the store, the router, all the children, and the network, you're testing that React rendered something — not anything useful.
- **Snapshot tests as the main strategy.** Snapshots are good for static markup (a footer, an icon library). They're terrible for stateful components — every legitimate UI change creates churn nobody reviews carefully.
- **Trying to E2E-test everything.** E2E suites that take 30 minutes get skipped. Skipped tests catch zero bugs.

**The honest rule that prevents 80% of pain:** test the thing that's most likely to break and most painful when it does. For most apps that's the path from "user lands" to "user completes the primary action." Tests that protect that path earn their cost. Tests that don't are someone's hobby.
