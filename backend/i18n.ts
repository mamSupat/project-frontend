import i18n from 'i18next'
import Backend from 'i18next-fs-backend'
import { initReactI18next } from 'react-i18next'
import path from 'path'

const localesPath = path.join(__dirname, 'locales')

i18n
  .use(Backend)
  .use(initReactI18next)
  .init({
    fallbackLng: 'th',
    lng: 'th',
    backend: { loadPath: `${localesPath}/{{lng}}/translation.json` },
    interpolation: { escapeValue: false },
  })

export default i18n
