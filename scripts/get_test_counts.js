import * as fs from 'fs'
import traverse from '@babel/traverse';
import { parse } from "@babel/parser"
import * as path from "path"
import { exportDefaultSpecifier } from '@babel/types';


function get_tests(path){
    console.log(path)
    const text = fs.readFileSync(path,"utf-8")
    const ast = parse(text,{plugins:["typescript"],sourceType:"module"})
    let res = 0;
    traverse.default(ast, {
        CallExpression: function(path) {
            if(path.node.callee.type === "Identifier" && (path.node.callee.name === "test" || path.node.callee.name === "it") ){
                res += 1;
            }
        }
    })
    return res;
}

const root = process.argv[2]

let paths = fs.readdirSync(root,{recursive:true})
console.log("gle")
let r = 0;
for(let p of paths){
    const full = path.join(root,p);
    if(full.endsWith(".ts")){
       r += get_tests(full) 
    }
}
console.log(r)