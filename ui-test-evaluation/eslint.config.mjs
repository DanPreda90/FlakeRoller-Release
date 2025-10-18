import tseslint from "typescript-eslint";
import js from "@eslint/js"
import { defineConfig } from "eslint/config";
import plugin from "../src/index.mjs"

export default defineConfig([
  { 
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"], 
    plugins: {plugin,js}, 
    rules : {
      "plugin/pw-css-selector-tied-to-layout":"warn",
      "plugin/p-bad-explicit-wait" : "warn",
      "plugin/p-bad-network-wait" : "warn",
      "plugin/pw-no-await":"warn",
      "plugin/pw-low-level-functions":"warn",
      "plugin/p-selector-not-awaited":"warn",
      "plugin/pw-wait-for-timeout":"warn",
      "plugin/general-no-implicit-waits" : "warn",
      "plugin/no-globals":"warn",
      "plugin/no-fs":"warn",
      "plugin/timestamp-strict-comparison" : "warn",
      "plugin/general-no-indexing-unordered-collections" : "warn",
      "plugin/protractor-element-finder-not-awaited":"warn",
      "plugin/general-css-selector-tied-to-layout" : "warn",
    } 
  },
  tseslint.configs.base
]);
