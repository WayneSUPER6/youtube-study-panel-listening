'use strict';
const assert = require('node:assert/strict');
const { parseSubtitleFile, parseGlossary, termKey } = require('../study-core.js');

const imported = parseSubtitleFile('\uFEFF' + [
  'WEBVTT', '', 'NOTE a comment', '00:00.100 --> 00:00.900', 'ignored', '',
  'STYLE', '::cue { color: white; }', '', 'REGION', 'id:1', '',
  'cue-1', '00:01.100 --> 00:04.125 align:start', '<v Host><i>A &amp; B</i> use one',
  'data<br>center. 2 &lt; 3.</v>', '', 'cue-2', '00:01.100 --> 00:01.500', '<00:01.210>Yes.', '',
  '3', '01:00:00.030 --> 01:00:00.080', 'GPU&#115;.'
].join('\r\n'));
assert.deepEqual(imported, [
  { start: 1.1, end: 4.125, text: 'A & B use one data center. 2 < 3.' },
  { start: 1.1, end: 1.5, text: 'Yes.' },
  { start: 3600.03, end: 3600.08, text: 'GPUs.' }
]);
for (const bad of ['no timestamps', 'WEBVTT\n\nNOTE only', '00:00:03,000 --> 00:00:01,000\nText',
  '00:00:60,000 --> 00:01:04,000\nX', '00:00.000 --> 00:01.000\nValid\n\ninvalid tail']) {
  assert.throws(() => parseSubtitleFile(bad));
}
assert.equal(termKey(' “Data   Center” '), 'data center');
assert.equal(termKey('GPT-4o,'), 'gpt-4o');
assert.equal(termKey('H100s.'), 'h100s');
assert.equal(termKey('C++'), 'c++');
assert.equal(termKey('重播'), '');
assert.equal(parseGlossary('CapEx = 资本支出\n\nData center = 数据中心').get('data center'), '数据中心');
assert.throws(() => parseGlossary('throughput = 吞吐量\nTHROUGHPUT = 重复'));
assert.throws(() => parseGlossary('data center'));
assert.equal(parseGlossary('').size, 0, 'a user can remove a glossary entry or clear the table');
console.log('PASS subtitle import boundaries, metadata, UTF-8, overlaps, malformed files and editable tech terms');
