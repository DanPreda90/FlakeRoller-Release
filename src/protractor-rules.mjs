import {protractor_check_element_finder_methods,protractor_element_all_selector,then_check} from "./linter-functions.js"
export const protractor_rules = {
    "protractor-element-finder-not-awaited" : {
        create(context)
        {
            const element_selectors = [];
            return {
                VariableDeclaration : function(node) {
                    for(let declaration of node.declarations){
                        if(declaration){
                            if(declaration.init !== null && protractor_element_all_selector(declaration.init) && declaration.id.type === "Identifier"){
                                element_selectors.push(declaration.id.name);
                            }
                        }
                    }
                },
                "CallExpression > MemberExpression" : function(node){
                    const member = node;
                    for(let element_selector of element_selectors){
                        if(member.object.name && element_selector === member.object.name){
                            if(member.property.name && member.property.name !== "then"){
                                context.report({
                                    node:node,
                                    message:"Protractor ElementFinder is not awaited"
                                })
                            }
                        }
                    }
                },
                CallExpression : function(node){
                    if(node.parent.type !== "MemberExpression"){
                        if(protractor_check_element_finder_methods(node.callee) && !then_check(node.callee)){                           
                            context.report({
                                node:node,
                                message:"Protractor ElementFinder is not awaited"
                            })
                        }
                    }
                }
            }
        }
    },
}