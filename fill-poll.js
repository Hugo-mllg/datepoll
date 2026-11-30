// Opens WhatsApp's own "Create poll" dialog and fills it. Never presses Send.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(find, errorMessage, timeoutMs = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const el = find();
    if (el) return el;
    await sleep(50);
  }
  throw new Error(errorMessage);
}

// Lexical editors ignore direct DOM writes; insertText goes through their input handling.
// An empty text clears the field.
async function typeInto(editor, text) {
  editor.focus();
  // Editing commands act on whatever has focus: if it isn't the field, they'd hit the message box.
  if (document.activeElement !== editor) throw new Error(t('errFocus'));

  // Clear first: replacing selected text with text that contains a space silently does
  // nothing in WhatsApp's editor. Lexical ignores execCommand('delete') but handles beforeinput.
  if (editor.innerText.trim()) {
    document.execCommand('selectAll');
    editor.dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', bubbles: true, cancelable: true }));
    await sleep(30);
  }
  if (text) document.execCommand('insertText', false, text);
  await sleep(60);
}

async function openPollDialog() {
  const existing = WA.pollDialog();
  if (existing) return existing;

  const attach = await waitFor(WA.attachButton, t('errAttach'));
  attach.click();
  const pollItem = await waitFor(WA.pollMenuItem, t('errPollMenu'));
  pollItem.click();
  return waitFor(WA.pollDialog, t('errPollDialog'));
}

async function fillPoll({ question, options, multipleAnswers = true }) {
  if (options.length < 2) throw new Error(t('errMinOptions'));
  if (options.length > WA_MAX_OPTIONS) throw new Error(t('errMaxOptions', WA_MAX_OPTIONS));

  const dialog = await openPollDialog();
  await typeInto(WA.editors(dialog)[0], question);

  for (let i = 0; i < options.length; i++) {
    const editor = await waitFor(() => WA.editors(dialog)[i + 1], t('errOptionField', i + 1));
    await typeInto(editor, options[i]);
  }

  // A dialog that was already open can hold more options than ours: empty the rest.
  // WhatsApp removes a field once it's empty, so look again after each one.
  for (let i = 0; i < WA_MAX_OPTIONS; i++) {
    const extra = WA.editors(dialog).slice(options.length + 1).find((e) => e.innerText.trim());
    if (!extra) break;
    await typeInto(extra, '');
  }

  const toggle = WA.multipleAnswersSwitch(dialog);
  if (!toggle) throw new Error(t('errMultipleSwitch'));
  if (toggle.checked !== multipleAnswers) {
    toggle.click();
    await sleep(60);
  }
  if (WA.multipleAnswersSwitch(dialog)?.checked !== multipleAnswers) {
    throw new Error(t('errMultipleSet'));
  }

  // The question, then every non-empty option field in order: nothing missing, nothing left over.
  const [filledQuestion, ...filledOptions] = WA.editors(dialog).map((e) => e.innerText.trim());
  if (filledQuestion !== question.trim()) throw new Error(t('errQuestionFill'));
  if (filledOptions.filter(Boolean).join('\n') !== options.join('\n')) throw new Error(t('errOptionsFill'));
}
