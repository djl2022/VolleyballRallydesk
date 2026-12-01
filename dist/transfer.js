(() => {
  'use strict';

  const t = (zh, en) => globalThis.RDI18n?.text(zh, en) ?? zh;
  const prefix = 'RD1.';
  const partPrefix = 'RD1.P.';
  const partWidth = 2800;
  const maxParts = 512;
  const maxBytes = 8 * 1024 * 1024;
  const maxCodeLength = prefix.length + 4 * Math.ceil(maxBytes / 3);
  const tooLarge = () => new RangeError(t('这份记录过长，请分享单局或使用 JSON 文件。', 'This match is too large for text transfer. Share one set or use a JSON file.'));
  const incomplete = () => new Error(t('比赛码不完整或已损坏。请重新复制整条消息，或请对方使用「分段发送」。', 'The code is incomplete or damaged. Copy the entire message again, or ask the sender to use “Split into messages”.'));

  function base64url(bytes) {
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 8192) {
      chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    }
    return btoa(chunks.join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function encodeJson(json) {
    const blob = new Blob([json]);
    if (blob.size > maxBytes) throw tooLarge();
    if (!globalThis.CompressionStream || !blob.stream) return json;
    const stream = blob.stream().pipeThrough(new CompressionStream('gzip'));
    const data = new Uint8Array(await new Response(stream).arrayBuffer());
    return data.length <= maxBytes ? prefix + base64url(data) : json;
  }

  function encode(state) {
    return encodeJson(JSON.stringify(state));
  }

  // CRC-32 identifies the complete code and detects typos in each ASCII part.
  function checksum(text) {
    let crc = -1;
    for (let i = 0; i < text.length; i++) {
      crc ^= text.charCodeAt(i);
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return ((~crc) >>> 0).toString(16).padStart(8, '0');
  }

  function split(code) {
    if (!code.startsWith(prefix) || code.startsWith(partPrefix)) throw incomplete();
    const payload = code.slice(prefix.length);
    const total = Math.ceil(payload.length / partWidth);
    if (total > maxParts) throw tooLarge();
    if (total < 2) return [code];
    const id = checksum(payload) + '-' + payload.length;
    return Array.from({length: total}, (_, index) => {
      const part = payload.slice(index * partWidth, (index + 1) * partWidth);
      return partPrefix + id + '.' + (index + 1) + '/' + total + '.' + checksum(part) + '.' + part;
    });
  }

  function collectParts(text, previous) {
    if (text.length > maxCodeLength) throw tooLarge();
    const input = text.replace(/\s+/g, '');
    const parts = new Map(previous?.parts);
    let id = previous?.id, total = previous?.total, pos = 0;
    // Stage all incoming parts together. A damaged or unrelated paste leaves the previous parts intact.
    while (pos < input.length) {
      if (!input.startsWith(partPrefix, pos)) throw incomplete();
      const start = pos + partPrefix.length;
      const next = input.indexOf(partPrefix, start);
      pos = next < 0 ? input.length : next;
      if (pos - start > partWidth + 64) throw incomplete();
      const match = /^([a-f0-9]{8})-([1-9]\d{0,6})\.([1-9]\d{0,2})\/([1-9]\d{0,2})\.([a-f0-9]{8})\.([A-Za-z0-9_-]+)$/.exec(input.slice(start, pos));
      if (!match) throw incomplete();
      const [, wholeCrc, length, ordinal, count, partCrc, part] = match;
      const index = Number(ordinal), n = Number(count), size = Number(length);
      if (n < 2 || n > maxParts || index > n || n !== Math.ceil(size / partWidth) ||
          part.length !== (index === n ? size - (n - 1) * partWidth : partWidth) ||
          checksum(part) !== partCrc) throw incomplete();
      const incomingId = wholeCrc + '-' + length;
      if (id && id !== incomingId) {
        throw new Error(t('这些分段来自不同的比赛码。请粘贴同一份分享中的分段，或清空已收分段重新开始。', 'These parts belong to different match codes. Paste parts from the same share, or clear the collected parts to start again.'));
      }
      if (parts.has(index) && parts.get(index) !== part) throw incomplete();
      id = incomingId;
      total = n;
      parts.set(index, part);
    }
    return {id, total, parts};
  }

  function progress({parts, total}) {
    const missing = [];
    for (let n = 1; n <= total && missing.length < 5; n++) {
      if (!parts.has(n)) missing.push(n);
    }
    const more = total - parts.size > missing.length ? '…' : '';
    return t('已收到 ' + parts.size + '/' + total + ' 段，还缺第 ' + missing.join('、') + more + ' 段。',
      'Received ' + parts.size + ' of ' + total + ' parts. Still needed: ' + missing.join(', ') + more + '.');
  }

  function assembled({id, parts, total}) {
    const data = Array.from({length: total}, (_, i) => parts.get(i + 1)).join('');
    if (id !== checksum(data) + '-' + data.length) throw incomplete();
    return prefix + data;
  }

  async function unpack(payload) {
    if (!globalThis.DecompressionStream) {
      throw new Error(t('此浏览器无法解压比赛码。请对方在分享窗口选择「使用 JSON 原文」，再把原文粘贴到这里。', 'This browser cannot unpack a match code. Ask the sender to select “Use raw JSON” and paste that text here.'));
    }
    const encoded = payload.replace(/\s+/g, '');
    if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) throw incomplete();
    try {
      const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const decoder = new TextDecoder('utf-8', {fatal: true});
      const chunks = [];
      let total = 0;
      try {
        for (;;) {
          const {done, value} = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            throw tooLarge();
          }
          chunks.push(decoder.decode(value, {stream: true}));
        }
        chunks.push(decoder.decode());
        return chunks.join('');
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      if (error instanceof RangeError) throw error;
      throw incomplete();
    }
  }

  async function decode(text) {
    if (text.length > maxCodeLength) throw tooLarge();
    let json = text.trim();
    if (json.startsWith(partPrefix)) {
      const batch = collectParts(json);
      if (batch.parts.size < batch.total) throw new Error(progress(batch));
      json = assembled(batch);
    }
    if (json.startsWith(prefix)) {
      json = await unpack(json.slice(prefix.length));
    } else if (json.startsWith('{')) {
      if (new Blob([json]).size > maxBytes) throw tooLarge();
      if (!json.endsWith('}')) throw incomplete();
    } else {
      throw new Error(t('请粘贴完整的 RallyDesk 比赛码或备份 JSON 原文。', 'Paste a complete RallyDesk match code or the text of a JSON backup.'));
    }
    return VB.parse(json);
  }

  function backupBlob(state, format) {
    const json = JSON.stringify(state, null, 2);
    if (format === 'txt') return new Blob([json, '\n'], {type: 'text/plain;charset=utf-8'});
    if (format === 'json') return new Blob([json], {type: 'application/json'});
    throw new TypeError('Unknown backup format');
  }

  async function readBackupFile(file) {
    const invalidFile = () => new Error(t('请选择 RallyDesk 的 TXT 或 JSON 比赛备份。', 'Choose a RallyDesk TXT or JSON match backup.'));
    if (file.size > maxBytes) {
      // Android pickers sometimes expose every file type. Avoid buffering an unrelated large media file.
      const start = (await file.slice(0, 4096).text()).trimStart();
      if (start && !start.startsWith('{') && !start.startsWith(prefix) && !prefix.startsWith(start)) throw invalidFile();
      if (start.startsWith(prefix) && file.size > maxCodeLength + 3) throw tooLarge();
    }
    const bytes = await file.arrayBuffer();
    let text;
    try {
      text = new TextDecoder('utf-8', {fatal: true}).decode(bytes).trim();
    } catch {
      throw new Error(t('无法读取文字，请使用 UTF-8 编码的 TXT 或 JSON 比赛备份。', 'Use a UTF-8 TXT or JSON match backup.'));
    }
    if (text.startsWith('{')) return VB.parse(text);
    if (text.startsWith(prefix)) return decode(text);
    throw invalidFile();
  }

  function transferDialog(title, hint, fieldLabel) {
    if (document.querySelector('.rd-transfer[open]')) return null;
    const modal = document.createElement('dialog');
    modal.className = 'rd-transfer';
    modal.setAttribute('aria-labelledby', 'rd-transfer-title');
    modal.innerHTML = `<div class="dialog-head"><h2 id="rd-transfer-title"></h2><button type="button" data-close>×</button></div>
      <p class="rd-transfer-hint"></p>
      <label class="rd-transfer-label"><span></span><textarea rows="4" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>
      <div class="rd-transfer-actions"></div><p class="rd-transfer-status" role="status" aria-live="polite"></p>`;
    modal.querySelector('h2').textContent = title;
    modal.querySelector('.rd-transfer-hint').textContent = hint;
    modal.querySelector('label span').textContent = fieldLabel;
    const close = modal.querySelector('[data-close]');
    close.setAttribute('aria-label', t('关闭', 'Close'));
    close.onclick = () => modal.close();
    modal.addEventListener('close', () => modal.remove(), {once: true});
    document.body.append(modal);
    return {modal, field: modal.querySelector('textarea'), actions: modal.querySelector('.rd-transfer-actions'), status: modal.querySelector('[role=status]')};
  }

  function button(actions, label, primary, onClick) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = primary ? 'btn primary' : 'btn';
    el.textContent = label;
    el.onclick = onClick;
    actions.append(el);
    return el;
  }

  function openPaste({onImport, title, submitLabel}) {
    const view = transferDialog(title ?? t('粘贴比赛码', 'Paste a match code'),
      t('在下方长按粘贴比赛码或备份 JSON 原文。分段消息可以逐条添加，也可以一起粘贴。', 'Press and hold to paste a match code or the text of a JSON backup. If it arrived in parts, add them one by one or paste them together.'),
      t('比赛码或 JSON 原文', 'Match code or JSON text'));
    if (!view) return;
    const {modal, field, actions, status} = view;
    field.placeholder = t('在此粘贴…', 'Paste here…');
    field.autofocus = true;
    const defaultLabel = submitLabel ?? t('读取比赛', 'Read match');
    let collected;
    const submit = button(actions, defaultLabel, true, async () => {
      submit.disabled = true;
      reset.disabled = true;
      field.readOnly = true;
      status.textContent = t('正在读取…', 'Reading…');
      let state;
      try {
        let text = field.value.trim();
        if (text.startsWith(partPrefix)) {
          const batch = collectParts(text, collected);
          if (batch.parts.size < batch.total) {
            collected = batch;
            field.value = '';
            field.readOnly = false;
            reset.hidden = false;
            reset.disabled = false;
            status.textContent = progress(batch);
            field.focus();
            return;
          }
          text = assembled(batch);
        } else if (collected) {
          throw new Error(t('正在接收分段。请继续粘贴剩余分段，或先清空已收分段再导入整条比赛码。', 'Parts are already collected. Paste the remaining parts, or clear them before importing a whole code.'));
        }
        state = await decode(text);
      } catch (error) {
        field.readOnly = false;
        reset.disabled = false;
        submit.disabled = !field.value.trim();
        status.textContent = error.message;
        return;
      }
      if (!modal.open) return;
      modal.close();
      onImport(state);
    });
    submit.disabled = true;
    const reset = button(actions, t('清空已收分段', 'Clear collected parts'), false, () => {
      collected = undefined;
      field.value = '';
      field.readOnly = false;
      submit.disabled = true;
      submit.textContent = defaultLabel;
      status.textContent = '';
      reset.hidden = true;
      field.focus();
    });
    reset.hidden = true;
    field.oninput = () => {
      submit.disabled = !field.value.trim();
      submit.textContent = field.value.trimStart().startsWith(partPrefix) ? t('添加分段', 'Add parts') : defaultLabel;
      status.textContent = collected ? progress(collected) : '';
    };
    modal.showModal();
  }

  async function openShare(state, {title} = {}) {
    const view = transferDialog(title ?? t('分享比赛码', 'Share a match code'),
      t('把完整比赛码发给队友。对方打开 RallyDesk，在「数据管理」中粘贴即可读取。', 'Send the entire code to your teammate. They can paste it into Match data in RallyDesk.'),
      t('发送给队友的文本', 'Text to send'));
    if (!view) return;
    const {modal, field, actions, status} = view;
    field.readOnly = true;
    status.textContent = t('正在生成比赛码…', 'Preparing the match code…');
    modal.showModal();
    let code, rawJson;
    try {
      rawJson = JSON.stringify(state);
      code = await encodeJson(rawJson);
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    if (!modal.open) return;
    const canSplit = code.startsWith(prefix) && code.length > 3000 && code.length - prefix.length <= partWidth * maxParts;
    function setText(value) {
      field.value = value;
      status.textContent = value.length.toLocaleString() + t(' 个字符。', ' characters.');
      if (value === code && canSplit) {
        status.textContent += t(' 可选择「分段发送」，每段发一条聊天消息。', ' Use “Split into messages” to send one part per chat message.');
      } else if (value.length > 4000) {
        status.textContent += t(' 如果聊天软件截断了消息，请按局分享，或改用备份文件。', ' If the chat cuts off the message, share one set at a time or use a backup file.');
      }
    }
    setText(code);
    const copyLabel = t('复制文本', 'Copy text');
    const copy = button(actions, copyLabel, true, async () => {
      try {
        await navigator.clipboard.writeText(field.value);
      } catch {
        field.focus();
        field.select();
        field.setSelectionRange(0, field.value.length);
        let copied = false;
        try { copied = document.execCommand('copy'); } catch { /* Manual copy is available below. */ }
        if (!copied) {
          status.textContent = t('已选中全部文本。请长按文本并选择「复制」。', 'All text is selected. Press and hold it, then choose Copy.');
          return;
        }
      }
      status.textContent = t('已复制，可以粘贴到聊天里。', 'Copied. Paste it into your chat.');
    });
    if (typeof navigator.share === 'function') {
      button(actions, t('系统分享', 'Share…'), false, async () => {
        try {
          await navigator.share({text: field.value});
        } catch (error) {
          if (error.name !== 'AbortError') status.textContent = t('系统分享不可用，请复制文本发送。', 'Sharing is unavailable. Copy the text into your chat.');
        }
      });
    }
    if (code.startsWith(prefix)) {
      const rawLabel = t('使用 JSON 原文', 'Use raw JSON');
      let exitSplit, splitButton;
      if (canSplit) {
        const splitLabel = t('分段发送', 'Split into messages');
        const controls = document.createElement('div');
        controls.className = 'rd-transfer-parts';
        controls.hidden = true;
        actions.before(controls);
        const select = document.createElement('select');
        select.setAttribute('aria-label', t('选择分段', 'Select a part'));
        controls.append(select);
        const next = button(controls, t('下一段', 'Next part'), false, () => {
          select.selectedIndex++;
          showPart();
        });
        let segments;
        function showPart() {
          field.value = segments[select.selectedIndex];
          next.disabled = select.selectedIndex === segments.length - 1;
          status.textContent = t('每段单独发一条消息，对方可按任意顺序粘贴。', 'Send each part in its own message. Your teammate can paste them in any order.');
        }
        select.onchange = showPart;
        exitSplit = () => {
          controls.hidden = true;
          splitButton.textContent = splitLabel;
          copy.textContent = copyLabel;
        };
        splitButton = button(actions, splitLabel, false, () => {
          if (!controls.hidden) {
            exitSplit();
            setText(code);
            return;
          }
          if (!segments) {
            segments = split(code);
            segments.forEach((_, i) => select.add(new Option(t('第 ' + (i + 1) + ' / ' + segments.length + ' 段', 'Part ' + (i + 1) + ' of ' + segments.length), String(i + 1))));
          }
          controls.hidden = false;
          select.selectedIndex = 0;
          splitButton.textContent = t('显示整条比赛码', 'Show whole code');
          copy.textContent = t('复制本段', 'Copy this part');
          showPart();
        });
      }
      const toggle = button(actions, rawLabel, false, () => {
        const showRaw = field.value !== rawJson;
        if (splitButton) {
          exitSplit();
          splitButton.hidden = showRaw;
        }
        setText(showRaw ? rawJson : code);
        toggle.textContent = showRaw ? t('使用压缩比赛码', 'Use compact code') : rawLabel;
      });
    }
  }

  globalThis.RDTransfer = Object.freeze({encode, decode, split, backupBlob, readBackupFile, openShare, openPaste});
})();
