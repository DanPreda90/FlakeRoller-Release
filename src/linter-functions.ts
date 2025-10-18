import * as babel from "@babel/parser"
import * as types from "@babel/types";
import * as ts from "typescript"

function get_arrays_from_program(path : string){
    const ts_compiler_options : ts.CompilerOptions = {
        noEmit : true,
        target : ts.ScriptTarget.ES2020,
        module : ts.ModuleKind.ES2020,
        moduleResolution : ts.ModuleResolutionKind.NodeNext,
        jsx: ts.JsxEmit.React,
    }
    const program = ts.createProgram([path],ts_compiler_options);
    const checker = program.getTypeChecker();
}

const estree_specific_tokens : string[] = [
    "Literal",
    "Property",
    "MethodDefinition",
    "PropertyDefinition",
    "PrivateIdentifier",
    "ChainExpression"
]

const locator_aliases = [
    "getByAltText",
    "getByPlaceholder",
    "getByTestId",
    "getByLabel",
    "getByRole",
    "getByText",
    "getByTitle",
    "locator"
]
const locator_array_function_names = [
    "all",
    "allInnerTexts",
    "allTextContents",
    "allInnerContents",
    "selectOption",
    "elementHandles"
]

const async_page_properties = [
    "click",
    "goto",
    "fill",
    ""
]

// CONSTRAINT : QueryFunction<T,R> => QueryFunction(R,R2) ...
export type QueryFunction<T,R> = (nodes:T) => R; 
export class Query<T,R> {
    query : QueryFunction<T,R>
    constructor(q : QueryFunction<T,R>){
        this.query = q;
    }
    chain<TResult1=NonNullable<R>>(q:(QueryFunction<NonNullable<R>,TResult1>)): Query<T,TResult1|null>{
        const q_new : QueryFunction<T,TResult1|null> = (nodes : T) => 
        {
            const r : R|null = this.query(nodes);
            if(r){
                return q(r);
            }
            return null;
        }
        return new Query(q_new);
    };
}

export function CreateQuery<T,R>(initialQuery : QueryFunction<T,R>){
    return new Query(initialQuery);
}
const q = CreateQuery(checkIsType<types.ExpressionStatement>("ExpressionStatement"))
    .chain((nodes) => nodes.expression)
    .chain(checkIsType<types.AwaitExpression>('AwaitExpression'))
    .chain((node) => node.argument)
    .chain(checkIsType<types.CallExpression>('CallExpression'))
    .chain((node) => node.callee)
    .chain(checkIsType<types.Identifier>('Identifier'))
    .chain((node) => node.name == "waitFor");

export function convert_source_to_query_function(source : string) : QueryFunction<any,any> {
    const ast = babel.parse(source,{plugins:["typescript","estree"],allowAwaitOutsideFunction:true})
    const iterate_ast : (node:types.Node) => QueryFunction<any,any> = (node) => {
        let props : Array<[string,types.Node|types.Node[]]> = [];
        const keys = Object.keys(node);
        const vals = Object.values(node);
        const zipped = keys.map((e,i) => {return [e,vals[i]]});
        let res : any;
        for(let [key,element] of zipped){
            //console.log(key,element);
            if(key === "type"){
                if(estree_specific_tokens.includes(element)){
                    res = (node : any) => {return node.type === element ? node:null}
                }
                else{
                    res = checkIsType(element);
                }
            }
            else if(typeof element === "string"){
                if((node.type as string) === "Literal"){ 
                    return(ChainQuery((n : any) => {return n.type === "Literal" ? node:null},(n : any) => {return n.value == (node as any).value.toString() ? (node as types.Node) : null}));
                }
                else if(types.isIdentifier(node)){
                    return(ChainQuery(res,(n : types.Identifier) => n.name == node.name ? node : null))
                }
            }
            else{
                props.push([key,element])
            }
        }
        let chained : QueryFunction<any,any>[] = [];
        for(let [key,element] of props){
            if(types.isNode(element)){
                const rest = iterate_ast(element);
                if(estree_specific_tokens.includes(node.type)){
                    chained.push(ChainQuery((node) => {return (node as any).key},rest));
                }
                else{
                    chained.push(ChainQuery((node) => {return node.key},rest));
                }
            }
            else if (element instanceof Array){
                for(let n in element){
                    const rest = iterate_ast(element[n]);
                    chained.push(ChainQuery((nodes) => {return nodes.key[n]},rest));
                }
            }
        }
        if(chained.length == 0){
            return res;
        }
        if(chained.length > 1){
            let chained_func : QueryFunction<any,any> | null = null;
            while(chained.length != 0){
                if(chained_func == null){
                    chained_func = AndQuery(chained.pop()!,chained.pop()!)
                }
                else{
                    chained_func = AndQuery(chained_func,chained.pop()!)
                }
            }
            return ChainQuery(res,chained_func!);
        }
        return ChainQuery(res,chained[0])   
    }
    return iterate_ast(ast.program.body[0]);
}


