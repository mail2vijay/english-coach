'use strict';
// Used when the app is opened from a website, for example on a phone.
// There is no server.py there, so the browser asks Google itself and keeps the key.

const KEY_STORE = 'englishCoachKey';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
// Keep the same order as MODELS and DEEP_MODELS in server.py.
const PHONE_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-helium', 'gemini-3.8-flash'];
const PHONE_DEEP_MODELS = ['gemini-helium', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const HOSTED = typeof location !== 'undefined' && !['localhost', '127.0.0.1'].includes(location.hostname);

function readReply(data) {
  const text = (data.steps || [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content || [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('')
    .trim()
    .replace(/^```(json)?|```$/g, '');
  const reply = JSON.parse(text);
  if (!reply || typeof reply !== 'object') throw new Error('not an object');
  return reply;
}

async function askGemini(key, { system, prompt, schema, deep }, fetcher = fetch) {
  let problem = 'The AI did not answer. Please try again.';
  for (const model of deep ? PHONE_DEEP_MODELS : PHONE_MODELS) {
    let response;
    try {
      // Google does not allow the Api-Revision header from a web page.
      response = await fetcher(GEMINI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          model,
          system_instruction: system,
          input: prompt,
          store: false,
          generation_config: { thinking_level: 'low' },
          response_format: { type: 'text', mime_type: 'application/json', schema },
        }),
        signal: AbortSignal.timeout(deep ? 90000 : 30000),
      });
    } catch (error) {
      if (error.name !== 'TimeoutError') throw new Error('I cannot reach Google. Check your internet.');
      problem = 'The AI is very slow now. Please try again.';
      continue;
    }
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      try {
        return readReply(data);
      } catch {
        problem = 'I could not read the AI answer. Please try again.';
        continue;
      }
    }
    const detail = data.error?.message || '';
    if (response.status === 401 || response.status === 403 || detail.includes('API key')) {
      throw new Error('Google did not accept your API key. A new key needs about one minute to start. Wait, then try again.');
    }
    problem = response.status === 429
      ? 'You reached the free limit. Wait one minute. If it still fails, today\'s limit is finished.'
      : `Google AI error ${response.status}. ${detail}`.trim();
  }
  throw new Error(problem);
}

// Answers the same requests that server.py answers on the laptop.
async function phoneApi(path, body) {
  if (path === '/api/key') localStorage.setItem(KEY_STORE, body.key.trim());
  const key = localStorage.getItem(KEY_STORE);
  if (path !== '/api/ai') return { hasKey: Boolean(key) };
  if (!key) throw new Error('Add your free Gemini key in Settings first.');
  return { reply: await askGemini(key, body) };
}

// Chrome's password manager can keep the key and give it to your other devices,
// so it is never written into the website's files.
const canRememberKey = () => Boolean(window.PasswordCredential);

async function rememberKey(key) {
  if (!canRememberKey()) return;
  await navigator.credentials.store(new window.PasswordCredential({ id: 'Gemini API key', password: key.trim() }));
}

// mediation 'optional' is quiet when possible; 'required' always shows the chooser.
async function recallKey(mediation) {
  if (!canRememberKey()) return false;
  const saved = await navigator.credentials.get({ password: true, mediation });
  if (!saved?.password) return false;
  localStorage.setItem(KEY_STORE, saved.password);
  return true;
}

// The learner's own PDF stays in this browser's database. It is never uploaded.
function bookStore(mode, work) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('englishCoachBook', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('files');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const change = db.transaction('files', mode);
      const request = work(change.objectStore('files'));
      change.oncomplete = () => { db.close(); resolve(request.result); };
      change.onabort = () => { db.close(); reject(change.error); };
    };
  });
}

const loadBook = () => bookStore('readonly', (files) => files.get('book'));
const removeBook = () => bookStore('readwrite', (files) => files.delete('book'));

async function saveBook(file) {
  if (!(await file.slice(0, 1024).text()).includes('%PDF-')) throw new Error('This is not a PDF file. Choose a PDF.');
  // Always stored as a PDF, so the browser never opens it as a web page.
  const book = new Blob([file], { type: 'application/pdf' });
  try {
    await bookStore('readwrite', (files) => files.put(book, 'book'));
  } catch {
    throw new Error('I could not save the book. This device may not have enough free space.');
  }
  // Asks the browser not to delete the book when space is low.
  navigator.storage?.persist?.().catch(() => {});
  return book;
}

if (typeof module !== 'undefined') module.exports = { askGemini, PHONE_MODELS };
