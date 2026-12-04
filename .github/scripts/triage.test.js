const { test } = require('node:test');
const assert = require('node:assert');
const { parseForm, triage } = require('./triage.js');

const form = (severity, version, steps) =>
  `### Severity\n\n${severity}\n\n### Version\n\n${version}\n\n### Steps to reproduce\n\n${steps}`;

test('complete report is triaged', () => {
  const result = triage(parseForm(form('High', '1.4.2', 'Click save, nothing happens at all')));
  assert.deepStrictEqual(result.labels, ['severity: high', 'triaged']);
});

test('bad version and short steps need info', () => {
  const result = triage(parseForm(form('Low', 'latest', 'broken')));
  assert.deepStrictEqual(result.labels, ['severity: low', 'needs-info']);
  assert.strictEqual(result.problems.length, 2);
});
