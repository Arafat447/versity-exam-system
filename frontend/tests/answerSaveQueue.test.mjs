import test from 'node:test';
import assert from 'node:assert/strict';
import { AnswerSaveQueue } from '../src/utils/answerSaveQueue.ts';

const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

test('submission waits for a delayed final written answer', async () => {
  const gate = deferred();
  const events = [];
  const queue = new AnswerSaveQueue(async () => { await gate.promise; events.push('saved'); });
  queue.enqueue(1, { written_answer: 'Final paragraph' });
  const submission = queue.flush().then(() => events.push('submitted'));
  await Promise.resolve();
  assert.deepEqual(events, []);
  gate.resolve(); await submission;
  assert.deepEqual(events, ['saved', 'submitted']);
});

test('newer answers cannot be overtaken by an older in-flight save', async () => {
  const gate = deferred(); const writes = [];
  const queue = new AnswerSaveQueue(async (_id, answer) => {
    if (answer.selected_option_id === 1) await gate.promise;
    writes.push(answer.selected_option_id);
  });
  queue.enqueue(8, { selected_option_id: 1 });
  await Promise.resolve();
  queue.enqueue(8, { selected_option_id: 2 });
  queue.enqueue(8, { selected_option_id: 3 });
  gate.resolve(); await queue.flush();
  assert.equal(writes.at(-1), 3);
  assert.equal(queue.status, 'saved');
});

test('failed saves block submission and can be retried without losing the answer', async () => {
  let offline = true; let saved;
  const queue = new AnswerSaveQueue(async (_id, answer) => {
    if (offline) throw new Error('offline'); saved = answer.written_answer;
  });
  await queue.enqueue(3, { written_answer: 'Keep my answer' });
  assert.equal(queue.status, 'error');
  await assert.rejects(queue.flush(), /Unsaved answers/);
  offline = false; await queue.flush();
  assert.equal(saved, 'Keep my answer');
  assert.equal(queue.status, 'saved');
});

test('one successful question does not hide another failed save', async () => {
  const queue = new AnswerSaveQueue(async id => { if (id === 1) throw new Error('failed'); });
  await queue.enqueue(1, { written_answer: 'A' });
  await queue.enqueue(2, { written_answer: 'B' });
  assert.equal(queue.status, 'error');
  await assert.rejects(queue.flush());
});
