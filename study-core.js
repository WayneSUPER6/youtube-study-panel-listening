(function (root) {
  'use strict';
  // Pure pagination: preserve every character, with optional native token timings.
  function paginateCue(cue, fits, segments = []) {
    const tokens = String(cue.text || '').match(/\S+\s*/gu) || [];
    const units = [];
    for (const token of tokens) {
      if (fits(token.trim())) units.push(token);
      else units.push(...Array.from(token));
    }
    const pages = [];
    let part = '';
    for (const unit of units) {
      if (part && !fits((part + unit).trim())) {
        pages.push(part);
        part = '';
      }
      part += unit;
    }
    if (part) pages.push(part);
    const full = units.join('');
    const anchors = [];
    let offset = 0;
    for (const segment of segments) {
      if (segment.start < cue.start || segment.start >= cue.end) continue;
      const text = String(segment.text || '').trim();
      const at = text ? full.indexOf(text, offset) : -1;
      if (at < 0) continue;
      anchors.push({ offset: at, time: segment.start });
      offset = at + text.length;
    }
    offset = 0;
    const starts = pages.map((page, index) => {
      const boundary = offset + (page.length - page.trimStart().length);
      offset += page.length;
      const anchor = anchors.find(item => item.offset === boundary);
      return index === 0 ? cue.start : anchor ? anchor.time
        : cue.start + (cue.end - cue.start) * boundary / Math.max(1, full.length);
    });
    // Native anchors are used only when they keep the complete timeline ordered.
    if (starts.some((time, index) => index && time <= starts[index - 1])) {
      offset = 0;
      pages.forEach((page, index) => {
        starts[index] = cue.start + (cue.end - cue.start) * offset / full.length;
        offset += page.length;
      });
    }
    return pages.map((text, index) => ({ text: text.trim(), start: starts[index],
      end: index + 1 < pages.length ? starts[index + 1] : cue.end }));
  }

  function createAiClient(fetchImpl, timeoutMs = 10000) {
    const pending = new Map();
    function cancel(scope) {
      for (const [key, item] of pending) {
        if (!scope || item.scope === scope) {
          item.controller.abort();
          pending.delete(key);
        }
      }
    }
    function request(config, messages, maxTokens, scope = 'lookup') {
      const url = new URL(config.baseUrl);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
        return Promise.reject(new Error('接口地址必须为不含凭据、查询参数的 HTTPS 地址'));
      }
      const key = JSON.stringify([scope, config.baseUrl, config.model, config.apiKey, messages, maxTokens]);
      if (pending.has(key)) return pending.get(key).promise;
      const controller = new AbortController();
      const item = { scope, controller };
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
      item.promise = (async () => {
        try {
          const response = await fetchImpl(`${config.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
            method: 'POST', signal: controller.signal,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
            body: JSON.stringify({ model: config.model, messages, temperature: 0.3, max_tokens: maxTokens })
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload = await response.json();
          const text = payload?.choices?.[0]?.message?.content;
          if (typeof text !== 'string' || !text.trim()) throw new Error('AI 返回为空');
          return text.trim();
        } catch (error) {
          if (timedOut) throw new Error('AI 请求超时，请重试');
          throw error;
        } finally {
          clearTimeout(timer);
          if (pending.get(key) === item) pending.delete(key);
        }
      })();
      pending.set(key, item);
      return item.promise;
    }
    return { request, cancel };
  }
  // The imported cue boundaries belong to the author of the file.
  function parseSubtitleFile(source) {
    const blocks = String(source).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split(/\n[ \t]*\n+/);
    const cues = [];
    const timestamp = /^(?:(\d{2,}):)?(\d{2}):([0-5]\d)[.,](\d{3})$/;
    const seconds = (value) => {
      const match = timestamp.exec(value);
      if (!match || Number(match[2]) >= 60) return NaN;
      return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
    };
    const entities = { amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', apos: "'", lrm: '', rlm: '' };
    for (const [index, block] of blocks.entries()) {
      const lines = block.trim().split('\n');
      if (/^(?:WEBVTT(?:\s|$)|NOTE(?:\s|$)|STYLE$|REGION$)/.test(lines[0])) continue;
      const timingIndex = lines[0].includes('-->') ? 0 : 1;
      const timing = (lines[timingIndex] || '').match(/^\s*(\S+)\s+-->\s+(\S+)(?:[ \t].*)?$/);
      const start = timing ? seconds(timing[1]) : NaN;
      const end = timing ? seconds(timing[2]) : NaN;
      if (!(end > start)) throw new Error('第 ' + (index + 1) + ' 个字幕块的时间码无效');
      const text = lines.slice(timingIndex + 1).join(' ')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<\/?(?:b|i|u|c|v|ruby|rt|lang|font)(?=[. >])[^>]*>|<(?:\d+:)?\d{2}:\d{2}[.,]\d{3}>/gi, '')
        .replace(/&(amp|lt|gt|nbsp|quot|apos|lrm|rlm|#\d+|#x[\da-f]+);/gi, (entity, key) => {
          key = key.toLowerCase();
          if (key[0] !== '#') return entities[key];
          const code = key[1] === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
          return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
        }).replace(/\s+/g, ' ').trim();
      if (text) cues.push({ start, end, text });
    }
    if (!cues.length) throw new Error('文件中没有带时间码的字幕');
    return cues.sort((left, right) => left.start - right.start);
  }

  const defaultGlossary = [
    ['CapEx', '资本性支出，例如建设数据中心或采购服务器的支出'],
    ['data center', '数据中心，集中部署服务器、存储和网络设备的设施'],
    ['hyperscaler', '超大规模云服务商'],
    ['foundry', '半导体语境中指晶圆代工厂。在金属加工语境中指铸造厂'],
    ['chip foundry', '芯片代工厂，为芯片设计公司制造晶圆'],
    ['wafer', '晶圆，用于制造芯片的半导体圆片'],
    ['inference', '机器学习中指用训练好的模型进行推理或预测。一般语境中指推断'],
    ['transformer', '在大模型语境中指基于注意力机制的神经网络架构。在电力语境中指变压器'],
    ['throughput', '吞吐量，单位时间内系统可以完成的工作量'],
    ['bandwidth', '带宽。在计算或网络语境中通常指单位时间内可传输的数据量'],
    ['supply chain', '供应链，从零部件、制造到交付的一系列环节'],
    ['large language model', '大语言模型'],
    ['training run', '一次模型训练过程'],
    ['edge computing', '边缘计算，在靠近数据来源的设备或节点上处理数据'],
    ['memory bandwidth', '内存带宽，单位时间内内存和处理器之间可传输的数据量'],
    ['power grid', '电网，输送和分配电力的网络']
  ];

  function termKey(text) {
    const value = String(text || '').trim().replace(/[’‘]/g, "'").replace(/[‐‑–]/g, '-')
      .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9+#]+$/g, '').replace(/\s+/g, ' ').toLowerCase();
    return /[a-z]/.test(value) && /^[a-z0-9][a-z0-9 .'+#/-]*$/.test(value) ? value : '';
  }

  function parseGlossary(text) {
    const map = new Map();
    for (const [index, line] of String(text).split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      const split = line.indexOf('=');
      const term = split < 0 ? '' : termKey(line.slice(0, split));
      const meaning = line.slice(split + 1).trim();
      if (!term || !meaning || map.has(term)) throw new Error('请检查术语表第 ' + (index + 1) + ' 行，每行填写一个不重复的「英文 = 释义」');
      map.set(term, meaning);
    }
    return map;
  }

  const api = { paginateCue, createAiClient, parseSubtitleFile, defaultGlossary, termKey, parseGlossary };
  root.YouTubeStudyCore = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
