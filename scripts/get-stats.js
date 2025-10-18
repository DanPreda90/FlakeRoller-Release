import * as fs from "fs"
import csv from "csv-parser"
import { execSync } from "child_process";

function is_code_file(file_path){
    return fs.lstatSync(file_path).isFile();
}

function get_line_count(path){
    let lines = 0;
    const files = fs.readdirSync(path,{recursive:true}).filter((file) => file.endsWith('.js') || file.endsWith(".ts") || file.endsWith(".feature") || file.endsWith('.mjs') || file.endsWith('.elm') || file.endsWith('.go') || file.endsWith('.py') || file.endsWith('.java'));
    for(const file of files){
        const full = `${path}/${file}`;
        if(!is_code_file(full)){continue}
        const text = fs.readFileSync(full,{encoding:"utf-8"});
        lines += text.split("\n").length;
    }
    return lines;
}
function text_uses_ui_frameworks(text){
    return text.includes("playwright") || text.includes("protractor") || text.includes("selenium") || text.includes("puppeteer") || text.includes("cypress");
}
let r = new RegExp(/\sdescribe.*\(|\sit.*\(|\stest.*\(|\sWhen.*\(|\sThen.*\(|\sGiven.*\(/g);

function get_test_case_count(path){
    let cases = 0;
    const files = fs.readdirSync(path,{recursive:true}).filter((file) => file.endsWith('.js') || file.endsWith(".ts") || file.endsWith(".tsx") || file.endsWith(".jsx") || file.endsWith(".feature") || file.endsWith('.mjs') || file.endsWith('test.js') || file.endsWith("test.ts") || file.endsWith("cy.ts") || file.endsWith("cy.js"));
    for(const file of files){
        const full = `${path}/${file}`;
        if(!is_code_file(full)){continue}
        const text = fs.readFileSync(full,{encoding:"utf-8"});

        if(full.includes(".feature")){
            cases += (text.match(/Scenario/g) || []).length;
            
        }
        else{
            cases += (text.match(r) || []).length;
        }
    }
    return cases;
}

function get_test_line_count(path){
    let lines = 0;
    const files = fs.readdirSync(path,{recursive:true}).filter((file) => file.endsWith('.js') || file.endsWith(".ts") || file.endsWith(".tsx") || file.endsWith(".jsx") || file.endsWith(".feature") || file.endsWith('.mjs') || file.endsWith('test.js') || file.endsWith("test.ts") || file.endsWith("cy.ts") || file.endsWith("cy.js"));
    for(const file of files){
        const full = `${path}/${file}`;
        if(!is_code_file(full)){continue}
        const text = fs.readFileSync(full,{encoding:"utf-8"});
        if(text_uses_ui_frameworks(text)){
            lines += text.split('\n').length;
        }
    }
    return lines;
}

fs.createReadStream("../full_dataset.csv").pipe(csv())
.on('data',(d) => {    
    let cases = 0 ;
    if(!fs.existsSync(`../ui-test-evaluation/tests/${d['project']}`)){
        execSync(`git clone ${d['url']} ../ui-test-evaluation/tests/${d['project']}`)
    }

    if(d['project'] == 'owncloud-web' || d['project'] == 'sourcegraph-public-snapshot'){
        cases += get_test_case_count(`../ui-test-evaluation/tests/${d['project']}`);
    }
    else{
        cases += get_test_case_count(`../ui-test-evaluation/full_dataset/${d['project']}`);
    }
    execSync(`echo ${d['project']} >> cloc.txt`);
    execSync(`cloc ../ui-test-evaluation/tests/${d['project']} >> cloc.txt`)
    execSync("echo \"TEST CODE :\" >> cloc.txt");
    execSync(`cloc ../ui-test-evaluation/full_dataset/${d['project']} >> cloc.txt`)
    // console.log(d['project'])
    // console.log(`LOC : ${loc}`)
    // console.log(`LOTC : ${lotc}`)
    console.log(`TEST CASES : ${cases}\n`)
})