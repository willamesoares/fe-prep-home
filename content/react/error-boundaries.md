---
title: "When should you add an error boundary, and where in the tree?"
tags: [react]
difficulty: medium
---

# Question

What does an error boundary catch, what does it not catch, and what's a sensible placement strategy in a non-trivial app?

# Answer

An error boundary is a React component that catches errors thrown by descendants during **render**, in **lifecycle methods**, and in **constructors**, and renders a fallback UI instead of letting the whole tree unmount.

**What error boundaries do NOT catch:**

- **Event handlers.** Click an `onClick` that throws — boundary sees nothing. You need a `try/catch` inside the handler.
- **Async code.** `setTimeout`, fetch, promises, `useEffect` callbacks. Boundary won't see thrown promises unless you re-throw during render (e.g., via Suspense + a library like React Query's `useSuspenseQuery`).
- **Server-side rendering** (until React 18 streaming). Even then, the recovery semantics differ.
- **Errors in the boundary itself.** A boundary can't catch errors in its own render or constructor.

**Where to place them — three useful tiers:**

1. **Top-level catch-all.** One boundary at the root that shows a "Something went wrong" page and reports to your error tracker. Don't try to recover; just contain the blast radius.

2. **Route-level.** One boundary per major route. A crash in `/settings` doesn't blank out `/dashboard`. Most routers integrate this — Next.js `error.tsx`, Remix `ErrorBoundary` export, TanStack Router `errorComponent`.

3. **Feature-level for risky widgets.** A third-party chart, a user-supplied markdown renderer, a code editor — anything where one bad input could throw at render time. Wrap it locally so the rest of the page survives.

```jsx
function FeatureBoundary({ children, fallback }) {
  return (
    <ErrorBoundary
      fallback={fallback ?? <div>This widget couldn't load.</div>}
      onError={(error, info) => reportToSentry(error, info)}
    >
      {children}
    </ErrorBoundary>
  );
}
```

**Implementation — the React docs version:**

```jsx
class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { this.props.onError?.(error, info); }
  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
```

Or use `react-error-boundary` — it gives you a `useErrorBoundary` hook, a reset mechanism, and a working `onError` callback.

**A pattern that prevents most boundary-related pain:**

```jsx
<ErrorBoundary
  resetKeys={[routeKey]}
  onReset={() => navigate('/')}
  fallback={({ error, resetErrorBoundary }) => (
    <Fallback error={error} onRetry={resetErrorBoundary} />
  )}
>
  …
</ErrorBoundary>
```

Reset on route change. Otherwise the user is stuck on the error screen until full reload.

**What good fallbacks look like:**

- Explain what failed in plain language.
- Give the user a way forward (retry, go home, contact support).
- Log enough context to debug — error message, component stack, current route, user ID if available.
- Don't leak stack traces in production UI.

**One thing people get wrong:** treating error boundaries as a form of try/catch for async work. They're not. Async error handling lives in your data layer (React Query has built-in error states, fetch wrappers return `Result<T>` types, etc.). Boundaries are a safety net for the rendering path only.
