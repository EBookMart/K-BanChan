"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var banchan_v2_1 = require("./src/lib/banchan-v2");
console.log("getAllBanchan('ko') length:", (0, banchan_v2_1.getAllBanchan)('ko', true).length);
console.log("getAllBanchan('en') length:", (0, banchan_v2_1.getAllBanchan)('en', true).length);
var gyeran = (0, banchan_v2_1.getBanchanBySlug)('gyeran-mari-01', 'ko', true);
console.log("getBanchanBySlug('gyeran-mari-01', 'ko'):", gyeran ? gyeran.name : 'Not Found');
var groups = (0, banchan_v2_1.getFoodGroups)('ko');
console.log("getFoodGroups('ko') length:", groups.length);
var typesC = (0, banchan_v2_1.getFoodTypes)('ko', 'C');
console.log("getFoodTypes('ko', 'C'):", typesC.map(function (t) { return t.id; }).join(', '));
var types = (0, banchan_v2_1.getFoodTypes)('ko');
console.log("getCountByFoodType():");
types.forEach(function (t) {
    console.log("  ".concat(t.id, ": ").concat((0, banchan_v2_1.getCountByFoodType)(t.id, 'ko', true)));
});
