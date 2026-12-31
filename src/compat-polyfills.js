/* ==========================================================================
   QuizForge 兼容版 · 旧内核 API 补齐（Chromium 92 / Edge 92 等）
   —— 只在原生缺失时定义；原生已存在时完全不改动
   —— 覆盖：structuredClone / Object.hasOwn / Array.prototype.findLast /
      findLastIndex / toSorted / toReversed / at / String.prototype.at /
      replaceAll
   ========================================================================== */
(function(){
'use strict';

var g = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
var root = (typeof globalThis !== 'undefined') ? globalThis : g;

function defineMethod(obj, name, fn){
  try{
    Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true });
  }catch(e){
    obj[name] = fn;
  }
}

/* Object.hasOwn（Chrome 93+） */
if (typeof Object.hasOwn !== 'function'){
  defineMethod(Object, 'hasOwn', function hasOwn(obj, key){
    if (obj === null || obj === undefined) throw new TypeError('Cannot convert undefined or null to object');
    return Object.prototype.hasOwnProperty.call(Object(obj), key);
  });
}

/* Array.prototype.findLast / findLastIndex（Chrome 97+） */
if (typeof Array.prototype.findLast !== 'function'){
  defineMethod(Array.prototype, 'findLast', function findLast(predicate, thisArg){
    if (typeof predicate !== 'function') throw new TypeError(predicate + ' is not a function');
    for (var i = this.length - 1; i >= 0; i--){
      if (predicate.call(thisArg, this[i], i, this)) return this[i];
    }
    return undefined;
  });
}
if (typeof Array.prototype.findLastIndex !== 'function'){
  defineMethod(Array.prototype, 'findLastIndex', function findLastIndex(predicate, thisArg){
    if (typeof predicate !== 'function') throw new TypeError(predicate + ' is not a function');
    for (var i = this.length - 1; i >= 0; i--){
      if (predicate.call(thisArg, this[i], i, this)) return i;
    }
    return -1;
  });
}

/* Array.prototype.at / String.prototype.at（Chrome 92 起有，防御性补齐） */
function toInteger(v){
  var n = Number(v);
  if (isNaN(n)) return 0;
  if (!isFinite(n)) return n;
  return n < 0 ? Math.ceil(n) : Math.floor(n);
}
if (typeof Array.prototype.at !== 'function'){
  defineMethod(Array.prototype, 'at', function at(index){
    var len = this.length >>> 0;
    var n = toInteger(index);
    if (n < 0) n += len;
    if (n < 0 || n >= len) return undefined;
    return this[n];
  });
}
if (typeof String.prototype.at !== 'function'){
  defineMethod(String.prototype, 'at', function at(index){
    var s = String(this);
    var n = toInteger(index);
    if (n < 0) n += s.length;
    if (n < 0 || n >= s.length) return undefined;
    return s.charAt(n);
  });
}

/* Array.prototype.toSorted / toReversed（Chrome 110+） */
if (typeof Array.prototype.toSorted !== 'function'){
  defineMethod(Array.prototype, 'toSorted', function toSorted(compareFn){
    if (compareFn !== undefined && typeof compareFn !== 'function') throw new TypeError('The comparison function must be either a function or undefined');
    var copy = Array.prototype.slice.call(this);
    copy.sort(compareFn);
    return copy;
  });
}
if (typeof Array.prototype.toReversed !== 'function'){
  defineMethod(Array.prototype, 'toReversed', function toReversed(){
    var out = [];
    for (var i = this.length - 1; i >= 0; i--) out.push(this[i]);
    return out;
  });
}

/* String.prototype.replaceAll（Chrome 85+，防御性补齐） */
if (typeof String.prototype.replaceAll !== 'function'){
  defineMethod(String.prototype, 'replaceAll', function replaceAll(searchValue, replaceValue){
    var s = String(this);
    if (Object.prototype.toString.call(searchValue) === '[object RegExp]'){
      if (!searchValue.global) throw new TypeError('replaceAll must be called with a global RegExp');
      return s.replace(searchValue, replaceValue);
    }
    var needle = String(searchValue);
    if (typeof replaceValue === 'function'){
      var out = '', from = 0, idx;
      while ((idx = s.indexOf(needle, from)) >= 0){
        out += s.slice(from, idx) + String(replaceValue(needle, idx, s));
        from = idx + needle.length;
        if (!needle.length) out += s.charAt(from++);
      }
      return out + s.slice(from);
    }
    return s.split(needle).join(String(replaceValue));
  });
}

/* structuredClone（Chrome 98+）：兼容版里 PDF.js / 业务代码可能使用 */
if (typeof root.structuredClone !== 'function'){
  var cloneValue = function(value, seen){
    if (value === null) return null;
    var t = typeof value;
    if (t !== 'object'){
      if (t === 'function' || t === 'symbol') throw new TypeError('value could not be cloned');
      return value;
    }
    if (seen.has(value)) return seen.get(value);
    var tag = Object.prototype.toString.call(value);
    var out, i;
    switch (tag){
      case '[object Date]': return new Date(value.getTime());
      case '[object RegExp]': return new RegExp(value.source, value.flags || '');
      case '[object ArrayBuffer]': return value.slice(0);
      case '[object DataView]':
        return new DataView(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
      case '[object Map]':
        out = new Map(); seen.set(value, out);
        value.forEach(function(v, k){ out.set(cloneValue(k, seen), cloneValue(v, seen)); });
        return out;
      case '[object Set]':
        out = new Set(); seen.set(value, out);
        value.forEach(function(v){ out.add(cloneValue(v, seen)); });
        return out;
      case '[object Error]':
        out = new value.constructor(value.message); seen.set(value, out);
        return out;
      case '[object Boolean]': return new Boolean(value.valueOf());
      case '[object Number]': return new Number(value.valueOf());
      case '[object String]': return new String(value.valueOf());
    }
    if (Array.isArray(value)){
      out = new Array(value.length); seen.set(value, out);
      for (i = 0; i < value.length; i++) out[i] = cloneValue(value[i], seen);
      return out;
    }
    if (ArrayBuffer.isView(value)){
      seen.set(value, value); /* 先占位，避免重复处理同一底层缓冲时死循环 */
      try{
        return new value.constructor(value);
      }catch(e){
        return value;
      }
    }
    out = {};
    seen.set(value, out);
    for (var k in value){
      if (Object.prototype.hasOwnProperty.call(value, k)) out[k] = cloneValue(value[k], seen);
    }
    return out;
  };
  root.structuredClone = function(value){
    return cloneValue(value, new Map());
  };
}
})();
