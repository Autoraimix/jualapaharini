async function sendPromptToGeminiTab(promptText) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cleanText = (s) => (s || '').trim();

  // Check if user is logged out on Gemini / Google sign-in page
  const href = location.href.toLowerCase();
  const bodySnippet = (document.body?.innerText || '').slice(0, 1200).toLowerCase();
  if (
    href.includes('accounts.google.com') ||
    (bodySnippet.includes('sign in') && !document.querySelector('[contenteditable="true"]'))
  ) {
    return {
      ok: false,
      needsLogin: true,
      error: 'Please sign in to your Google account in Gemini (gemini.google.com/u/1/app) first.',
    };
  }

  // Wait up to 15s for Gemini prompt input editor to mount
  let inputEl = null;
  for (let i = 0; i < 30; i++) {
    inputEl =
      document.querySelector('rich-textarea div.ql-editor[contenteditable="true"]') ||
      document.querySelector('div.ql-editor[contenteditable="true"]') ||
      document.querySelector('[contenteditable="true"][role="textbox"]') ||
      document.querySelector('textarea');
    if (inputEl) break;
    await sleep(500);
  }
  if (!inputEl) {
    return {
      ok: false,
      error: 'Could not locate the prompt box on Gemini Web. Make sure Gemini finished loading.',
    };
  }

  const getResponses = () => [
    ...document.querySelectorAll(
      'model-response message-content, .model-response-text, model-response .markdown, [data-message-author-role="model"]'
    ),
  ];
  const prevCount = getResponses().length;
  const prevLastText = prevCount > 0 ? cleanText(getResponses()[prevCount - 1].innerText) : '';

  // Fill input cleanly so Angular/Quill event listeners register the text and enable Send
  inputEl.focus();
  if (inputEl.tagName === 'TEXTAREA') {
    inputEl.value = promptText;
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(inputEl);
      sel.removeAllRanges();
      sel.addRange(range);
      const inserted = document.execCommand('insertText', false, promptText);
      if (!inserted || cleanText(inputEl.innerText).length < 10) {
        inputEl.innerText = promptText;
      }
    } catch {
      inputEl.innerText = promptText;
    }
    inputEl.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertText', data: promptText })
    );
  }
  await sleep(450);

  // Click Send button or press Enter
  const sendBtn =
    document.querySelector('button[aria-label*="Send" i]:not([disabled])') ||
    document.querySelector('button.send-button:not([disabled])') ||
    document.querySelector('button[mattooltip*="Send" i]:not([disabled])');

  if (sendBtn) {
    sendBtn.click();
  } else {
    inputEl.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })
    );
  }

  // Wait for Gemini response to appear and finish streaming (up to 120s)
  const deadline = Date.now() + 120000;
  let lastSeenText = '';
  let stableTicks = 0;

  while (Date.now() < deadline) {
    await sleep(800);
    const list = getResponses();
    if (list.length === 0) continue;

    const latest = list[list.length - 1];
    const currentText = cleanText(latest.innerText);
    const isNewBlock = list.length > prevCount || (currentText && currentText !== prevLastText);
    if (!isNewBlock || currentText.length < 20) continue;

    const stopBtn = document.querySelector(
      'button[aria-label*="Stop" i], button[mattooltip*="Stop" i], [data-testid="stop-button"]'
    );

    if (currentText === lastSeenText && !stopBtn) {
      stableTicks++;
      if (stableTicks >= 3) {
        return { ok: true, text: currentText };
      }
    } else {
      lastSeenText = currentText;
      stableTicks = 0;
    }
  }

  if (lastSeenText.length > 40) {
    return { ok: true, text: lastSeenText };
  }
  return { ok: false, error: 'Timed out waiting for Gemini Web response.' };
}

window.sendPromptToGeminiTab = sendPromptToGeminiTab;

async function dataUrlToFile(dataUrl, filename = 'storyteller-reference.png') {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const ext = blob.type.includes('jpeg') || blob.type.includes('jpg') ? 'jpg' : 'png';
  return new File([blob], filename.replace(/\.\w+$/, `.${ext}`), {
    type: blob.type || 'image/png',
  });
}

async function attachReferenceImageToGemini(inputEl, referenceDataUrl) {
  if (!referenceDataUrl || !inputEl) return false;
  try {
    const file = await dataUrlToFile(referenceDataUrl);

    // 1. Try pasting image directly onto Gemini rich-textarea / ql-editor via DataTransfer
    const dt = new DataTransfer();
    dt.items.add(file);
    inputEl.focus();
    const pasteEv = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: dt,
    });
    inputEl.dispatchEvent(pasteEv);
    await new Promise((r) => setTimeout(r, 1200));

    // Check if an attachment thumbnail preview mounted near the composer
    if (document.querySelector('img[src^="blob:"], .file-preview, [data-testid*="preview"]')) {
      return true;
    }

    // 2. Fallback: find hidden/mounted <input type="file"> and assign file
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) {
      const dt2 = new DataTransfer();
      dt2.items.add(file);
      fileInput.files = dt2.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 1200));
      return true;
    }
  } catch {
    // Proceed even if reference upload fails — text prompt carries complete character description
  }
  return false;
}

