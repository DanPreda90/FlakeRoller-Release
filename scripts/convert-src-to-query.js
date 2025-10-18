"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.convert_source_to_query_function_string = convert_source_to_query_function_string;
var babel = require("@babel/parser");
var types = require("@babel/types");
function convert_source_to_query_function_string(source) {
    var ast = babel.parse(source, { plugins: ["typescript", "estree"], allowAwaitOutsideFunction: true });
    var iterate_ast = function (node) {
        var props = [];
        var keys = Object.keys(node);
        var vals = Object.values(node);
        var zipped = keys.map(function (e, i) { return [e, vals[i]]; });
        var res = "";
        for (var _i = 0, zipped_1 = zipped; _i < zipped_1.length; _i++) {
            var _a = zipped_1[_i], key = _a[0], element = _a[1];
            //console.log(key,element);
            if (key === "type") {
                res = "(node : any) => {return node.type === \"".concat(element, "\" ? node as any:null}");
            }
            else if (typeof element === "string") {
                if (node.type === "Literal") {
                    return ("ChainQuery((node : any) => {return node.type === \"Literal\" ? node:null},(node) => {return node.value == \"".concat(node.value.toString(), "\" ? (node as any) : null})"));
                }
                else if (node.type === "Identifier") {
                    return ("ChainQuery(".concat(res, ",(node) => node.name == \"").concat(node.name, "\" ? node : null)"));
                }
            }
            else {
                props.push([key, element]);
            }
        }
        var chained = [];
        for (var _b = 0, props_1 = props; _b < props_1.length; _b++) {
            var _c = props_1[_b], key = _c[0], element = _c[1];
            if (types.isNode(element)) {
                var rest = iterate_ast(element);
                chained.push("ChainQuery((node) => {return node.".concat(key, "},").concat(rest, ")"));
            }
            else if (element instanceof Array) {
                for (var n in element) {
                    var rest = iterate_ast(element[n]);
                    chained.push("ChainQuery((nodes) => {return nodes.".concat(key, "[").concat(n, "]},").concat(rest, ")"));
                }
            }
        }
        if (chained.length == 0) {
            return res;
        }
        if (chained.length > 1) {
            var chained_str = "";
            while (chained.length) {
                if (chained_str == "") {
                    chained_str = "AndQuery(".concat(chained.pop(), ",").concat(chained.pop(), ")");
                }
                else {
                    chained_str = "AndQuery(".concat(chained_str, ",").concat(chained.pop(), ")");
                }
            }
            return "ChainQuery(".concat(res, ",").concat(chained_str, ")");
        }
        return "ChainQuery(".concat(res, ",").concat(chained[0], ")");
    };
    return iterate_ast(ast.program.body[0]);
}
console.log(convert_source_to_query_function_string(process.argv[2]));
