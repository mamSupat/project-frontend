const i18n = require('i18next');
const Backend = require('i18next-fs-backend');
const { initReactI18next } = require('react-i18next');
const path = require('path');

const localesPath = path.join(__dirname, 'locales');

i18n
  .use(Backend)
  .use(initReactI18next)
  .init({
    fallbackLng: 'th',
    lng: 'th',
    backend: { loadPath: `${localesPath}/{{lng}}/translation.json` },
    interpolation: { escapeValue: false },
  })

module.exports = i18n;
