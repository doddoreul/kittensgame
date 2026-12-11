# Agent instructions

- Commit automatically once a prompt is done, without waiting for an order. Do not push automatically: always wait for an explicit user order before running `git push`.
- Before each push, increment the release by +1: run `node tools/generate-buildver.js` (bumps `buildRevision`, the `rN` part of the version, e.g. `v1.6.1.6 r4` → `r5`), commit `build.version.json` with the push.