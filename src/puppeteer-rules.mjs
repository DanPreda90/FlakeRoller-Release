import { create } from "domain"
import { puppeteer_arguments_has_visible_option } from "./linter-functions.js"
function arg_contains_selector(selector_list,arg_list){
    for(let arg of arg_list){
        if(arg.type === "Literal" && typeof arg.value === "string"){
            return selector_list.includes(arg.value);
        }
    }
    return false;
}
export const puppeteer_rules = {
    "p-no-actions-on-page" : {
        create(context){
            return {
                "MemberExpression[object.name=page]" : function(node){
                    if(node.property.name && node.property.name === "click"){
                        context.report({
                            node:node,
                            message : "Use locators for test actions rather than page object"
                        })
                    }
                },
                "MemberExpression[property.name=click]" : function(node){
                    if(node.object.type === "MemberExpression"){
                        if(node.object.property.name && node.object.property.name !== "locator"){
                            context.report({
                                node:node,
                                message : "Use locators for test actions rather than page object"
                            })
                        }
                    }
                },
                "CallExpression[callee.property.name=hover]" : function(node){
                    if(node.callee.object.name && node.callee.object.name !== "locator"){
                        context.report({
                            node:node,
                            message : "Use locators for test actions rather than page object"
                        })
                    }
                    
                },
                "CallExpression[callee.property.name=goto]" : function(node){
                    if(node.callee.object.name && node.callee.object.name !== "locator"){
                        context.report({
                            node:node,
                            message : "Use locators for test actions rather than page object"
                        })
                    }
                    
                }
            }
        }
    },
    "p-bad-explicit-wait" : {
        create(context){
            return{
                "CallExpression[callee.property.name=waitForSelector]" : function(node){
                    if(!puppeteer_arguments_has_visible_option(node)){
                        context.report({
                            node : node,
                            message : "Wait for selector should include visible option, as it does not for the selected element to be fully visible if not"
                        });
                    }
                },
                "CallExpression[callee.property.name=waitForXPath]" : function(node){
                    context.report({
                        node : node,
                        message : "Wait for selector should include visible option, as it does not for the selected element to be fully visible if not"
                    });
                }
            }
        }
    },
    "p-selector-not-awaited" : {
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
                    if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    }
                },
                "CallExpression[callee.property.name=$$]" : function(node){
                    if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    }
                },
                "CallExpression[callee.property.name=$eval]" : function(node){
                    if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    }
                },
                "CallExpression[callee.property.name=$$eval]" : function(node){
                    if(!arg_contains_selector(awaited_selectors,node.arguments)){
                        context.report({
                            node: node,
                            message : "Don't use low-level Playwright functions"
                        })
                    }
                },
                
            }
        }
    },
    "p-bad-network-wait" : {
        create(context){
            return {
                "Identifier[name=waitForNavigation]" : function(node){
                    context.report({
                        node: node,
                        message : "Don't use waitForNaviation, use waitForURL"
                    })
                },
                "CallExpression[callee.property.name=waitForLoadState]" : function(node){
                    const arg = node.arguments[0];
                    if(arg && arg.type === "Literal" && arg.value === "networkidle"){
                        context.report({
                            node:node,
                            message : "Dont use waitForLoadState with networkidle arg, use waitForURL"
                        })
                    }
                }
            }
        }
    }
}