'use strict';

const assert = require('node:assert/strict');
const { N32Video } = require('./n32-video.js');

function fixture() {
  let screenshot;
  const context = {
    createImageData: (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: image => { screenshot = { ...image, data: image.data.slice() }; }
  };
  const canvas = { hidden: true, hasAttribute: () => false, getContext: () => context,
    ownerDocument: { createElement: () => ({ getContext: () => context }) } };
  const video = new N32Video(canvas);
  function pixel(x, y) {
    const offset = (y * screenshot.width + x) * 4;
    return [...screenshot.data.subarray(offset, offset + 4)];
  }
  function dimensions() {
    return [screenshot.width, screenshot.height];
  }
  return { video, pixel, dimensions };
}

const black = [0, 0, 0, 255];
const white = [255, 255, 255, 255];
const red = [255, 0, 0, 255];
const blue = [0, 0, 255, 255];
const green = [0, 255, 0, 255];

{
  const { video, pixel, dimensions } = fixture();
  video.banks[0][19 * 320 + 10] = 0x7fff;
  video.banks[0][20 * 320 + 9] = 0x7fff;
  video.vblank();
  assert.deepEqual(dimensions(), [640, 480], 'EPX is the reset format');
  assert.deepEqual([pixel(20, 40), pixel(21, 40), pixel(20, 41), pixel(21, 41)],
    [white, black, black, black], 'EPX corner screenshot');
  video.write(0x138, 0);
  assert.deepEqual(dimensions(), [640, 480]);
  video.vblank();
  assert.deepEqual(dimensions(), [320, 240]);
  assert.deepEqual(pixel(10, 20), black);
}

{
  const { video, pixel } = fixture();
  video.write(0x138, 0);
  video.banks[0].fill(16 << 10);
  video.write(0x194, 1);
  video.vblank();
  const low = [109, 0, 0, 255], high = [146, 0, 0, 255];
  const expected = [
    [low, high, low, high],
    [high, low, high, low],
    [low, high, low, high],
    [high, high, high, low]
  ];
  assert.deepEqual(expected.map((row, y) => row.map((_, x) => pixel(x, y))), expected,
    'RGB332 ordered dither screenshot');
  assert.equal(video.banks[0][0], 16 << 10);
  video.write(0x120, 1);
  video.write(0x124, 5);
  video.write(0x128, 0x334077);
  video.sheets[0].fill(5);
  video.vblank();
  assert.deepEqual(pixel(0, 0), [51, 64, 119, 255], 'direct indexed pixels bypass the house palette');
}

{
  const { video, pixel } = fixture();
  video.write(0x138, 0);
  video.banks[0].fill(0x7fff);
  video.write(0x140, 1);
  video.write(0x19c, 4);
  video.write(0x19c, 8);
  video.write(0x19c, 12);
  assert.equal(video.read(0x140), 4);
  video.vblank();
  assert.deepEqual(Array.from({ length: 5 }, (_, y) => pixel(50, y)), [
    white, [217, 221, 225, 255], [180, 188, 196, 255], [142, 154, 166, 255], white
  ], 'four-band transfer screenshot');
  assert.equal(video.banks[0][320], 0x7fff);
}

{
  const { video, pixel } = fixture();
  video.write(0x138, 0);
  video.write(0x120, 1);
  video.sheets[0].fill(1);
  video.sheets[0][0] = 2;
  for (const [bank, field, marker] of [[0, 0xff0000, 0xffffff], [1, 0x0000ff, 0x00ff00]]) {
    video.write(0x198, bank);
    video.write(0x124, 1);
    video.write(0x128, field);
    video.write(0x128, marker);
  }
  video.vblank();
  assert.deepEqual(pixel(0, 0), white);
  assert.deepEqual(pixel(1, 0), red);
  video.write(0x13c, 1);
  video.write(0x140, 0);
  video.write(0x144, 0x1ff);
  video.write(0x140, 0);
  video.write(0x19c, 1);
  video.write(0x19c, 13);
  assert.deepEqual(pixel(0, 0), white, 'register writes do not alter the preceding screenshot');
  video.vblank();
  assert.deepEqual([pixel(0, 0), pixel(319, 0), pixel(0, 1), pixel(0, 2)],
    [blue, green, [78, 90, 166, 255], red], 'latched scroll, palette and fog screenshot');
  assert.equal(video.sheets[0][0], 2);
  video.write(0x140, 0);
  assert.equal(video.read(0x144), 0x1ff);
  assert.equal(video.read(0x19c), 1);
}

console.log('N32 screenshot references passed for EPX, RGB332 ordered dither, fog bands and vblank line controls');
