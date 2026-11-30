// UI text in the browser's language (en, de, fr; English otherwise), from _locales/.
// Poll option labels are separate: they follow the panel's Labels setting.

const t = (key, ...subs) => chrome.i18n.getMessage(key, subs.map(String)) || key;
const UI_LOCALE = t('locale');
