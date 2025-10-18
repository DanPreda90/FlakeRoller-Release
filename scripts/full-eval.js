import { execSync } from "child_process";
import * as fs from "fs"
import csv from 'csv-parser'

let pw_rule_map = 
{
      "plugin/pw-css-selector-tied-to-layout":0,
      "plugin/pw-no-await":0,
      "plugin/pw-low-level-functions":0,
      "plugin/pw-wait-for-timeout":0,
      "plugin/general-no-implicit-waits" : 0,
      "plugin/no-globals":0,
      "plugin/no-fs":0,
      "plugin/timestamp-strict-comparison" : 0,
      "plugin/general-no-indexing-unordered-collections" : 0,
}

let rule_map = 
{
    "plugin/pw-wait-for-timeout":0,
    "plugin/p-bad-explicit-wait" : 0,
    "plugin/p-bad-network-wait" : 0,
    "plugin/p-selector-not-awaited":0,
    "plugin/pw-no-await":0,
    "plugin/general-no-implicit-waits" : 0,
    "plugin/no-globals":0,
    "plugin/no-fs":0,
    "plugin/timestamp-strict-comparison" : 0,
    "plugin/general-no-indexing-unordered-collections" : 0,
}

function lint_full_dataset(){
    fs.createReadStream('../full_dataset.csv').pipe(csv())
    .on('data', (d) => {
        const project = d['project'];
        const framework = d['framework'];
        const dir = `../ui-test-evaluation/full_dataset/${project}`;
        console.log(`Linting ${dir}...`)
        if(framework === 'playwright'){
            execSync(`bash lint.sh ${dir} ../ui-test-evaluation/full_dataset_lint_results/${project}_pw.txt`);
        }
        else{
            execSync(`bash lint.sh ${dir} ../ui-test-evaluation/full_dataset_lint_results/${project}.txt`);
        }

    })
    .on('end', eval_results)
}
function eval_results(){
    let contained_errors = 0;
    let total = 0;

    const lint_results_dirs = fs.readdirSync("../ui-test-evaluation/full_dataset_lint_results");
    for(const dir of lint_results_dirs){
        const full_path = `../ui-test-evaluation/full_dataset_lint_results/${dir}`
        const text = fs.readFileSync(full_path,{encoding : "utf-8"});
        const lines = text.split("\n");
        lines.length !== 0 && contained_errors++;
        for(const line of lines){
            for(const key of Object.keys(rule_map)){
                if(!dir.includes('_pw.txt') && line.includes(key)){
                    rule_map[key]++;
                    break;
                }
                else if (line.includes(key) && (!isNaN(pw_rule_map[key]))){
                    pw_rule_map[key]++;
                    break;
                }
            }
        }
        total++;
    }
    console.log(rule_map);
    console.log(pw_rule_map);
    console.log(Object.values(rule_map).reduce((a,b) => a + b,0) + Object.values(pw_rule_map).reduce((a,b) => a + b,0))
}

const result_folder_present = fs.existsSync('../ui-test-evaluation/full_dataset_lint_results')
if(!result_folder_present){
    fs.mkdirSync('../ui-test-evaluation/full_dataset_lint_results');
    lint_full_dataset();
}
else if(process.argv[2] == "--rerun"){
    lint_full_dataset();
}
else{
    eval_results();
}


