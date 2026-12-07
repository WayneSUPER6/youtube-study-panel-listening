'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

const listeners = new Map();
const requests = [];
const staleUrl = 'https://www.youtube.com/api/timedtext?v=video-one&lang=en&expire=old';
const freshUrl = 'https://www.youtube.com/api/timedtext?v=video-one&lang=en&expire=fresh';
const captionBody = JSON.stringify({
  events: [{ tStartMs: 1000, dDurationMs: 1000, segs: [{ utf8: 'Fresh caption.' }] }]
});

function addListener(type, listener) {
  const handlers = listeners.get(type) || [];
  handlers.push(listener);
  listeners.set(type, handlers);
}

class CustomEvent {
  constructor(type, options) {
    this.type = type;
    this.detail = options && options.detail;
  }
}

const player = {
  getPlayerResponse() {
    return {
      videoDetails: { videoId: 'video-one', title: 'Bridge smoke test' },
      captions: {
        playerCaptionsTracklistRenderer: {
          captionTracks: [{
            baseUrl: freshUrl,
            languageCode: 'en',
            name: { simpleText: 'English' },
            kind: '',
            vssId: '.en'
          }]
        }
      }
    };
  }
};

global.location = {
  origin: 'https://www.youtube.com',
  pathname: '/watch',
  search: '?v=video-one'
};
global.CustomEvent = CustomEvent;
global.document = {
  title: 'Bridge smoke test - YouTube',
  querySelector(selector) { return selector === '#movie_player' ? player : null; },
  addEventListener: addListener,
  dispatchEvent(event) {
    for (const listener of listeners.get(event.type) || []) listener(event);
  }
};
global.performance = { getEntriesByType() { return []; } };
global.PerformanceObserver = class PerformanceObserver {
  constructor() {}
  observe() {}
};

async function nativeFetch(url, options) {
  requests.push({ url: String(url), options });
  const isFresh = String(url).includes('expire=fresh');
  const body = isFresh ? captionBody : '';
  return {
    url: String(url),
    ok: true,
    status: 200,
    async text() { return body; },
    clone() { return { text: async () => body }; }
  };
}

global.window = {
  fetch: nativeFetch,
  ytInitialPlayerResponse: null
};

require(path.join(__dirname, '..', 'page-bridge.js'));

let sequence = 0;
function requestCaption(url, kind = '', vssId = '.en') {
  const requestId = 'request-' + ++sequence;
  const result = new Promise((resolve) => document.addEventListener('youtube-study-caption-response', event => {
    const response = JSON.parse(event.detail);
    if (response.requestId === requestId) resolve(response);
  }));
  document.dispatchEvent(new CustomEvent('youtube-study-caption-request', {
    detail: JSON.stringify({ requestId, url, videoId: 'video-one', languageCode: 'en', kind, vssId })
  }));
  return result;
}

(async () => {
  // The page may already have loaded a different track for the same video.
  const alternatives = [freshUrl.replace('lang=en', 'lang=de&tlang=en'), freshUrl + '&kind=asr',
    freshUrl + '&tlang=fr', freshUrl + '&name=commentary', freshUrl.replace('video-one', 'other-video')];
  for (const url of alternatives) await window.fetch(url);
  await new Promise(resolve => setImmediate(resolve));
  requests.length = 0;
  const response = await requestCaption(staleUrl + '&fmt=json3');
  assert.equal(response.ok, true, 'caption request succeeds');
  assert.equal(response.body, captionBody, 'fresh player URL supplies caption body');
  assert.ok(requests[0].url.includes('expire=fresh'), 'fresh URL is tried before stale URL');
  assert.ok(requests[0].url.includes('fmt=json3'), 'requested caption format is preserved');
  assert.equal(requests[0].options.cache, 'no-store', 'direct fallback bypasses stale HTTP cache');
  assert.ok(!alternatives.some(url => requests.some(item => item.url === url)), 'other origins, targets, names and kinds are excluded');
  const unavailable = await requestCaption(staleUrl + '&kind=asr&name=unavailable', 'asr', 'a.en');
  assert.equal(unavailable.ok, false, 'a missing named ASR track cannot use a cached manual or different named track');
  console.log('CAPTION BRIDGE SMOKE TEST PASSED');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
