import { LanguageProvider } from '@/components/language-provider'
import { WpStudio } from '@/components/wp-studio'

export default function WpStudioPage() {
  return <LanguageProvider initialLocale="en"><WpStudio /></LanguageProvider>
}
