---
title: "When should you add an error boundary, and where in the tree?"
tags: [react]
difficulty: medium
---

# Question

What does an error boundary catch, what does it not catch, and what's a sensible placement strategy in a non-trivial app?

# Answer

An error boundary is a React component that catches errors thrown by descendants during **render**, in **lifecycle methods and effects**, and in **constructors**. It renders a fallback UI instead of letting the whole tree unmount.

**What error boundaries do NOT catch:**

- **Event handlers.** If an `onClick` throws, the boundary sees nothing. You need a `try/catch` inside the handler.
- **Async code.** `setTimeout` callbacks, promise handlers, anything after an `await`, including async work started inside `useEffect`. (An error thrown synchronously in the effect itself *is* caught.) To send an async error to a boundary, re-throw it during render, which is what React Query's `useSuspenseQuery` does for you.
- **Server-side rendering** (until React 18 streaming). Even then, the recovery semantics differ.
- **Errors in the boundary itself.** A boundary can't catch errors in its own render or constructor.

**Where to place them:**

1. **Top-level catch-all.** One boundary at the root that shows a "Something went wrong" page and reports to your error tracker. Don't try to recover; just contain the blast radius.

2. **Route-level.** One boundary per major route. A crash in `/settings` doesn't blank out `/dashboard`. Most routers integrate this: Next.js `error.tsx`, Remix `ErrorBoundary` export, TanStack Router `errorComponent`.

3. **Feature-level for risky widgets.** A third-party chart, a user-supplied markdown renderer, a code editor, or anything where one bad input could throw at render time. Wrap it locally so the rest of the page survives.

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

**A minimal implementation:**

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

Or use `react-error-boundary`, which gives you a `useErrorBoundary` hook, a reset mechanism, and a working `onError` callback.

**Reset the boundary on route change** (shown with `react-error-boundary`):

```jsx
<ErrorBoundary
  resetKeys={[routeKey]}
  onReset={() => navigate('/')}
  fallbackRender={({ error, resetErrorBoundary }) => (
    <Fallback error={error} onRetry={resetErrorBoundary} />
  )}
>
  …
</ErrorBoundary>
```

Otherwise the user is stuck on the error screen until full reload.

**What good fallbacks look like:**

- Explain what failed in plain language.
- Give the user a way forward (retry, go home, contact support).
- Log enough context to debug: error message, component stack, current route, user ID if available.
- Don't leak stack traces in production UI.

**One thing people get wrong:** treating error boundaries as try/catch for async work. Async error handling lives in your data layer (React Query has built-in error states, fetch wrappers return `Result<T>` types, etc.). Boundaries are a safety net for the rendering path only.