function look_for_val(node : types.Node,val : string)
{
    if(!node){return false;}
    if (node.type === "Identifier") {
        if (node.name === val)
            return true;
    }
    else if (node.type === "CallExpression") {
        for (const arg of node.arguments) {
            if (arg.type === "Identifier") {
                if (arg.name === val)
                    return true;
            }
        }
        return look_for_val(node.callee,val);
    }
    else if (node.type === "MemberExpression") {
        if (node.object.type === "Identifier") {
            if (node.object.name === val) {
                return true;
            }
        }
        if (look_for_val(node.object,val)) { return true; }
        if (node.property.type === "Identifier") {
            if (node.property.name === val) {
                return true;
            }
        }
        return look_for_val(node.property,val);
    }
    return false;
}

function look_for_arg(node:any,arg:string){
    if(node.type === "MemberExpression"){
        const r1 : any = look_for_arg(node.object,arg);
        const r2 : any = look_for_arg(node.property,arg);
        return r1 || r2
    }
    else if(node.type === "CallExpression"){
        for(let argument of node.arguments){
            if(argument.type === "ObjectExpression"){
                for(let prop of argument.properties){
                    if (prop.key.type === "Identifier" && prop.key.name === arg){
                        return true;
                    }
                }
            }
            else if(argument.type === "CallExpression"){
                return look_for_arg(argument,arg);
            }
            else if(argument.type === "MemberExpression"){
                const r1 = look_for_arg(argument.object,arg);
                const r2 = look_for_arg(argument.property,arg);
                if(r1 || r2){return true;}
            }
            else if(argument.type === "AwaitExpression" && argument.argument.type === "CallExpression"){
                return look_for_arg(argument.argument,arg);
            }
        }
    }
}

export function ChainQuery<T,R,R1>(q : QueryFunction<T,R|null>,q1 : QueryFunction<R,R1>) : QueryFunction<T,R1|null>{
    const res : QueryFunction<T,R1|null> = (nodes : T) => {
        const val : R|null = q(nodes);
        if (val) {
            return q1(val);
        }
        else {
            return null;
        }
    }
    return res;
}
export function AndQuery<T,R1,R2>(q1 : QueryFunction<T,R1|null>, q2 : QueryFunction<T,R2|null>) : QueryFunction<T,boolean>{
    const q : QueryFunction<T,boolean> = (nodes) => {
        return (q1(nodes) != null && q1(nodes) != false) && (q2(nodes) != null && q2(nodes) != false)
    }
    return q;
}

export function nodesContainsValues(values : Array<string>){
    const query : QueryFunction<types.Node[],types.Node|null> = (nodes) =>{
        for(let val of values){
            for(let node of nodes){
                if(look_for_val(node,val)){
                    return node;
                }
            }
        }
        return null;
    }
    return query;
}
export function nodesContainsValue(value : string){
    const query : QueryFunction<types.Node[],types.Node|null> = (nodes) =>{
        for(let node of nodes){
            if(look_for_val(node,value)){
                return node;
            }
        }
        return null;
    }
    return query;
}
export function nodeContainsValues(values : string[]){
    const query : QueryFunction<types.Node,types.Node|null> = (nodes) =>{
        for(let val of values){
            if(look_for_val(nodes,val)){
                return nodes;
            }
        }
        return null;
    }
    return query;
}
export function callContainsArgumentIdentifier(identifier : string){
    const query : QueryFunction <types.CallExpression,types.Node|null>= (nodes) =>{
        if(look_for_arg(nodes,identifier)){
            return nodes;
        }
        return null;
    }
    return query;
}
export function nodeContainsValue(value:string) {
    const query = (val:string) => {
        const res : QueryFunction <types.Node,types.Node|null> = (nodes) => {
            if(look_for_val(nodes,val)){return nodes}
            return null;
        }
        return res;
    }
    const q = query(value);
    return q;
}
export function awaitExpressionCheck(){
    const query : QueryFunction<types.Node[],types.Node|null> = (nodes) => {
        for(let node of nodes){
            if(node.type === "AwaitExpression"){
                return node.argument;
            }
        }
        return null;
    }
    return query;
}
export function callExpressionCheck(){
    const query : QueryFunction<types.Node,types.CallExpression|null> = (nodes) => {
        if(nodes.type === "CallExpression"){
            const result : types.CallExpression = nodes;
            return nodes as types.CallExpression;
        }
        return null;
    }
    return query;
}

