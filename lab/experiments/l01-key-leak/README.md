# Experiment L01: an API key in Angular ships to every browser

`leaky-direct-ai.service.ts` is the anti-pattern: a component-side service that calls the model provider with a key.
The key here is the fake marker `sk-FAKE-DEMO-KEY-NOT-REAL-0000`.

How the run in `lab/runs/l01-run4-key-leak.txt` was made:
1. Copy the file into `lab/client/src/app/` and inject it into `App` (so it is not tree-shaken).
2. `npx ng build --output-path ../experiments/l01-key-leak/dist` (production build, minified).
3. Search the built JavaScript for the marker.
4. Remove the file and the injection again (`lab/client` is unchanged afterwards).

Minification and bundling do not hide strings. Anything in the bundle is readable by anyone who opens DevTools.
