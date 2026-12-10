import { createRoot } from 'react-dom/client'
import { AddthisEmbedPageClient } from '../components/addthis-embed-page-client'
import { LanguageProvider } from '../components/language-provider'
import { WpStudio } from '../components/wp-studio'

const container = document.getElementById('getaddshare-app')
if (!container) throw new Error('The getaddshare application container is missing')

const isStudio = document.documentElement.dataset.getaddshareFrame === 'studio'
createRoot(container).render(
  <LanguageProvider initialLocale={isStudio ? 'en' : 'de'}>
    {isStudio ? <WpStudio /> : <AddthisEmbedPageClient />}
  </LanguageProvider>,
)
