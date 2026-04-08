# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  # Mermaid to React Flow

  This project parses Mermaid diagram text into React Flow graphs.

  ## Workflow

  - `npm run dev` starts the app.
  - `npm test` runs all parser and snapshot tests.
  - `npm run snapshots:check` fails if fixture output drifts from the committed snapshot file.
  - `npm run snapshots:refresh` intentionally regenerates snapshots and runs strict verification.
  - `npm run ci` runs build, tests, and the snapshot drift guard together.

  ## Snapshot updates

  Use `npm run snapshots:refresh` only when you intentionally change parser behavior. It prints structural diffs for node IDs, edge summaries, and warnings before rewriting `tests/fixtures/processor-snapshots.json`.
    languageOptions: {
