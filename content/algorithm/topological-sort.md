---
title: "Order tasks by their dependencies and detect cycles"
tags: [algorithm, tooling]
difficulty: hard
---

# Question

Given modules and what each one imports, return an order in which every module comes after its dependencies. If there's a cycle, report it. Where does this appear in frontend tools?

```js
const graph = {
  app: ['router', 'ui'],
  router: ['utils'],
  ui: ['utils', 'theme'],
  utils: [],
  theme: [],
};
```

# Answer

This is a **topological sort** of a directed graph. It has an answer only if there are no cycles.

**Depth-first version.** Visit a module's dependencies first, then add the module. Three states are needed: not visited, *in progress*, and done.

```js
function topoSort(graph) {
  const state = new Map(); // key -> 'visiting' | 'done'
  const order = [];
  const path = [];

  function visit(node) {
    if (state.get(node) === 'done') return;
    if (state.get(node) === 'visiting') {
      const cycle = [...path.slice(path.indexOf(node)), node];
      throw new Error(`Cycle: ${cycle.join(' -> ')}`);
    }
    state.set(node, 'visiting');
    path.push(node);
    for (const dep of graph[node] ?? []) visit(dep);
    path.pop();
    state.set(node, 'done');
    order.push(node);
  }

  for (const node of Object.keys(graph)) visit(node);
  return order;
}

topoSort(graph); // ['utils', 'router', 'theme', 'ui', 'app']
```

Meeting a node that is **in progress** means that you came back to something you're still inside, which is a cycle. Meeting one that is **done** is normal: `utils` is used by both `router` and `ui`. A single `visited` set can't tell these two apart, and that is the most common bug here.

It takes O(V + E) time, since each node and each edge is handled once.

**Breadth-first version (Kahn's algorithm).** Count the unfinished dependencies of each node. Start with those that have none. Each time one is finished, lower the count of the nodes that depend on it, and take the ones that reach zero. If nodes are left at the end, they are in a cycle or depend on one.

| | Depth-first | Kahn |
|---|---|---|
| Names the exact cycle | Easily | With extra work |
| Finds what can run in parallel | No | Yes, everything at zero can run now |
| Deep graphs | Recursion can overflow the stack | No recursion |

**Where it appears:**

- **Bundlers** put modules in execution order. ES modules allow cycles, so they don't throw. They continue, and you may see `Cannot access 'x' before initialization` at runtime.
- **Monorepo task runners** such as Turborepo and Nx build packages after the packages they depend on, and use the Kahn style to run independent ones in parallel.
- **Reactive systems and spreadsheets** recompute derived values in dependency order, so that each one is computed once with up-to-date inputs.

**Follow-up: what has to be rebuilt when `utils` changes?** Reverse the edges and walk from `utils`. Everything you reach (`router`, `ui`, `app`) is affected, and the topological order says in which order to rebuild it.
