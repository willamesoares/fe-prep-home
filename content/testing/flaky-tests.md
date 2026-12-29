---
title: "Your end-to-end suite fails randomly. How do you fix it?"
tags: [testing, tooling]
difficulty: hard
---

# Question

About one run in five fails, usually on a different test, and people press "re-run" until it's green. How do you find the causes and stop it from coming back?

# Answer

**Start with data.** Record pass and fail per test on the same commit. A few tests usually cause most of the failures. The arithmetic also explains why it feels so bad: with 200 tests that each pass 99.9% of the time, `0.999 ** 200` is about 0.82, so nearly one run in five fails.

**Reproduce it.** Run one test many times, with CI's conditions:

```bash
npx playwright test checkout.spec.ts --repeat-each=50 --workers=4
```

Keep traces for failures. A trace shows the DOM, network and console at each step, which is far more useful than a screenshot of the end.

**The usual causes:**

1. **Fixed waits.** `waitForTimeout(2000)` is too short on a slow machine and wasteful on a fast one. Wait for a condition:

```ts
// Checks once, immediately
expect(await page.getByRole('status').textContent()).toBe('Saved');

// Retries until it passes or times out
await expect(page.getByRole('status')).toHaveText('Saved');
```

2. **Shared data.** Two parallel tests edit the same user, or one depends on what another left behind. Create the data each test needs through the API, with unique names. If a test fails when run alone, order is the cause.
3. **Acting before the page is ready.** On server-rendered pages a button is visible before hydration attaches its handler, so the click does nothing. Fix it in the app, for example by rendering it disabled until it works. Real users with slow phones have the same problem.
4. **Third parties.** Block analytics and chat widgets, and stub payment providers except in one dedicated test.
5. **Time and randomness.** Tests that fail at midnight, at month end or in another time zone. Fix the clock and the zone.
6. **Real race conditions in the product.** Sometimes the test is right. Read the trace before you decide that it's "only flaky".

**Handling it as a team:**

- **Retries** keep people working and hide the problem. Allow one or two in CI, but report every test that passed only on retry.
- **Quarantine** a flaky test so that it doesn't block merges, with an owner and a deadline. A test nobody fixes by then gets deleted or rewritten at a lower level.
- **Run new tests many times** before merging them.
- **Reduce the count.** Many E2E tests check things a component test can cover faster and more reliably. Keep E2E for the critical paths.

The cost of flakiness is that people stop believing failures. Once re-running is a habit, a real bug gets re-run too.