export function checkNodeList<R>(q : QueryFunction<types.Node,R>) {
    const query : QueryFunction<types.Node[],R|null> = (nodes) => {
        for(let node of nodes){
            const res = q(node);
            if(res){
                return res;
            }
        }
        return null;
    }
    return query;
}

export const test_statement_check : QueryFunction<types.CallExpression,types.BlockStatement | types.Expression | null> = (nodes : types.CallExpression) => {
    const callee = nodes.callee;
    if (callee.type === "Identifier" && callee.name === "test") {
        const args = nodes.arguments;
        if (args) {
            for (const arg of args) {
                if (arg.type === "ArrowFunctionExpression") {
                    const params = arg.params;
                    if (params[0]?.type === "ObjectPattern") {
                        return (arg as types.ArrowFunctionExpression).body;
                    }
                }
            }
        }
    }
    return null;
}


function memberExpressionCheck(){
    const query : QueryFunction<types.Node[],types.MemberExpression|null> = (nodes) => {
        for(let node of nodes){
            if(node.type === "MemberExpression"){
                return node as types.MemberExpression;
            }
        }
        return null;
    }
    return query;
}
export function expressionStatementCheck(){
    const query : QueryFunction<types.Node,types.Node|null> = (nodes) => {
        if (nodes.type === "ExpressionStatement"){
            return nodes.expression;
        }
        return null;
    }
    return query;
}
function identifierCheck(){
    const query : QueryFunction<types.Node[],types.Identifier|null> = (nodes) => {
        for(let node of nodes){
            if(node.type === "Identifier"){
                return node as types.Identifier;
            }
        }
        return null;
    }
    return query;
}

function newExpressionCheck(){
    const q : QueryFunction<types.Node,types.Node[]|null> = (nodes : types.Node) => {
        if(nodes.type === "NewExpression"){
            let newExpression = nodes;
            return [...newExpression.arguments,newExpression.callee]
        }
        return null;
    }
}

export function checkIsType<T extends types.Node>(typestring : T["type"]) {
    const q : QueryFunction<types.Node,T|null> = (nodes) => {
        if(types.isType(nodes.type,typestring)){
            return nodes as T;
        }
        return null;
    }
    return q;
}

function contains_values(toCheck : string,values : Array<string>){
    if (values.includes(toCheck)){
        return true;
    }
    return false;
}

function unwrap_members_until_identifier(identifier : string) : QueryFunction<types.Node,types.CallExpression|null>{
    const q = (nodes : types.Node) => {
        const call = checkIsType<types.CallExpression>("CallExpression")(nodes);
        if(call){
            const member = checkIsType<types.MemberExpression>("MemberExpression")(call.callee);
            if(member){
                if(types.isIdentifier(member.object) && types.isIdentifier(member.property)){
                    return member.property.name == identifier ? call : null;
                }
                else{
                    return q(member.object);
                }
            }
        }
        return null;
    }
    return q;
}
export const no_awaits = CreateQuery(checkIsType<types.CallExpression>("CallExpression"))
    .chain((call) => call.callee)
    .chain(checkIsType<types.MemberExpression>("MemberExpression"))
    .chain(nodeContainsValues(["click","hover","goto","evaluate","fill"])).query

export const evaluate_contains_manual_event_dispatch =
ChainQuery(
    checkIsType<types.AwaitExpression>("AwaitExpression"),
    ChainQuery(
        (aexp) => aexp.argument,
        ChainQuery(
            nodeContainsValue("evaluate"),
            ChainQuery(
                checkIsType<types.CallExpression>("CallExpression"),
                ChainQuery(
                    (node) => {return [...node.arguments]},
                    ChainQuery(
                        checkNodeList(checkIsType<types.ArrowFunctionExpression>("ArrowFunctionExpression")),
                        (arrowfunc) => {
                            const b = checkIsType<types.BlockStatement>("BlockStatement")(arrowfunc.body);
                            if(b){
                                const res = checkNodeList(CreateQuery(checkIsType<types.ExpressionStatement>("ExpressionStatement")).chain((exp) => exp.expression).chain(nodeContainsValue("dispatchEvent")).query)(b.body);
                                return res != null;
                            }
                            else if (checkIsType<types.CallExpression>("CallExpression")(arrowfunc.body)){
                                const res = nodeContainsValue("dispatchEvent")(arrowfunc.body)
                                return res != null;
                            }
                            return false;
                        }
                    )
                )
            )
        )
    )
)

