import assert from 'node:assert/strict';
import { ConcurrencyCap, RateLimiter } from './limits';

const rl = new RateLimiter(3, 1000);
assert.ok(rl.take('a', 0) && rl.take('a', 10) && rl.take('a', 20));
assert.equal(rl.take('a', 30), false, 'over budget is refused');
assert.ok(rl.take('b', 30), 'other keys are independent');
assert.ok(rl.take('a', 1100), 'window slides');
rl.sweep(5000);
assert.equal(rl.size, 0, 'sweep removes idle keys');

const cap = new ConcurrencyCap(2);
assert.ok(cap.acquire('x') && cap.acquire('x'));
assert.equal(cap.acquire('x'), false);
cap.release('x');
assert.ok(cap.acquire('x'));
cap.release('x'); cap.release('x');
assert.equal(cap.size, 0, 'released keys are removed');
console.log('limits ok');
