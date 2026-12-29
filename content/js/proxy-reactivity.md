---
title: "Build a tiny reactive system with `Proxy`"
tags: [js, state-management]
difficulty: hard
---

# Question

Libraries such as Vue and MobX re-run code when the data it read changes. Implement `reactive(obj)` and `effect(fn)` so that this logs `1` and then `2`:

```js
const state = reactive({ count: 1, other: 0 });
effect(() => console.log(state.count));
state.count = 2;
state.other = 5; // must not log
```

# Answer

The effect never declares what it depends on. The system finds out by watching which properties are **read while the effect runs**, and re-runs it when one of them is **written**.

```js
let activeEffect = null;
const subscriptions = new WeakMap(); // target -> Map(key -> Set(effects))

function track(target, key) {
  if (!activeEffect) return;
  let keys = subscriptions.get(target);
  if (!keys) subscriptions.set(target, (keys = new Map()));
  let effects = keys.get(key);
  if (!effects) keys.set(key, (effects = new Set()));
  effects.add(activeEffect);
  activeEffect.deps.add(effects);
}

function trigger(target, key) {
  const effects = subscriptions.get(target)?.get(key);
  if (!effects) return;
  for (const run of [...effects]) {
    if (run !== activeEffect) run();
  }
}

function reactive(target) {
  return new Proxy(target, {
    get(obj, key, receiver) {
      track(obj, key);
      return Reflect.get(obj, key, receiver);
    },
    set(obj, key, value, receiver) {
      const changed = !Object.is(obj[key], value);
      const ok = Reflect.set(obj, key, value, receiver);
      if (changed) trigger(obj, key);
      return ok;
    },
  });
}

function effect(fn) {
  const run = () => {
    run.deps.forEach((effects) => effects.delete(run));
    run.deps.clear();
    const previous = activeEffect;
    activeEffect = run;
    try {
      fn();
    } finally {
      activeEffect = previous;
    }
  };
  run.deps = new Set();
  run();
}
```

**Why the details matter:**

- **Clearing dependencies on each run.** In `state.show ? state.name : '-'`, the effect shouldn't react to `name` while `show` is false. Its dependencies depend on the branch taken.
- **Copying the set** in `trigger`. Running an effect removes it from the set and adds it again, and a loop over the live set would never end.
- **Skipping the active effect** stops `state.count++` inside an effect from calling itself forever.
- **Restoring the previous effect** makes nested effects work.
- **`Reflect` with `receiver`** makes getters read through the proxy, so the properties they use are tracked too.
- **A `WeakMap`** lets the target be collected when nobody uses it.

**What a real library adds:**

- **Batching.** Three writes in a row run the effect three times here. Libraries queue effects and run them once, in a microtask.
- **Deep reactivity,** by wrapping nested objects when they are read, with a cache so that the same object always gives the same proxy.
- **New keys, deletes and loops,** through the `has`, `ownKeys` and `deleteProperty` traps.
- **`Map`, `Set` and `Date`** need special handling, because their methods fail when `this` is a proxy.

**Costs of the approach:** `proxy !== original`, which confuses equality checks, and destructuring (`const { count } = state`) reads once and loses the connection.

**Signals** use the same tracking on a single value (`count.value`) with no `Proxy`. React works differently: it re-runs the component and compares the output, and doesn't track which data was read.
