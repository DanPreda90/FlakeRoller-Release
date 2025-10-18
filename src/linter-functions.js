"use strict";
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.protractor_element_all_selector = exports.check_old_playwright_implicit_wait = exports.check_locator_first = exports.check_expect = exports.check_locator_array = exports.check_expect_with_tobe = exports.check_for_timestamp = exports.test_after_each_check = exports.test_before_each_check = exports.check_fs = exports.then_check = exports.protractor_check_element_finder_methods = exports.puppeteer_arguments_has_visible_option = exports.get_globals = exports.large_css_or_xpath_selector = exports.web_first_expects = exports.wait_for_timeout_old = exports.wait_for_timeout = exports.explicit_timeout = exports.low_level_functions = exports.evaluate_contains_manual_event_dispatch = exports.no_awaits = exports.test_statement_check = exports.Query = void 0;
exports.CreateQuery = CreateQuery;
exports.convert_source_to_query_function = convert_source_to_query_function;
exports.ChainQuery = ChainQuery;
exports.AndQuery = AndQuery;
exports.nodesContainsValues = nodesContainsValues;
exports.nodesContainsValue = nodesContainsValue;
exports.nodeContainsValues = nodeContainsValues;
exports.callContainsArgumentIdentifier = callContainsArgumentIdentifier;
exports.nodeContainsValue = nodeContainsValue;
exports.awaitExpressionCheck = awaitExpressionCheck;
exports.callExpressionCheck = callExpressionCheck;
exports.checkNodeList = checkNodeList;
exports.expressionStatementCheck = expressionStatementCheck;
exports.checkIsType = checkIsType;
var babel = require("@babel/parser");
var types = require("@babel/types");
var ts = require("typescript");
function get_arrays_from_program(path) {
    var ts_compiler_options = {
        noEmit: true,
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ES2020,
        moduleResolution: ts.ModuleResolutionKind.NodeNext,
        jsx: ts.JsxEmit.React,
    };
    var program = ts.createProgram([path], ts_compiler_options);
    var checker = program.getTypeChecker();
}
var estree_specific_tokens = [
    "Literal",
    "Property",
    "MethodDefinition",
    "PropertyDefinition",
    "PrivateIdentifier",
    "ChainExpression"
];
var locator_aliases = [
    "getByAltText",
    "getByPlaceholder",
    "getByTestId",
    "getByLabel",
    "getByRole",
    "getByText",
    "getByTitle",
    "locator"
];
var locator_array_function_names = [
    "all",
    "allInnerTexts",
    "allTextContents",
    "allInnerContents",
    "selectOption",
    "elementHandles"
];
var async_page_properties = [
    "click",
    "goto",
    "fill",
    ""
];
var Query = /** @class */ (function () {
    function Query(q) {
        this.query = q;
    }
    Query.prototype.chain = function (q) {
        var _this = this;
        var q_new = function (nodes) {
            var r = _this.query(nodes);
            if (r) {
                return q(r);
            }
            return null;
        };
        return new Query(q_new);
    };
    ;
    return Query;
}());
exports.Query = Query;
function CreateQuery(initialQuery) {
    return new Query(initialQuery);
}
var q = CreateQuery(checkIsType("ExpressionStatement"))
    .chain(function (nodes) { return nodes.expression; })
    .chain(checkIsType('AwaitExpression'))
    .chain(function (node) { return node.argument; })
    .chain(checkIsType('CallExpression'))
    .chain(function (node) { return node.callee; })
    .chain(checkIsType('Identifier'))
    .chain(function (node) { return node.name == "waitFor"; });
