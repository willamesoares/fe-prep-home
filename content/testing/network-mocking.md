---
title: "Where should you mock the network in frontend tests?"
tags: [testing]
difficulty: medium
---

# Question

Compare mocking your API module, mocking `fetch`, and intercepting requests with a tool like Mock Service Worker. What does each one let slip through?

# Answer

| Mock at | Real code that runs | What slips through |
|---|---|---|
| Your API module (`vi.mock('./api')`) | Component only | Wrong URL, wrong body, bad error handling in the client |
| `fetch` itself | Component and API client | Little, but you hand-write `Response` behaviour and tie tests to `fetch` |
| The network (MSW) | Component, API client, HTTP library | A mock that no longer matches the real API |

The closer to the edge of your system you mock, the more of your own code a test covers. For component tests I default to **network-level interception**:

```jsx
import { http, HttpResponse } from 'msw/http';
import { setupServer } from 'msw/node';

const server = setupServer(
  http.get('/api/users', () => HttpResponse.json([{ id: 1, name: 'Ana' }]))
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

test('shows users', async () => {
  render(<UserList />);
  expect(await screen.findByText('Ana')).toBeVisible();
});

test('offers a retry when the request fails', async () => {
  server.use(http.get('/api/users', () => new HttpResponse(null, { status: 500 })));
  render(<UserList />);
  expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
});
```

(The `msw/http` import is for MSW 3. In version 2, import `http` and `HttpResponse` from `msw`.)

What this gives you:

- You can replace `fetch` with another client, or add React Query, and the tests still pass.
- Default handlers cover the normal case, and each test overrides only what it is about.
- The same handlers can run in the browser for local development and Storybook.
- `onUnhandledRequest: 'error'` turns a forgotten mock into a clear failure.

**Assert on what the user sees.** Checking that a request was made is justified when the request *is* the outcome, for example that analytics fired or that the body contains the right fields.

**Keep mocks from drifting:** generate types, or the handlers themselves, from the OpenAPI or GraphQL schema. Then keep a few end-to-end or contract tests against the real API. A suite with only mocks can be green while production is broken.

**When mocking the module is fine:** a unit test of logic that takes the API as an argument. Passing in a fake function is simpler than intercepting HTTP.
