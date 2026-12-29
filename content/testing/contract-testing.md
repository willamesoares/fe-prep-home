---
title: "How do you catch a backend change that breaks the frontend before it ships?"
tags: [testing, architecture]
difficulty: hard
---

# Question

The API team renamed a field. Their tests passed, your tests passed, and production broke. Which checks would have caught it, and which would you add first?

# Answer

Your tests passed because they ran against a mock with the old field. Theirs passed because the new response was what they intended. Nothing compared the two.

**Option 1: a shared schema.** The API is described in OpenAPI or GraphQL. The backend validates its responses against it in tests, and the frontend generates types from it.

- CI on the backend compares the old and new schema and fails on a **breaking change**: a removed or renamed field, a new required input, a narrower enum.
- The frontend's type check fails as soon as it picks up the new schema.
- It only works if the schema is generated from the backend's code or enforced against it. A hand-written one drifts.

**Option 2: consumer-driven contracts,** with a tool such as Pact. The frontend's tests record what it needs: "for `GET /users/1`, I read `id` and `name`". That contract goes to the backend's CI, which replays it against the real service.

- The backend learns which fields are really used and by whom, so it can remove unused ones safely.
- It costs a broker to run, setup of provider states ("user 1 exists"), and commitment from both teams. It suits many services with separate teams, and is heavy for one app and one API.

**Option 3: end-to-end tests** against a real backend. They catch this too, but late and slowly, and they only cover the paths you wrote.

**Option 4: runtime validation.** Parse responses at the boundary:

```ts
import { z } from 'zod';

const User = z.object({ id: z.string(), name: z.string() });

async function getUser(id: string) {
  const res = await fetch(`/api/users/${id}`);
  if (!res.ok) throw new Error(`GET user failed: ${res.status}`);
  return User.parse(await res.json());
}
```

This doesn't prevent the break. It turns `undefined` appearing three components later into one clear error at the source, which you can alert on.

**What I'd add first:** the schema with a breaking-change check in the backend's CI, plus generated types. It's the least work for the most coverage. Then validation on the few endpoints where bad data is costly. Pact only if several teams consume the API and still break each other.

**Tests alone aren't enough, because of deploy order.** Frontend and backend never deploy at the same instant, and users keep old tabs open for days. Renames have to go in steps:

1. Add the new field and keep sending the old one.
2. Move the frontend to the new field.
3. Remove the old one when usage logs show that nobody reads it.

For the same reason, make the frontend tolerant: ignore unknown fields, and have a default branch for unknown enum values.
