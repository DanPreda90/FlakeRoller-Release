# FlakeRoller : Identifing and Resolving UI Flaky Tests with Linters

This is the repo for Flakeroller, which detects flaky UI test code with linters.

## Repo Structure:
 - src : Implementation of FlakeRoller, use `npm run build` to rebuild `linter_functions.ts`

 - scripts : Contains all scripts that were used for evaluation, including evaluation code, code used to collect metrics on the projects evaluated,bash scripts to lint files, and the source to query conversion tool.

 - ui-test-evaluation : Contains the datasets used for evaluation, separated by research questions (code line evaluation and full evaluation)

## Running FlakeRoller
Ensure you are have Node 20 installed (v20.19.5)

To run the evaluation, first install dependencies:

```
npm install 
cd ui-test-evaluation 
npm install
```
`node scripts/full-eval.js` For first dataset

`node scripts/code-line-eval.js` For second dataset
