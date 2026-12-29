---
title: "What do the lockfile, semver ranges and peer dependencies each do?"
tags: [tooling]
difficulty: medium
---

# Question

`package.json` says `"react": "^19.1.0"`. What decides the version you actually get? And why would a component library list React as a peer dependency and not a normal one?

# Answer

**The range says what's acceptable.** `^19.1.0` allows `>=19.1.0 <20.0.0`, and `~19.1.0` allows `>=19.1.0 <19.2.0`. Below 1.0.0 the caret is stricter: `^0.4.2` means `>=0.4.2 <0.5.0`, because semver allows breaking changes in 0.x minor versions.

**The lockfile says what was chosen.** It records the exact version, download location and integrity hash of every package, including transitive ones. Without it, two installs a day apart can give different code.

- `npm install` follows the lockfile if it agrees with `package.json`, and otherwise updates it.
- `npm ci` deletes `node_modules`, installs exactly what is locked, and **fails** if the two files disagree. Use it in CI.
- Commit the lockfile, for libraries too. It isn't used by people who install your library, so test a library against fresh versions now and then.

**Peer dependencies say "use the one the app has".** React hooks need the component and the renderer to share one copy of React. If a library listed React as a normal dependency and the ranges didn't overlap, npm would install a second copy inside the library, and you'd get "Invalid hook call". Context has the same problem: a provider from one copy is invisible to a consumer from the other.

So plugins and component libraries put the host in `peerDependencies`, with as wide a range as they really support, and also in `devDependencies` for their own tests:

```json
{
  "peerDependencies": { "react": "^18.0.0 || ^19.0.0" },
  "devDependencies": { "react": "^19.1.0" }
}
```

Since version 7, npm installs peer dependencies automatically and stops with `ERESOLVE` when they conflict. `--legacy-peer-deps` skips that check, so you may be left with a combination nobody tested. Look for a newer version of the library first.

**Useful commands:**

```bash
npm ls react        # every copy installed, and who asked for it
npm explain react   # why each one is there
npm dedupe          # merge copies where the ranges allow it
```

**Forcing a transitive version,** for example for a security fix the parent hasn't picked up:

```json
{ "overrides": { "minimist": "^1.2.8" } }
```

Remove overrides when the parent catches up. They bypass the range its author tested.

**Security:** a new version of a package you trust can be malicious. Lockfiles stop it from arriving by itself, so review lockfile changes, let update bots wait some days before proposing a new release, and limit install scripts.
