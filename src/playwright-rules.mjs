import {no_awaits, web_first_expects,large_css_or_xpath_selector, wait_for_timeout,wait_for_timeout_old,get_globals,test_statement_check, CreateQuery, checkIsType, check_for_timestamp, check_expect_with_tobe, check_locator_array, check_locator_first, check_fs, check_old_playwright_implicit_wait} from "./linter-functions.js"
import {traverse} from "@babel/types"

const global_filter = (st,global) => {
    const res = CreateQuery(checkIsType("ExpressionStatement"))
    .chain((node) => node.expression)
    .chain(checkIsType("AssignmentExpression"))
    .chain((node) => node.left)
    .chain(checkIsType("Identifier")).query(st);
    if(res && res.name === global.name){
        return false
    }
    return true;
}

function arg_contains_selector(selector_list,arg_list){
    for(let arg of arg_list){
        if(arg.type === "Literal" && typeof arg.value === "string"){
            return selector_list.includes(arg.value);
        }
    }
    return false;
}

export const playwright_rules = {
    "pw-no-await" : {
        meta : {
            fixable : "code"
        },
        create(context)
        {
            return {
                CallExpression : function(node){
                    if(node.parent.type !== "AwaitExpression" && no_awaits(node)){
                        context.report({
                            node: node,
                            message : "No await on Playwright function",
                            fix(fixer){
                                return fixer.insertTextBefore(node,"await ")
                            }
                        })
                    }
                }
            }
        }
    },
    "pw-web-first-expects" : {
        create(context)
        {
            return {
                ExpressionStatement : function(node) {
                    if(web_first_expects(node.expression)){
                        context.report({
                            node: node,
                            message : "Use Playwrights web-first assertions instead"
                        }) 
                    }
                }
            }
        }
    },
    "pw-low-level-functions" : {
        create(context)
        {
            let awaited_selectors = [];
            return {
                "CallExpression[callee.property.name=waitForSelector]" : function(node){
                    for(let arg of node.arguments){
                        if(arg.type === "Literal" && typeof arg.value === "string"){
                            awaited_selectors.push(arg.value);
                        }
                    }
                },
                "CallExpression[callee.property.name=$]" : function(node){
                    //if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    //}
                },
                "CallExpression[callee.property.name=$$]" : function(node){
                    //if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    //}
                },
                "CallExpression[callee.property.name=$eval]" : function(node){
                    //if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    //}
                },
                "CallExpression[callee.property.name=$$eval]" : function(node){
                    //if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                   //}
                },
                "Identifier[name=waitForNavigation]" : function(node){
                    context.report({
                        node: node,
                        message : "Don't use low-level Playwright functions"
                    })
                },
                "CallExpression[callee.property.name=waitForLoadState]" : function(node){
                    const arg = node.arguments[0];
                    if(arg && arg.type === "Literal" && arg.value === "networkidle"){
                        context.report({
                            node:node,
                            message : "Dont use waitForLoadState with networkidle arg"
                        })
                    }
                }
            }
        }
    },
    "pw-css-selector-tied-to-layout" : {
        create(context)
        {
            return {
                ExpressionStatement : function(node) {
                    if(large_css_or_xpath_selector(node.expression)){
                        context.report({
                            node: node,
                            message : "use of xpath or css selector"
                        })
                    }
                },
                CallExpression : function(node){
                    // for(let arg of node.arguments){
                    //     if(arg.type === "Literal" && typeof arg.value === "string"){
                    //         const css = (arg.value.match(/>|>>/g)||[]).length;
                    //         const xpath = (arg.value.match(/\//g)||[]).length;
                    //         if((css > 0) || (xpath > 2)){
                    //             context.report({
                    //                 node: arg,
                    //                 message : "use of xpath or css selector"
                    //             })
                    //         };
                    //     }
                    // }
                }
            }
        }
    },
    "pw-wait-for-timeout" : {
        create(context){
            return {
                ExpressionStatement :function(node) {
                    if(wait_for_timeout(node.expression) || wait_for_timeout_old(node.expression) || check_old_playwright_implicit_wait(node.expression)){
                        context.report({
                            node: node,
                            message : "Do not use DING timeouts, use waitFor on the element you want to await"
                        })
                    }
                },
                AwaitExpression : function(node) {
                    if(wait_for_timeout(node.argument) || wait_for_timeout_old(node.argument) || check_old_playwright_implicit_wait(node.argument)){
                        context.report({
                            node: node,
                            message : "Do not use implicit timeouts, use waitFor on the element you want to await"
                        })
                    }
                }
            }
        }
    },
    "no-globals" : {
        create(context){
            let globals = []
            return {
                Program : function(node){
                    globals = get_globals(node);
                },
                "CallExpression[callee.property.name=\"beforeEach\"]" : function(node){
                    const func = node.arguments.filter((arg) => arg.type === "ArrowFunctionExpression")[0];
                    if(!func){return;}
                    const body = func.body?.body;
                    if(body){
                        body.forEach((st) => {
                            globals = globals.filter((global) => global_filter(st,global))
                        })
                    }
                },
                "CallExpression[callee.property.name=\"afterEach\"]" : function(node){
                    const func = node.arguments.filter((arg) => arg.type === "ArrowFunctionExpression")[0];
                    if(!func){return;}
                    const body = func.body?.body;
                    if(body){
                        body.forEach((st) => {
                            globals = globals.filter((global) => global_filter(st,global))
                        })
                    }
                },
                CallExpression : function(node){
                    const res = test_statement_check(node);
                    if(res){
                        const statements = res.type === "BlockStatement" ? res.body : [res];
                        statements.forEach((st) => {
                            globals.forEach((global) => {
                                traverse(st, (node) => {
                                    if (node.type == "Identifier" && node.name === global.name){
                                        context.report({
                                            node: node,
                                            message : "USE OF GLOLALLL"
                                        });
                                    }
                                })
                            })
                        })
                    }
                    else if(node.callee.type === "Identifier"){
                        const id = node.callee.name;
                        globals.forEach((global) => {
                            if(id === global.name){
                                context.report({
                                    node: node,
                                    message : "USE OF GLOLALLL"
                                });
                            }
                        })
                    }
                }
            }
        }
    },
    "no-fs" : {
        create(context){
            return {
                CallExpression : function(node){
                    if(check_fs(node)){
                        context.report({
                            node:node,
                            message:"Do not read or write files in UI tests."
                        })
                    }
                }
            }
        }
    },
    "timestamp-strict-comparison" : {
        create(context){
            let timestamps = [];
            return {
                VariableDeclaration : function(node){
                    node.declarations.forEach((declaration) => {
                        if(declaration.init && check_for_timestamp(declaration.init) && declaration.id.type === "Identifier"){
                            timestamps.push(declaration.id);
                        }
                    })
                },
                ExpressionStatement : function(node) {
                    if(check_expect_with_tobe(node)){
                        const right_side_args = node.expression.arguments;
                        const left_side_args = node.expression.callee.object.arguments;
                        const args = [...right_side_args,...left_side_args]
                        for(let arg of args){
                            if(check_for_timestamp(arg)){
                                context.report({
                                    node: node,
                                    message : "strict comparision of timestamp value, use non-strict comparision"
                                });
                            }
                            else if(arg.type === "Identifier"){
                                timestamps.forEach((ts) => {
                                    if(ts.name === arg.name){
                                        context.report({
                                            node: node,
                                            message : "strict comparision of timestamp value, use non-strict comparision"
                                        });
                                    }
                                })
                            }
                        }
                    }
                }
            }
        }
    }
}
