---
title: "Why does my interval always see the initial state?"
tags: [react, js]
difficulty: medium
---

# Question

This counter goes to 1 and stops. Explain why, and show more than one way to fix it.

```jsx
function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setCount(count + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{count}</p>;
}
```

# Answer

Each render is a separate call of `Counter` with its own `count` constant. The effect runs once, after the first render, so the interval's callback closes over **that render's** `count`, which is 0. Every second it runs `setCount(0 + 1)`. This is a **stale closure**.

It isn't a React bug. It is how closures work: the function captured a variable from a call that has finished, and later renders create new variables.

**Fix 1: an updater function.** The best choice when the next state depends only on the previous one:

```jsx
setInterval(() => setCount((c) => c + 1), 1000);
```

The callback no longer reads `count`, so there is nothing to go stale.

**Fix 2: list the dependency.** With `[count]`, the effect uses the current value, but the interval is cleared and restarted on every tick. That is correct, though wasteful here, and it changes the timing. For most effects, listing dependencies is the right answer.

**Fix 3: `useEffectEvent`,** when the effect should read the latest value without restarting because of it:

```jsx
function Room({ roomId, isMuted }) {
  const onMessage = useEffectEvent((message) => {
    if (!isMuted) playSound(message);
  });

  useEffect(() => {
    const connection = connect(roomId);
    connection.on('message', (message) => onMessage(message));
    return () => connection.close();
  }, [roomId]);
}
```

Muting doesn't reconnect the room, and the handler always sees the current `isMuted`. An effect event may only be called from effects, and it doesn't go in the dependency array. It is available since React 19.2. Before that, the usual workaround was a ref updated in an effect.

**The same problem in other places:**

- An async handler that reads state after an `await`. It sees the value from when it started. Sometimes that's what you want, for example the text as it was when the user pressed Send.
- `useCallback` or `useMemo` with a missing dependency.
- Event listeners added once to `window`.

**Prevention:** keep the `react-hooks/exhaustive-deps` lint rule on, and treat a warning as a question about the code's structure. Silencing it with a comment is how most of these bugs get in.
