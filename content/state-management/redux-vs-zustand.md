---
title: "Redux vs Zustand vs Jotai: how do you choose?"
tags: [state-management, react]
difficulty: medium
---

# Question

A new project needs a state library. You name Redux, Zustand, and Jotai. What questions decide it?

# Answer

First check whether you need *any* of these. For most React apps, the answer is:

- **Server state** (data from APIs) → React Query / SWR / RTK Query. Not a state library's job. See [Why separate server state from client state? (React Query / SWR)](/q/state-management/server-vs-client-state/).
- **URL state** (filters, pagination) → the URL, via `useSearchParams` or a router.
- **Form state** → React Hook Form / Formik.
- **Component-local state** → `useState` / `useReducer`.

What's left is *shared client state*: auth user, theme, modal stacks, optimistic UI flags. That's where these libraries fit.

**Mental model of the three:**

| | Store shape | Subscription | Boilerplate |
|---|---|---|---|
| **Redux Toolkit** | One global object, slices | Selector functions | Medium (reducers, actions, slices) |
| **Zustand** | One store per concern, hook-based | Selector function | Very low |
| **Jotai** | Many small atoms | Per-atom subscription | Low, very granular |

**When Redux still wins:**

- You need **time-travel debugging** in production-like environments. Redux DevTools is hard to replace for complex flows.
- The team already knows Redux. Re-training has a cost; familiarity has a value.
- You have **complex middleware needs**: optimistic updates with rollback, sagas, undo stacks.
- You want a strict pattern that scales across 30 engineers without bikeshedding the store shape.

**When Zustand wins:**

- Greenfield app, small/medium team, no strong opinions yet.
- You want a single shared store without dispatch-action ceremony:

  ```ts
  const useStore = create((set) => ({
    count: 0,
    increment: () => set((s) => ({ count: s.count + 1 })),
  }));
  ```
- You hate writing action types.

**When Jotai wins:**

- Your state is naturally many small independent values, not one tree.
- You want fine-grained re-renders without writing selectors. Each atom is its own subscription.
- You like Recoil's model but Recoil is abandoned.

**Reasons to question:**

- "We're using Redux because the team is used to it" is a fine answer. "We're using Redux because of scale" usually isn't, since Zustand and Jotai both scale fine.
- "We picked Jotai because atoms are cool" needs a second look. Check that your state decomposes into atoms. If everything ends up in one big derived atom, you reinvented Redux with worse tooling.
- Picking a state library before you know what state you have is premature. Start with `useState` and lift it when sharing is real.

For most React apps that have *some* shared state, Zustand or Jotai will be lower-friction than Redux. Redux still wins on tooling and convention when you operate at large team scale.