async function blobOrImageToDataUrl(imgEl) {
  const src = imgEl?.currentSrc || imgEl?.src || '';
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;

  try {
    const res = await fetch(src, { credentials: 'include' });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 1500 && blob.type.startsWith('image/')) {
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
      }
    }
  } catch {
    // Ignore CORS failure — background script with host_permissions will fetch src directly
  }
  return null;
}

async function generateImageInGeminiTab(promptText, referenceDataUrl = null) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cleanText = (s) => (s || '').trim();

  const href = location.href.toLowerCase();
  const bodySnippet = (document.body?.innerText || '').slice(0, 1200).toLowerCase();
  if (
    href.includes('accounts.google.com') ||
    (bodySnippet.includes('sign in') && !document.querySelector('[contenteditable="true"]'))
  ) {
    return {
      ok: false,
      needsLogin: true,
      error: 'Please sign in to your Google account in Gemini (gemini.google.com/app) first.',
    };
  }

  let inputEl = null;
  for (let i = 0; i < 30; i++) {
    inputEl =
      document.querySelector('rich-textarea div.ql-editor[contenteditable="true"]') ||
      document.querySelector('div.ql-editor[contenteditable="true"]') ||
      document.querySelector('[contenteditable="true"][role="textbox"]') ||
      document.querySelector('textarea');
    if (inputEl) break;
    await sleep(500);
  }
  if (!inputEl) {
    return {
      ok: false,
      error: 'Could not locate the prompt box on Gemini Web.',
    };
  }

  const getModelResponses = () => [
    ...document.querySelectorAll('model-response, [data-message-author-role="model"]'),
  ];
  const getLargeImages = () =>
    [...document.querySelectorAll('model-response img, [data-message-author-role="model"] img')].filter(
      (img) => {
        const w = img.naturalWidth || img.width || 0;
        const h = img.naturalHeight || img.height || 0;
        const src = String(img.src || '');
        return w >= 220 && h >= 220 && !src.includes('avatar') && !src.includes('profile');
      }
    );

  const prevResponseCount = getModelResponses().length;
  const prevImageSrcs = new Set(getLargeImages().map((img) => img.currentSrc || img.src));

  if (referenceDataUrl) {
    await attachReferenceImageToGemini(inputEl, referenceDataUrl);
  }

  inputEl.focus();
  if (inputEl.tagName === 'TEXTAREA') {
    inputEl.value = promptText;
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(inputEl);
      sel.removeAllRanges();
      sel.addRange(range);
      const inserted = document.execCommand('insertText', false, promptText);
      if (!inserted || cleanText(inputEl.innerText).length < 10) {
        inputEl.innerText = promptText;
      }
    } catch {
      inputEl.innerText = promptText;
    }
    inputEl.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertText', data: promptText })
    );
  }
  await sleep(500);

  const sendBtn =
    document.querySelector('button[aria-label*="Send" i]:not([disabled])') ||
    document.querySelector('button.send-button:not([disabled])') ||
    document.querySelector('button[mattooltip*="Send" i]:not([disabled])');

  if (sendBtn) {
    sendBtn.click();
  } else {
    inputEl.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })
    );
  }

  // Wait up to 120s for a new generated image to render & stabilize
  const deadline = Date.now() + 120000;
  let textStableTicks = 0;
  let lastSeenText = '';

  while (Date.now() < deadline) {
    await sleep(1000);
    const stopBtn = document.querySelector(
      'button[aria-label*="Stop" i], button[mattooltip*="Stop" i], [data-testid="stop-button"]'
    );

    const freshImgs = getLargeImages().filter((img) => {
      const src = img.currentSrc || img.src || '';
      return src && !prevImageSrcs.has(src) && img.complete && img.naturalWidth >= 256;
    });

    if (freshImgs.length > 0 && !stopBtn) {
      // Allow high-res URL swap / fade-in 1.2s to settle
      await sleep(1200);
      const targetImg = freshImgs[freshImgs.length - 1];
      const imageUrl = targetImg.currentSrc || targetImg.src || '';
      const dataUrl = await blobOrImageToDataUrl(targetImg);
      return {
        ok: true,
        imageUrl,
        dataUrl,
      };
    }

    const responses = getModelResponses();
    if (responses.length > prevResponseCount && !stopBtn) {
      const latestText = cleanText(responses[responses.length - 1].innerText);
      if (latestText && latestText === lastSeenText) {
        textStableTicks++;
        if (textStableTicks >= 5 && freshImgs.length === 0) {
          return {
            ok: false,
            error: `Gemini answered with text instead of an image: "${latestText.slice(0, 140)}"`,
          };
        }
      } else {
        lastSeenText = latestText;
        textStableTicks = 0;
      }
    }
  }

  return { ok: false, error: 'Timed out waiting for Gemini Web image generation.' };
}

window.generateImageInGeminiTab = generateImageInGeminiTab;
