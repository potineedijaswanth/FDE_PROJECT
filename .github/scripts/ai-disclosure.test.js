const test = require('node:test');
const assert = require('node:assert/strict');
const { checkDisclosure } = require('./ai-disclosure.js');

const filled = `## IMPL-09: AI summary
Zoho: FD1-T9 · Story: LA-05 · Requirements: R5
What: Adds the summary.
Tests: 4 added, all passing
AI-assisted: yes
Tool: Claude Code
Model: claude-opus-5-5
Spec task: tasks.md#IMPL-09
Human changes:
- Rewrote the word-cap logic
- Fixed the proxy target
Reviewer: A. Reviewer`;

const template = `AI-assisted: yes
Tool:
Model: <model that drafted the change>
Spec task: tasks.md#<IMPL-ID>
Human changes: <what the developer changed or fixed>`;

test('a filled-in AI-assisted PR passes and gets the label', () => {
  assert.deepEqual(checkDisclosure(filled, []), { aiAssisted: true, addLabel: true, errors: [] });
});

test('an already-labelled PR does not need the label again', () => {
  assert.equal(checkDisclosure(filled, ['ai-assisted']).addLabel, false);
});

test('the unfilled template fails on every required field', () => {
  const { errors } = checkDisclosure(template);
  assert.equal(errors.length, 4);
  for (const name of ['Tool', 'Model', 'Spec task', 'Human changes']) {
    assert.ok(errors.some((e) => e.includes(`"${name}:"`)), name);
  }
});

test('a PR with no declaration fails', () => {
  assert.match(checkDisclosure('Just a description').errors[0], /AI-assisted: yes/);
});

test('a non-AI PR passes without the other fields', () => {
  assert.deepEqual(checkDisclosure('AI-assisted: no'), {
    aiAssisted: false,
    addLabel: false,
    errors: [],
  });
});

test('the label on a PR that says no is a contradiction', () => {
  assert.match(checkDisclosure('AI-assisted: no', ['ai-assisted']).errors[0], /says "AI-assisted: no"/);
});

test('an AI co-author trailer overrides "no"', () => {
  const commits = ['fix\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'];
  const result = checkDisclosure('AI-assisted: no', [], commits);
  assert.equal(result.aiAssisted, true);
  assert.ok(result.errors.some((e) => e.includes('Co-Authored-By')));
});

test('a spec task must point at an IMPL task', () => {
  const body = filled.replace('tasks.md#IMPL-09', 'the AI summary task');
  assert.match(checkDisclosure(body).errors[0], /tasks\.md#IMPL-<number>/);
});

test('bold markdown labels and HTML comments are handled', () => {
  const body = filled
    .replace('Tool:', '**Tool:**')
    .replace('AI-assisted: yes', 'AI-assisted: yes <!-- yes or no -->');
  assert.deepEqual(checkDisclosure(body, ['ai-assisted']).errors, []);
});
