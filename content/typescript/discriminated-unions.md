---
title: "How do you model UI state so that impossible states don't compile?"
tags: [typescript, state-management]
difficulty: medium
---

# Question

A component keeps its request state like this. What's wrong with the type, and how would you change it?

```ts
interface State {
  isLoading: boolean;
  error?: Error;
  data?: User[];
}
```

# Answer

The type allows combinations that should never happen: loading with an error, an error and data together, or nothing at all with `isLoading: false`. Every consumer has to guess what those mean, and each will guess differently.

Use a **discriminated union**: one object type per real state, with a shared literal property that says which one it is.

```ts
type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: User[] };
```

Checking `status` narrows the rest of the object, so `data` is only reachable when it exists:

```tsx
function Users({ state }: { state: State }) {
  switch (state.status) {
    case 'idle':
      return null;
    case 'loading':
      return <Spinner />;
    case 'error':
      return <p role="alert">{state.error.message}</p>;
    case 'success':
      return <UserList users={state.data} />;
    default:
      return assertNever(state);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled state: ${JSON.stringify(value)}`);
}
```

`assertNever` is the **exhaustiveness check**. After every case is handled, `state` has type `never`. If someone adds `{ status: 'refreshing'; data: User[] }`, it stops being `never` and this line fails to compile, which points at each switch that needs updating.

**Details worth knowing:**

- The discriminant must be a literal type (a string, number or boolean literal, `null` or `undefined`). A plain `string` doesn't narrow.
- Destructuring still narrows if you destructure the discriminant and the payload together into `const` variables or parameters.
- Refetching with old data on screen is a real state. Model it as its own member (`refreshing` with `data`) and don't add `isLoading` back beside the union.
- The same shape works for props. `{ href: string } | { onClick: () => void }` can still accept both at once, because unions aren't exclusive. Add `onClick?: never` and `href?: never` to the opposite members to forbid the mix.

The type only describes values your code creates. Data from the network still needs runtime validation before you treat it as one of these states.
