"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAvailableInLocale = isAvailableInLocale;
exports.getAllBanchan = getAllBanchan;
exports.getBanchanBySlug = getBanchanBySlug;
exports.getBanchanByFoodType = getBanchanByFoodType;
exports.getBanchanByFoodGroup = getBanchanByFoodGroup;
exports.getFoodGroups = getFoodGroups;
exports.getFoodTypes = getFoodTypes;
exports.getFoodTypeLabel = getFoodTypeLabel;
exports.getFoodGroupLabel = getFoodGroupLabel;
exports.getImageUrl = getImageUrl;
exports.getRelatedBanchan = getRelatedBanchan;
exports.getCountByFoodType = getCountByFoodType;
exports.getCountByFoodGroup = getCountByFoodGroup;
var banchan_json_1 = __importDefault(require("../../data/generated/banchan.json"));
var food_types_json_1 = __importDefault(require("../../data/generated/food_types.json"));
var food_groups_json_1 = __importDefault(require("../../data/generated/food_groups.json"));
// Cast imported data to their respective types
var banchans = banchan_json_1.default;
var foodTypes = food_types_json_1.default;
var foodGroups = food_groups_json_1.default;
// 1. Helper to flatten the translated fields for a specific locale
function localizeBanchan(b, locale) {
    var trans = b.translations[locale] || {};
    var translations = b.translations, availableLocales = b.availableLocales, rest = __rest(b, ["translations", "availableLocales"]);
    return __assign(__assign({}, rest), { name: trans.name || '', alt_names: trans.alt_names || [], description: trans.description || '', summary: trans.summary || '', modified_recipe: trans.modified_recipe || [], yield_description: trans.yield_description || '', ingredients: trans.ingredients || [], instructions: trans.instructions || [], tips: trans.tips || [], keywords: trans.keywords || [] });
}
// Check if a banchan is published and available in the given locale
function isAvailableInLocale(item, locale, includeDrafts) {
    if (includeDrafts === void 0) { includeDrafts = false; }
    if (!item.availableLocales.includes(locale)) {
        return false;
    }
    if (includeDrafts || process.env.NODE_ENV === 'development') {
        return true;
    }
    return item.is_published === true;
}
// Get all banchan available in a specific locale, flattened
function getAllBanchan(locale, includeDrafts) {
    if (includeDrafts === void 0) { includeDrafts = false; }
    return banchans
        .filter(function (b) { return isAvailableInLocale(b, locale, includeDrafts); })
        .map(function (b) { return localizeBanchan(b, locale); });
}
// Get a specific banchan by slug
function getBanchanBySlug(slug, locale, includeDrafts) {
    if (includeDrafts === void 0) { includeDrafts = false; }
    var item = banchans.find(function (b) { return b.slug === slug && isAvailableInLocale(b, locale, includeDrafts); });
    return item ? localizeBanchan(item, locale) : undefined;
}
// Get banchan by a specific food type (e.g. UKSC-A1)
function getBanchanByFoodType(typeCode, locale, includeDrafts) {
    if (includeDrafts === void 0) { includeDrafts = false; }
    return banchans
        .filter(function (b) { return b.food_type === typeCode && isAvailableInLocale(b, locale, includeDrafts); })
        .map(function (b) { return localizeBanchan(b, locale); });
}
// Get banchan by a specific food group (e.g. UKSC-A)
function getBanchanByFoodGroup(groupCode, locale, includeDrafts) {
    if (includeDrafts === void 0) { includeDrafts = false; }
    return banchans
        .filter(function (b) { return b.food_type && b.food_type.startsWith(groupCode) && isAvailableInLocale(b, locale, includeDrafts); })
        .map(function (b) { return localizeBanchan(b, locale); });
}
// Get the list of all food groups
function getFoodGroups(locale) {
    return foodGroups.filter(function (g) { return g.translations && g.translations[locale] && g.translations[locale].description !== ""; });
}
// Get the list of all food types, optionally filtered by group
function getFoodTypes(locale, groupCode) {
    var types = foodTypes.filter(function (t) { return t.translations && t.translations[locale]; });
    if (groupCode) {
        types = types.filter(function (t) { return t.id.startsWith(groupCode); });
    }
    return types;
}
function getFoodTypeLabel(typeCode, locale) {
    var t = foodTypes.find(function (x) { return x.id === typeCode; });
    return (t === null || t === void 0 ? void 0 : t.type_name) || typeCode;
}
function getFoodGroupLabel(groupCode, locale) {
    var g = foodGroups.find(function (x) { return x.id === groupCode; });
    return (g === null || g === void 0 ? void 0 : g.group_name) || groupCode;
}
function getImageUrl(item) {
    return item.image_file ? "/images/banchan/".concat(item.image_file) : "/images/placeholder.webp";
}
function getRelatedBanchan(item, locale, limit) {
    if (limit === void 0) { limit = 3; }
    var sameType = getBanchanByFoodType(item.food_type, locale).filter(function (b) { return b.id !== item.id; });
    return sameType.slice(0, limit);
}
// Get count of available banchan for a specific food type
function getCountByFoodType(typeCode, locale, includeDrafts) {
    if (locale === void 0) { locale = 'ko'; }
    if (includeDrafts === void 0) { includeDrafts = false; }
    return getBanchanByFoodType(typeCode, locale, includeDrafts).length;
}
// Get count of available banchan for a specific food group
function getCountByFoodGroup(groupCode, locale, includeDrafts) {
    if (locale === void 0) { locale = 'ko'; }
    if (includeDrafts === void 0) { includeDrafts = false; }
    return getBanchanByFoodGroup(groupCode, locale, includeDrafts).length;
}