export const low_level_functions = nodeContainsValues(["$$","$","$eval","$$eval"]);

export const explicit_timeout = 
ChainQuery(
    checkIsType<types.CallExpression>("CallExpression"),
    ChainQuery(
        (nodes) => {return nodes.arguments},
        checkNodeList(
            ChainQuery(
                checkIsType<types.ObjectExpression>('ObjectExpression'),
                ChainQuery(
                    (nodes) => {return nodes.properties},
                    ChainQuery(
                        checkNodeList((nodes) => {
                        if((nodes as any).type === "Property"){
                            return (nodes as any).key;
                        }
                        return null;
                        }),
                        ChainQuery(
                            checkIsType<types.Identifier>('Identifier'),
                            (nodes) => {return nodes.name == "timeout" ? nodes : null;}
                        )
                    )
                )
            )
        )
    )
)

export const wait_for_timeout = 
CreateQuery(checkIsType<types.CallExpression>("CallExpression"))
.chain((call) => checkIsType<types.MemberExpression>("MemberExpression")(call.callee))
.chain((member) => checkIsType<types.Identifier>("Identifier")(member.property))
.chain((ident) => ident.name == "waitForTimeout").query;

export const wait_for_timeout_old = ChainQuery(
    (node : any) => {return node.type === "CallExpression" ? node as any:null},
    AndQuery(
        ChainQuery((nodes) => {return nodes.arguments[0]},
            ChainQuery(
                (node : any) => {return node.type === "Literal" ? node:null},
                (node) => {return typeof node.value === "number" ? (node as any) : null}
            )
        ),
        ChainQuery((node) => {return node.callee},
        ChainQuery(
            (node : any) => {return node.type === "MemberExpression" ? node as any:null},
            AndQuery(
                ChainQuery((node) => {return node.property},
                    ChainQuery(
                        (node : any) => {return node.type === "Identifier" ? node as any:null},
                        (node) => node.name === "waitFor" ? node : null
                    )
                ),
                ChainQuery(
                    (node) => {return node.object},
                    ChainQuery(
                        (node : any) => {return node.type === "Identifier" ? node as any:null},
                        (node) => node.name === "page" ? node : null
                    )
                )
            )
        )
    )
)
)


export const web_first_expects: QueryFunction<types.Node,types.Node|null> = 
ChainQuery(nodeContainsValue("expect"),
    ChainQuery(
        checkIsType<types.CallExpression>("CallExpression"),
        ChainQuery((node) => {return node.callee},
            ChainQuery(
                checkIsType<types.MemberExpression>("MemberExpression"),
                ChainQuery(
                    (node) => {return node.property},
                    ChainQuery(checkIsType<types.Identifier>("Identifier"),(nodes) => contains_values(nodes.name,["toBe"]) ? nodes : null)
                )
            )
        ),
    )
)

export const large_css_or_xpath_selector = 
ChainQuery(
    checkIsType<types.AwaitExpression>("AwaitExpression"),
    ChainQuery(
        (nodes) => nodes.argument,
        ChainQuery(
            unwrap_members_until_identifier("locator"),
            ChainQuery(
                (nodes) => {return nodes.arguments[0]},
                ChainQuery(
                    (nodes) => {if((nodes as any).type === "Literal"){return (nodes as any).value}},
                    (nodes : string) => {
                        const css = (nodes.match(/>|>>/g)||[]).length;
                        const xpath = (nodes.match(/\//g)||[]).length;
                        return (css > 0) || (xpath > 2);
                    }
                )
            )
        )
    )
)

export const get_globals = 
new Query(checkIsType<types.Program>("Program"))
.chain((program) => {
    return program.body;
})
.chain((statements) => {
    return statements.filter((statement) => statement.type === "VariableDeclaration")
    .flatMap((declaration) => 
        {
            let res : types.Identifier[] = [];
            if (declaration.kind === 'const'){return res;}
            declaration.declarations.forEach((dec) => {
                if(dec.id.type == "Identifier"){
                    res.push(dec.id);
                }
            })
            return res;
        })
}).query;
export const puppeteer_arguments_has_visible_option = new Query(checkIsType<types.CallExpression>("CallExpression"))
.chain((c) => c.arguments)
.chain((args) => {
        for(let arg of args){
            if(arg.type === "ObjectExpression"){
                return arg.properties;
            }
        }
        return null;
    }
).chain((props) => {
    for(let prop of props as any[]){
        if(prop.key.type === "Identifier" && prop.key.name === "visible"){
            return prop.value.raw && prop.value.raw === "true"
        }
    }
    return false;
}).query

export const protractor_check_element_finder_methods = new Query(checkIsType<types.MemberExpression>("MemberExpression"))
.chain(
    nodeContainsValues([
        "getText",
        "click",
        "sendKeys",
        "getTagName",
        "getCssValue",
        "getAttribute",
        "getSize",
        "getLocation",
        "isEnabled",
        "isSelected",
        "submit",
        "clear",
        "isDisplayed",
        "takeScreenshot",
        "first",
        "getWebElement"
    ])   
).query

export const then_check = new Query(checkIsType<types.MemberExpression>("MemberExpression"))
.chain((m) => m.property)
.chain(checkIsType<types.Identifier>("Identifier"))
.chain((n) => n.name == "then" || n.name == "catch" || n.name == "finally").query

export const check_fs = ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "fs" ? node : null)))))

