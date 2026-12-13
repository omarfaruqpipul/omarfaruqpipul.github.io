/** Test the actual geometry contract: repeatability, connected topology, safe
 * projection bounds, and finite pulse positions under rotation/pointer extremes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createConstellation,
  projectConstellation,
  projectPulse,
} from '../src/lib/constellation.mjs';
const config = { rotationPeriod: 42, driftAmplitude: 9, pointerStrength: 0.22 };

test('static/client geometry is deterministic and both network sizes are connected', () => {
  for (const count of [28, 48]) {
    const graph = createConstellation(count);
    assert.deepEqual(graph, createConstellation(count));
    assert.equal(graph.nodes.length, count);
    const seen = new Set([0]);
    for (let i = 0; i < count; i++)
      for (const { a, b } of graph.edges) {
        assert.ok(a >= 0 && b < count && a !== b);
        if (seen.has(a) || seen.has(b)) {
          seen.add(a);
          seen.add(b);
        }
      }
    assert.equal(seen.size, count);
    assert.equal(new Set(graph.edges.map(({ a, b }) => `${a}:${b}`)).size, graph.edges.length);
  }
});

test('projected nodes and pulses stay finite and inside the art at extreme pointer positions', () => {
  for (const count of [28, 48]) {
    const graph = createConstellation(count);
    for (let time = 0; time < 126; time += 1.5)
      for (const pointer of [-1, 0, 1]) {
        const points = projectConstellation(graph.nodes, time, config, pointer, -pointer);
        for (const point of points) {
          assert.ok(point.x > 25 && point.x < 615 && point.y > 25 && point.y < 435);
          assert.ok(point.depth >= 0 && point.depth <= 1 && point.radius > 0);
        }
        for (let i = 0; i < 8; i++) {
          const pulse = projectPulse(points, graph.edges, i, time, 3.6);
          assert.ok(Object.values(pulse).every(Number.isFinite));
          assert.ok(pulse.opacity >= 0 && pulse.opacity <= 1);
        }
      }
  }
});

test('time and pointer change the projected depth and positions', () => {
  const { nodes } = createConstellation(48);
  const initial = projectConstellation(nodes, 0, config);
  assert.notDeepEqual(initial, projectConstellation(nodes, 3, config));
  assert.notDeepEqual(initial, projectConstellation(nodes, 0, config, 0.8, -0.6));
});