function convert_source_to_query_function(source) {
    var ast = babel.parse(source, { plugins: ["typescript", "estree"], allowAwaitOutsideFunction: true });
    var iterate_ast = function (node) {
        var props = [];
        var keys = Object.keys(node);
        var vals = Object.values(node);
        var zipped = keys.map(function (e, i) { return [e, vals[i]]; });
        var res;
        var _loop_1 = function (key, element) {
            //console.log(key,element);
            if (key === "type") {
                if (estree_specific_tokens.includes(element)) {
                    res = function (node) { return node.type === element ? node : null; };
                }
                else {
                    res = checkIsType(element);
                }
            }
            else if (typeof element === "string") {
                if (node.type === "Literal") {
                    return { value: (ChainQuery(function (n) { return n.type === "Literal" ? node : null; }, function (n) { return n.value == node.value.toString() ? node : null; })) };
                }
                else if (types.isIdentifier(node)) {
                    return { value: (ChainQuery(res, function (n) { return n.name == node.name ? node : null; })) };
                }
            }
            else {
                props.push([key, element]);
            }
        };
        for (var _i = 0, zipped_1 = zipped; _i < zipped_1.length; _i++) {
            var _a = zipped_1[_i], key = _a[0], element = _a[1];
            var state_1 = _loop_1(key, element);
            if (typeof state_1 === "object")
                return state_1.value;
        }
        var chained = [];
        for (var _b = 0, props_1 = props; _b < props_1.length; _b++) {
            var _c = props_1[_b], key = _c[0], element = _c[1];
            if (types.isNode(element)) {
                var rest = iterate_ast(element);
                if (estree_specific_tokens.includes(node.type)) {
                    chained.push(ChainQuery(function (node) { return node.key; }, rest));
                }
                else {
                    chained.push(ChainQuery(function (node) { return node.key; }, rest));
                }
            }
            else if (element instanceof Array) {
                var _loop_2 = function (n) {
                    var rest = iterate_ast(element[n]);
                    chained.push(ChainQuery(function (nodes) { return nodes.key[n]; }, rest));
                };
                for (var n in element) {
                    _loop_2(n);
                }
            }
        }
        if (chained.length == 0) {
            return res;
        }
        if (chained.length > 1) {
            var chained_func = null;
            while (chained.length != 0) {
                if (chained_func == null) {
                    chained_func = AndQuery(chained.pop(), chained.pop());
                }
                else {
                    chained_func = AndQuery(chained_func, chained.pop());
                }
            }
            return ChainQuery(res, chained_func);
        }
        return ChainQuery(res, chained[0]);
    };
    return iterate_ast(ast.program.body[0]);
}
function look_for_val(node, val) {
    if (!node) {
        return false;
    }
    if (node.type === "Identifier") {
        if (node.name === val)
            return true;
    }
    else if (node.type === "CallExpression") {
        for (var _i = 0, _a = node.arguments; _i < _a.length; _i++) {
            var arg = _a[_i];
            if (arg.type === "Identifier") {
                if (arg.name === val)
                    return true;
            }
        }
        return look_for_val(node.callee, val);
    }
    else if (node.type === "MemberExpression") {
        if (node.object.type === "Identifier") {
            if (node.object.name === val) {
                return true;
            }
        }
        if (look_for_val(node.object, val)) {
            return true;
        }
        if (node.property.type === "Identifier") {
            if (node.property.name === val) {
                return true;
            }
        }
        return look_for_val(node.property, val);
    }
    return false;
}
function look_for_arg(node, arg) {
    if (node.type === "MemberExpression") {
        var r1 = look_for_arg(node.object, arg);
        var r2 = look_for_arg(node.property, arg);
        return r1 || r2;
    }
    else if (node.type === "CallExpression") {
        for (var _i = 0, _a = node.arguments; _i < _a.length; _i++) {
            var argument = _a[_i];
            if (argument.type === "ObjectExpression") {
                for (var _b = 0, _c = argument.properties; _b < _c.length; _b++) {
                    var prop = _c[_b];
                    if (prop.key.type === "Identifier" && prop.key.name === arg) {
                        return true;
                    }
                }
            }
            else if (argument.type === "CallExpression") {
                return look_for_arg(argument, arg);
            }
            else if (argument.type === "MemberExpression") {
                var r1 = look_for_arg(argument.object, arg);
                var r2 = look_for_arg(argument.property, arg);
                if (r1 || r2) {
                    return true;
                }
            }
            else if (argument.type === "AwaitExpression" && argument.argument.type === "CallExpression") {
                return look_for_arg(argument.argument, arg);
            }
        }
    }
}
function ChainQuery(q, q1) {
    var res = function (nodes) {
        var val = q(nodes);
        if (val) {
            return q1(val);
        }
        else {
            return null;
        }
    };
    return res;
}
function AndQuery(q1, q2) {
    var q = function (nodes) {
        return (q1(nodes) != null && q1(nodes) != false) && (q2(nodes) != null && q2(nodes) != false);
    };
    return q;
}
function nodesContainsValues(values) {
    var query = function (nodes) {
        for (var _i = 0, values_1 = values; _i < values_1.length; _i++) {
            var val = values_1[_i];
            for (var _a = 0, nodes_1 = nodes; _a < nodes_1.length; _a++) {
                var node = nodes_1[_a];
                if (look_for_val(node, val)) {
                    return node;
                }
            }
        }
        return null;
    };
    return query;
}
function nodesContainsValue(value) {
    var query = function (nodes) {
        for (var _i = 0, nodes_2 = nodes; _i < nodes_2.length; _i++) {
            var node = nodes_2[_i];
            if (look_for_val(node, value)) {
                return node;
            }
        }
        return null;
    };
    return query;
}
function nodeContainsValues(values) {
    var query = function (nodes) {
        for (var _i = 0, values_2 = values; _i < values_2.length; _i++) {
            var val = values_2[_i];
            if (look_for_val(nodes, val)) {
                return nodes;
            }
        }
        return null;
    };
    return query;
}
function callContainsArgumentIdentifier(identifier) {
    var query = function (nodes) {
        if (look_for_arg(nodes, identifier)) {
            return nodes;
        }
        return null;
    };
    return query;
}
function nodeContainsValue(value) {
    var query = function (val) {
        var res = function (nodes) {
            if (look_for_val(nodes, val)) {
                return nodes;
            }
            return null;
        };
        return res;
    };
    var q = query(value);
    return q;
}
function awaitExpressionCheck() {
    var query = function (nodes) {
        for (var _i = 0, nodes_3 = nodes; _i < nodes_3.length; _i++) {
            var node = nodes_3[_i];
            if (node.type === "AwaitExpression") {
                return node.argument;
            }
        }
        return null;
    };
    return query;
}
function callExpressionCheck() {
    var query = function (nodes) {
        if (nodes.type === "CallExpression") {
            var result = nodes;
            return nodes;
        }
        return null;
    };
    return query;
}
function checkNodeList(q) {
    var query = function (nodes) {
        for (var _i = 0, nodes_4 = nodes; _i < nodes_4.length; _i++) {
            var node = nodes_4[_i];
            var res = q(node);
            if (res) {
                return res;
            }
        }
        return null;
    };
    return query;
}
var test_statement_check = function (nodes) {
    var _a;
    var callee = nodes.callee;
    if (callee.type === "Identifier" && callee.name === "test") {
        var args = nodes.arguments;
        if (args) {
            for (var _i = 0, args_1 = args; _i < args_1.length; _i++) {
                var arg = args_1[_i];
                if (arg.type === "ArrowFunctionExpression") {
                    var params = arg.params;
                    if (((_a = params[0]) === null || _a === void 0 ? void 0 : _a.type) === "ObjectPattern") {
                        return arg.body;
                    }
                }
            }
        }
    }
    return null;
};
exports.test_statement_check = test_statement_check;
function memberExpressionCheck() {
    var query = function (nodes) {
        for (var _i = 0, nodes_5 = nodes; _i < nodes_5.length; _i++) {
            var node = nodes_5[_i];
            if (node.type === "MemberExpression") {
                return node;
            }
        }
        return null;
    };
    return query;
}
function expressionStatementCheck() {
    var query = function (nodes) {
        if (nodes.type === "ExpressionStatement") {
            return nodes.expression;
        }
        return null;
    };
    return query;
}
function identifierCheck() {
    var query = function (nodes) {
        for (var _i = 0, nodes_6 = nodes; _i < nodes_6.length; _i++) {
            var node = nodes_6[_i];
            if (node.type === "Identifier") {
                return node;
            }
        }
        return null;
    };
    return query;
}
function newExpressionCheck() {
    var q = function (nodes) {
        if (nodes.type === "NewExpression") {
            var newExpression = nodes;
            return __spreadArray(__spreadArray([], newExpression.arguments, true), [newExpression.callee], false);
        }
        return null;
    };
}
function checkIsType(typestring) {
    var q = function (nodes) {
        if (types.isType(nodes.type, typestring)) {
            return nodes;
        }
        return null;
    };
    return q;
}
function contains_values(toCheck, values) {
    if (values.includes(toCheck)) {
        return true;
    }
    return false;
}
function unwrap_members_until_identifier(identifier) {
    var q = function (nodes) {
        var call = checkIsType("CallExpression")(nodes);
        if (call) {
            var member = checkIsType("MemberExpression")(call.callee);
            if (member) {
                if (types.isIdentifier(member.object) && types.isIdentifier(member.property)) {
                    return member.property.name == identifier ? call : null;
                }
                else {
                    return q(member.object);
                }
            }
        }
        return null;
    };
    return q;
}
exports.no_awaits = CreateQuery(checkIsType("CallExpression"))
    .chain(function (call) { return call.callee; })
    .chain(checkIsType("MemberExpression"))
    .chain(nodeContainsValues(["click", "hover", "goto", "evaluate", "fill"])).query;
