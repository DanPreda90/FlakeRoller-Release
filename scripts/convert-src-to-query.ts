import * as babel from "@babel/parser"
import * as types from "@babel/types"
export function convert_source_to_query_function_string(source : string) : string {
    const ast = babel.parse(source,{plugins:["typescript","estree"],allowAwaitOutsideFunction:true})
    const iterate_ast : (node:any) => string = (node:any) => {
        let props : Array<[string,any|any[]]> = [];
        const keys = Object.keys(node);
        const vals = Object.values(node);
        const zipped : Array<[string,any]> = keys.map((e,i) => {return [e,vals[i]]});
        let res : string = "";
        for(let [key,element] of zipped){
            //console.log(key,element);
            if(key === "type"){
                res = `(node : any) => {return node.type === "${element}" ? node as any:null}`
            }
            else if(typeof element === "string"){
                if((node.type as string) === "Literal"){ 
                    return(`ChainQuery((node : any) => {return node.type === "Literal" ? node:null},(node) => {return node.value == "${(node as any).value.toString()}" ? (node as any) : null})`);
                }
                else if(node.type === "Identifier"){
                    return(`ChainQuery(${res},(node) => node.name == "${node.name}" ? node : null)`)
                }
            }
            else{
                props.push([key,element])
            }
        }
        let chained : string[] = [];
        for(let [key,element] of props){
            if(types.isNode(element)){
                const rest = iterate_ast(element);
                chained.push(`ChainQuery((node) => {return node.${key}},${rest})`);
            }
            else if (element instanceof Array){
                for(let n in element){
                    const rest = iterate_ast(element[n]);
                    chained.push(`ChainQuery((nodes) => {return nodes.${key}[${n}]},${rest})`);
                }
            }
        }
        if(chained.length == 0){
            return res;
        }
        if(chained.length > 1){
            let chained_str : string = "";
            while(chained.length){
                if(chained_str == ""){
                    chained_str = `AndQuery(${chained.pop()},${chained.pop()})`
                }
                else{
                    chained_str = `AndQuery(${chained_str},${chained.pop()})`
                }
            }
            return `ChainQuery(${res},${chained_str})`;
        }
        return `ChainQuery(${res},${chained[0]})`   
    }
    return iterate_ast(ast.program.body[0]);
}

console.log(convert_source_to_query_function_string(process.argv[2]))