// export const iterate_test_statements = CreateQuery(checkIsType<types.ExpressionStatement>("ExpressionStatement"))
// .chain((exp) => exp.expression)
// .chain(checkIsType<types.AssignmentExpression>("AssignmentExpression"))
// .chain((assignment) => assignment.)

export const test_before_each_check = ChainQuery((node : any) => {return node.type === "ExpressionStatement" ? node as any:null},ChainQuery((node) => {return node.expression},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "beforeEach" ? node : null)),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "test" ? node : null))))))))
export const test_after_each_check = ChainQuery((node : any) => {return node.type === "ExpressionStatement" ? node as any:null},ChainQuery((node) => {return node.expression},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "afterEach" ? node : null)),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "test" ? node : null))))))))
export const check_for_timestamp = ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "now" ? node : null)),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "Date" ? node : null))))));
export const check_expect_with_tobe = ChainQuery((node : any) => {return node.expression},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "toBe" ? node : null)),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "expect" ? node : null)))))))))
export const check_locator_array = ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => {for(let name of locator_array_function_names){if(name == node.name){return node as any}}return null;})),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => {for(let name of locator_aliases){if(name == node.name){return node as any}}return null;})),ChainQuery((node) => {return node.object},(node : any) => {return node.type === "Identifier" ? node as any:null}))))))))))
export const check_expect = ChainQuery((node : any) => {return node.expression},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},(node : any) => {return node.type === "Identifier" ? node as any:null}),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "expect" ? node : null)))))))))
export const check_locator_first = ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name === "first" ? node as any:null)),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => {for(let name of locator_aliases){if(name == node.name){return node as any}}return null;})),ChainQuery((node) => {return node.object},(node : any) => {return node.type === "Identifier" ? node as any:null}))))))))))
export const check_old_playwright_implicit_wait = 

ChainQuery(
    (node : any) => {return node.type === "CallExpression" ? node as any:null},
    AndQuery(
        ChainQuery(
            (nodes) => {return nodes.arguments[0]},
            ChainQuery(
                (node : any) => {return node.type === "ObjectExpression" ? node as any:null},
                ChainQuery(
                    (nodes) => {return nodes.properties[0]},
                    ChainQuery(
                        (node : any) => {return node.type === "Property" ? node as any:null},
                        ChainQuery(
                            (node) => {return node.key},
                            ChainQuery(
                                (node : any) => {return node.type === "Identifier" ? node as any:null},
                                (node) => node.name == "timeout" ? node : null
                            )
                        )
                    )
                )
            )
        ),
        ChainQuery((node) => {return node.callee},
            ChainQuery(
                (node : any) => {return node.type === "MemberExpression" ? node as any:null},
                ChainQuery(
                    (node) => {return node.property},
                    ChainQuery(
                        (node : any) => {return node.type === "Identifier" ? node as any:null},
                        (node) => node.name == "waitFor" ? node : null
                    )
                ),
            )
        )
    )
)

export const protractor_element_all_selector = ChainQuery((node : any) => {return node.type === "CallExpression" ? node as any:null},ChainQuery((node) => {return node.callee},ChainQuery((node : any) => {return node.type === "MemberExpression" ? node as any:null},AndQuery(ChainQuery((node) => {return node.property},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "all" ? node : null)),ChainQuery((node) => {return node.object},ChainQuery((node : any) => {return node.type === "Identifier" ? node as any:null},(node) => node.name == "element" ? node : null))))))