exports.evaluate_contains_manual_event_dispatch = ChainQuery(checkIsType("AwaitExpression"), ChainQuery(function (aexp) { return aexp.argument; }, ChainQuery(nodeContainsValue("evaluate"), ChainQuery(checkIsType("CallExpression"), ChainQuery(function (node) { return __spreadArray([], node.arguments, true); }, ChainQuery(checkNodeList(checkIsType("ArrowFunctionExpression")), function (arrowfunc) {
    var b = checkIsType("BlockStatement")(arrowfunc.body);
    if (b) {
        var res = checkNodeList(CreateQuery(checkIsType("ExpressionStatement")).chain(function (exp) { return exp.expression; }).chain(nodeContainsValue("dispatchEvent")).query)(b.body);
        return res != null;
    }
    else if (checkIsType("CallExpression")(arrowfunc.body)) {
        var res = nodeContainsValue("dispatchEvent")(arrowfunc.body);
        return res != null;
    }
    return false;
}))))));
exports.low_level_functions = nodeContainsValues(["$$", "$", "$eval", "$$eval"]);
exports.explicit_timeout = ChainQuery(checkIsType("CallExpression"), ChainQuery(function (nodes) { return nodes.arguments; }, checkNodeList(ChainQuery(checkIsType('ObjectExpression'), ChainQuery(function (nodes) { return nodes.properties; }, ChainQuery(checkNodeList(function (nodes) {
    if (nodes.type === "Property") {
        return nodes.key;
    }
    return null;
}), ChainQuery(checkIsType('Identifier'), function (nodes) { return nodes.name == "timeout" ? nodes : null; })))))));
exports.wait_for_timeout = CreateQuery(checkIsType("CallExpression"))
    .chain(function (call) { return checkIsType("MemberExpression")(call.callee); })
    .chain(function (member) { return checkIsType("Identifier")(member.property); })
    .chain(function (ident) { return ident.name == "waitForTimeout"; }).query;
