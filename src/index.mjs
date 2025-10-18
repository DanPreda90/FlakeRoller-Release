import { playwright_rules } from "./playwright-rules.mjs";
import { protractor_rules } from "./protractor-rules.mjs";
import { puppeteer_rules } from "./puppeteer-rules.mjs";
import { general_rules } from "./general-rules.mjs";
const plugin = {
	meta: {},
	configs: {},
	rules: {...playwright_rules,...protractor_rules,...puppeteer_rules,...general_rules},
	processors: {},
};

export default plugin;
