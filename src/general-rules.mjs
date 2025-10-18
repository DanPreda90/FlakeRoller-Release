import { check_locator_array, check_locator_first } from "./linter-functions.js";

const html_element_names = [
    "a",                             
    "abbr",
    "address",
    "area",
    "article",
    "aside",
    "audio",
    "b",
    "base",
    "bdi",
    "bdo",
    "blockquote",
    "body",
    "br",
    "button",
    "canvas",
    "caption",
    "cite",
    "code",
    "col",
    "colgroup",
    "command",
    "datalist",
    "dd",
    "del",
    "details",
    "dfn",
    "div",
    "dl",
    "dt",
    "em",
    "embed",
    "fieldset",
    "figcaption",
    "figure",
    "footer",
    "form",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "head",
    "header",
    "hgroup",
    "hr",
    "html",
    "i",
    "iframe",
    "img",
    "input",
    "ins",
    "kbd",
    "keygen",
    "label",
    "legend",
    "li",
    "link",
    "map",
    "mark",
    "menu",
    "meta",
    "meter",
    "nav",
    "noscript",
    "object",
    "ol",
    "optgroup",
    "option",
    "output",
    "p",
    "param",
    "pre",
    "progress",
    "q",
    "rp",
    "rt",
    "ruby",
    "s",
    "samp",
    "script",
    "section",
    "select",
    "small",
    "source",
    "span",
    "strong",
    "style",
    "sub",
    "summary",
    "sup",
    "table",
    "tbody",
    "td",
    "textarea",
    "tfoot",
    "th",
    "thead",
    "time",
    "title",
    "tr",
    "track",
    "u",
    "ul",
    "var",
    "video",
    "wbr",
    ".",
    "["
]


export const general_rules = {
    "general-no-implicit-waits" : {
        create(context){
            return {
                "CallExpression[callee.name]" : function(node) {
                    if(node.callee.name === "wait" || node.callee.name === "sleep" || node.callee.name === "sleepFor" || node.callee.name === "delay"){
                        context.report({
                            node: node,
                            message : "Do not use implicit timeouts"
                        })
                    }
                }
            }
        }
    },
    "general-no-indexing-unordered-collections" : {
        create(context){
            let arrays = [];
            let firsts = [];
            return{
                VariableDeclaration : function(node){
                    node.declarations.forEach((declaration) => {
                        if(declaration.init){
                            const dec = declaration.init.type === "AwaitExpression" ? declaration.init.argument : declaration.init;
                            if(dec && check_locator_array(dec) && declaration.id.type === "Identifier"){
                                arrays.push(declaration.id);
                            }
                            else if(dec && check_locator_first(dec) && declaration.id.type === "Identifier"){
                                firsts.push(declaration.id);
                            }
                        }
                    })
                },
                MemberExpression : function(node){
                    if(node.object.type === "Identifier"){
                        if(arrays.filter((arr) => arr.name === node.object.name).length !== 0){
                            if(node.computed && node.property.type === "Literal" && typeof node.property.value === "number"){
                                context.report({
                                    node:node,
                                    message:"gamer"
                                })
                            }
                        }
                    }
                }
            }
        }
    },
    "general-css-selector-tied-to-layout" : {
        create(context){
            return {
                "CallExpression" : function(node){
                    for(let arg of node.arguments){
                        if(arg.type === "Literal" && typeof arg.value === "string"){
                            for(let ele of html_element_names){
                                if(arg.value.startsWith(ele) && (arg.value.match(/>|>>/g)||[]).length > 0){
                                    context.report({
                                        node : arg,
                                        message : "Don't use CSS selectors that are tied to page layout"
                                    })
                                }
                            }
                        }
                    }
                }
            }
        }
    }    
}