exports.wait_for_timeout_old = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, AndQuery(ChainQuery(function (nodes) { return nodes.arguments[0]; }, ChainQuery(function (node) { return node.type === "Literal" ? node : null; }, function (node) { return typeof node.value === "number" ? node : null; })), ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name === "waitFor" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name === "page" ? node : null; })))))));
exports.web_first_expects = ChainQuery(nodeContainsValue("expect"), ChainQuery(checkIsType("CallExpression"), ChainQuery(function (node) { return node.callee; }, ChainQuery(checkIsType("MemberExpression"), ChainQuery(function (node) { return node.property; }, ChainQuery(checkIsType("Identifier"), function (nodes) { return contains_values(nodes.name, ["toBe"]) ? nodes : null; }))))));
exports.large_css_or_xpath_selector = ChainQuery(checkIsType("AwaitExpression"), ChainQuery(function (nodes) { return nodes.argument; }, ChainQuery(unwrap_members_until_identifier("locator"), ChainQuery(function (nodes) { return nodes.arguments[0]; }, ChainQuery(function (nodes) { if (nodes.type === "Literal") {
    return nodes.value;
} }, function (nodes) {
    var css = (nodes.match(/>|>>/g) || []).length;
    var xpath = (nodes.match(/\//g) || []).length;
    return (css > 0) || (xpath > 2);
})))));
exports.get_globals = new Query(checkIsType("Program"))
    .chain(function (program) {
    return program.body;
})
    .chain(function (statements) {
    return statements.filter(function (statement) { return statement.type === "VariableDeclaration"; })
        .flatMap(function (declaration) {
        var res = [];
        if (declaration.kind === 'const') {
            return res;
        }
        declaration.declarations.forEach(function (dec) {
            if (dec.id.type == "Identifier") {
                res.push(dec.id);
            }
        });
        return res;
    });
}).query;
exports.puppeteer_arguments_has_visible_option = new Query(checkIsType("CallExpression"))
    .chain(function (c) { return c.arguments; })
    .chain(function (args) {
    for (var _i = 0, args_2 = args; _i < args_2.length; _i++) {
        var arg = args_2[_i];
        if (arg.type === "ObjectExpression") {
            return arg.properties;
        }
    }
    return null;
}).chain(function (props) {
    for (var _i = 0, _a = props; _i < _a.length; _i++) {
        var prop = _a[_i];
        if (prop.key.type === "Identifier" && prop.key.name === "visible") {
            return prop.value.raw && prop.value.raw === "true";
        }
    }
    return false;
}).query;
exports.protractor_check_element_finder_methods = new Query(checkIsType("MemberExpression"))
    .chain(nodeContainsValues([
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
])).query;
exports.then_check = new Query(checkIsType("MemberExpression"))
    .chain(function (m) { return m.property; })
    .chain(checkIsType("Identifier"))
    .chain(function (n) { return n.name == "then" || n.name == "catch" || n.name == "finally"; }).query;
exports.check_fs = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "fs" ? node : null; })))));
// export const iterate_test_statements = CreateQuery(checkIsType<types.ExpressionStatement>("ExpressionStatement"))
// .chain((exp) => exp.expression)
// .chain(checkIsType<types.AssignmentExpression>("AssignmentExpression"))
// .chain((assignment) => assignment.)
exports.test_before_each_check = ChainQuery(function (node) { return node.type === "ExpressionStatement" ? node : null; }, ChainQuery(function (node) { return node.expression; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "beforeEach" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "test" ? node : null; }))))))));
exports.test_after_each_check = ChainQuery(function (node) { return node.type === "ExpressionStatement" ? node : null; }, ChainQuery(function (node) { return node.expression; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "afterEach" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "test" ? node : null; }))))))));
exports.check_for_timestamp = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "now" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "Date" ? node : null; }))))));
exports.check_expect_with_tobe = ChainQuery(function (node) { return node.expression; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "toBe" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "expect" ? node : null; })))))))));
exports.check_locator_array = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { for (var _i = 0, locator_array_function_names_1 = locator_array_function_names; _i < locator_array_function_names_1.length; _i++) {
    var name = locator_array_function_names_1[_i];
    if (name == node.name) {
        return node;
    }
} return null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { for (var _i = 0, locator_aliases_1 = locator_aliases; _i < locator_aliases_1.length; _i++) {
    var name = locator_aliases_1[_i];
    if (name == node.name) {
        return node;
    }
} return null; })), ChainQuery(function (node) { return node.object; }, function (node) { return node.type === "Identifier" ? node : null; }))))))))));
exports.check_expect = ChainQuery(function (node) { return node.expression; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, function (node) { return node.type === "Identifier" ? node : null; }), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "expect" ? node : null; })))))))));
exports.check_locator_first = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name === "first" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { for (var _i = 0, locator_aliases_2 = locator_aliases; _i < locator_aliases_2.length; _i++) {
    var name = locator_aliases_2[_i];
    if (name == node.name) {
        return node;
    }
} return null; })), ChainQuery(function (node) { return node.object; }, function (node) { return node.type === "Identifier" ? node : null; }))))))))));
exports.check_old_playwright_implicit_wait = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, AndQuery(ChainQuery(function (nodes) { return nodes.arguments[0]; }, ChainQuery(function (node) { return node.type === "ObjectExpression" ? node : null; }, ChainQuery(function (nodes) { return nodes.properties[0]; }, ChainQuery(function (node) { return node.type === "Property" ? node : null; }, ChainQuery(function (node) { return node.key; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "timeout" ? node : null; })))))), ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "waitFor" ? node : null; }))))));
exports.protractor_element_all_selector = ChainQuery(function (node) { return node.type === "CallExpression" ? node : null; }, ChainQuery(function (node) { return node.callee; }, ChainQuery(function (node) { return node.type === "MemberExpression" ? node : null; }, AndQuery(ChainQuery(function (node) { return node.property; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "all" ? node : null; })), ChainQuery(function (node) { return node.object; }, ChainQuery(function (node) { return node.type === "Identifier" ? node : null; }, function (node) { return node.name == "element" ? node : null; }))))));
//# sourceMappingURL=linter-functions.js.map