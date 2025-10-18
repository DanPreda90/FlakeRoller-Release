import * as fs from "fs"
import {execSync} from "child_process"
import csv from 'csv-parser';
import { filter_fps } from "./check-fps.mjs";

let commit_line_map = {};
let commit_framework_map = {};
let fps = [];
let framework_rule_map = {
    "Puppeteer" : ["pw-no-await","pw-wait-for-timeout","pw-low-level-functions","p-no-actions-on-page","p-bad-explicit-wait","p-bad-network-wait"],
    "Playwright" : ["pw-no-await","pw-low-level-functions","pw-css-selector-tied-to-layout","pw-wait-for-timeout","p-no-actions-on-page","p-bad-explicit-wait","p-bad-network-wait"],
    "Protractor" : ["protractor-element-finder-not-awaited"],
};
let i = 0;
fs.createReadStream("../dataset_DOM_with_frameworks_labelled.csv")
.pipe(csv())
.on('data', (data) => {
    const path_splitted = data['file'].split("/");
    const file_name_splitted = path_splitted[path_splitted.length-1].split(".");
    const file_name_without_extension = file_name_splitted.slice(0,file_name_splitted.length-1).join(".")
    commit_line_map[`${data["actual_unfixed_commit"]}${file_name_without_extension}`] = data["code_line"];
    commit_framework_map[data['actual_unfixed_commit']] = data["framework"];
}).on("end",() =>
    {
        if(process.argv[2] === "--relint"){
            if(!fs.existsSync("../ui-test-evaluation/code_lines_lint_results")){
                fs.mkdirSync("../ui-test-evaluation/code_lines_lint_results")
            }
            console.log(commit_line_map);
            const dirs = fs.readdirSync("../ui-test-evaluation/code_lines_dataset");
            for(const dir of dirs){
                const splitted = dir.split('---');
                const commit = splitted[0];
                const last = splitted[splitted.length-1];
                console.log(last);
                const idx = last.indexOf(".js") === -1? last.indexOf(".ts") : last.indexOf(".js");
                const file = last.slice(0,idx);
                console.log(file);
                if(idx !== -1){
                    console.log(`./code_lines_dataset/${dir}`);
                    console.log(`Linting ${file}...`);
                    execSync(`bash ./lint.sh ./code_lines_dataset/${dir} ./code_lines_lint_results/${commit}---${file}.txt`);
                }
            }
        }
    analyze_evaluation("../ui-test-evaluation/code_lines_lint_results");
})

function convert_line_string_to_number(flaky_line_number){
    const range = flaky_line_number.split("-");
    return [parseInt(range[0])];
}

function compare_linter_lines_against_flaky_line(linter_lines,flaky_line_number,file_path,code){
    for(const linter_line of linter_lines){
        const splitted = linter_line.split(":");
        if(splitted.length === 2){
            const linter_line_number = parseInt(splitted[0].trimStart());
            const range = flaky_line_number.split("-");
            if(range.length === 2){
                if(parseInt(range[0]) <= linter_line_number && linter_line_number <= parseInt(range[1])){
                    return true;
                }
                else{
                    fps.push({file:file_path,line:linter_line,code:code[linter_line_number-1]});
                }
            } else if (linter_line_number === parseInt(flaky_line_number)) {
		        return true;
            } else {
               fps.push({file:file_path,line:linter_line,code:code[linter_line_number-1]});
            }
        }
    }
    return false;
}

function analyze_evaluation(results_path){
    let fp = 0;
    let tp = 0;
    let fn = 0;
    let total = 0;
    let errors = [];
    const paths = fs.readdirSync(results_path);
    const code_paths = fs.readdirSync("../ui-test-evaluation/code_lines_dataset");
    let total_files = 0
    for(let path of paths){
        const text = fs.readFileSync(`${results_path}/${path}`,{encoding:"utf-8"});
        const commit_file = path.split("---")
        const commit = commit_file[0];
        const file = commit_file[1].replaceAll(".txt", "");
	    if(commit_line_map[`${commit}${file}`] === undefined){continue;}
        const flaky_line_numbers = commit_line_map[`${commit}${file}`].split(",").map((i) => i.replaceAll('"','')).filter((i) => i !== "not fixed");
	    const code_path = code_paths.filter((p) => p.includes(`${commit}`) && p.includes(`${file}`))[0];
	    if(code_path === undefined){continue;}
        const code = fs.readFileSync(`../ui-test-evaluation/code_lines_dataset/${code_path}`,{encoding:'utf-8'}).split("\n");
        const framework = commit_framework_map[commit];
        const rules = framework_rule_map[framework];

        if(framework.includes("Enzyme") ||
           framework.includes("WebdriverIO") ||
           framework.includes("Cypress") ||
           framework.includes("cypress") ||
           framework.includes("Selenium")){continue;}
        total_files++;

        const text_lines = text.split("\n").filter((li) => {
            const splitted = li.split(":");
            if(splitted.length === 2){
                if(li.includes("general")){return true;}
                for(let rule of rules){
		            if(li.includes(rule)){return true;}
		        }
            }
            return false;
        })
        let errors_found = 0;
        for(const flaky_line_number of flaky_line_numbers){
            if(flaky_line_number !== "not fixed"){
                if(compare_linter_lines_against_flaky_line(text_lines,flaky_line_number,path,code)){
                    tp++;
                    errors_found++;
                } else {
                    fn++;
                    errors.push({file : path,flaky_line : code[convert_line_string_to_number(flaky_line_number)-1], framework : framework})
                }
            }
        }
        if(text_lines.length - errors_found < 0){
            throw new Error("Assertion failed!");
        }
        fp += text_lines.length - errors_found;
        total += flaky_line_numbers.length;
    }
    const final_fps = filter_fps(fps);
    const recall = tp/total;
    const precision = tp/(tp+final_fps.length);
    
    console.log("Total faults : " + total);
    console.log("Unfiltered false positives : " + fp);
    console.log("Recall : " + recall);
    console.log("Precision : " + precision);
    console.log("F1 : " + (2*recall*precision)/(recall+precision));
    
    fs.writeFileSync("fps.json",JSON.stringify(final_fps,undefined,2));
    fs.writeFileSync("fns.json",JSON.stringify(errors,undefined,2));
}
