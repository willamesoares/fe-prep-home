---
title: "Why does TypeScript reject an extra property in one place and accept it in another?"
tags: [typescript]
difficulty: medium
---

# Question

Both calls pass an object with a property that `Options` doesn't declare. Why does only the first one fail to compile?

```ts
interface Options {
  retries: number;
  timeoutMs?: number;
}

function request(url: string, options: Options) {}

request('/api', { retries: 3, timeout: 500 });   // error

const options = { retries: 3, timeout: 500 };
request('/api', options);                        // no error
```

# Answer

TypeScript is **structurally typed**. A value is assignable to `Options` if it has at least the required members with compatible types. Extra members don't matter, so the second call is fine by the normal rules.

The first call fails because of a separate rule, the **excess property check**. When an object literal is written directly where a type is expected, TypeScript also reports properties the target doesn't know about. Nothing else holds a reference to that literal, so an unknown property can never be read by anyone and is probably a typo. Here it caught a real one: `timeout` instead of `timeoutMs`.

Once the literal is stored in a variable, it is no longer "fresh" and the check doesn't apply. Other code might use `options.timeout`, so TypeScript can't call it a mistake.

**What this means in practice:**

- Optional properties are where typos hide. A misspelled required property fails anyway, because the real one is missing.
- To keep the check on a variable, annotate it or use `satisfies`:

```ts
const a: Options = { retries: 3, timeout: 500 };          // error
const b = { retries: 3, timeout: 500 } satisfies Options; // error
```

- Don't rely on the type to strip data. If a function takes `{ id: string }` and you pass a full user record, `JSON.stringify` still sends every field. Pick the fields yourself before sending or logging them.
- `Object.keys(obj)` returns `string[]` and not `(keyof T)[]` for the same reason: the object may have more keys than its type says.

**Weak types** are a related case. If every property of a type is optional, TypeScript requires at least one property in common, even for a variable. Without that rule, almost any object would be accepted.
