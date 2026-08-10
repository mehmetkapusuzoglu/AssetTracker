'use client';

import { LegalDocument } from '@/components/LegalDocument';
import { useI18n } from '@/lib/i18n';

const CONTENT = {
  en: {
    title: 'Terms of Use',
    updated: '10 August 2026',
    sections: [
      {
        heading: '1. Acceptance',
        paragraphs: [
          'By accessing Asset Tracker on web or mobile you agree to these Terms of Use and our Privacy Policy. If you do not agree, do not use the service.',
        ],
      },
      {
        heading: '2. The service',
        paragraphs: [
          'Asset Tracker helps you record and monitor personal holdings such as cash, FX, metals, funds, stocks and crypto. Market prices and valuations are informational estimates and may be delayed, incomplete, or unavailable.',
          'Asset Tracker is not a bank, broker, investment adviser, tax adviser, or licensed financial intermediary. Nothing in the app is investment advice or an offer to buy or sell any instrument.',
        ],
      },
      {
        heading: '3. Accounts',
        paragraphs: [
          'You must provide accurate registration details and keep your credentials confidential. New registrations may require administrator approval and may start in a limited mode.',
          'You may request plan changes and delete your account from Settings. We may suspend or terminate accounts that abuse the service or violate these terms.',
        ],
      },
      {
        heading: '4. Acceptable use',
        paragraphs: [
          'You agree not to misuse the service, attempt unauthorized access, disrupt availability, scrape APIs beyond normal app use, or upload unlawful content.',
        ],
      },
      {
        heading: '5. Availability',
        paragraphs: [
          'We aim for reliable operation but do not guarantee uninterrupted or error-free service. Features may change as we improve the product.',
        ],
      },
      {
        heading: '6. Limitation of liability',
        paragraphs: [
          'To the fullest extent permitted by law, Asset Tracker and its operators are not liable for investment losses, decisions made using app data, or damages arising from third-party market feeds or network outages. Use the app at your own risk.',
        ],
      },
      {
        heading: '7. Contact',
        paragraphs: [
          'Questions about these terms can be sent through the in-app Contact us form.',
        ],
      },
    ],
  },
  tr: {
    title: 'Kullanım Koşulları',
    updated: '10 Ağustos 2026',
    sections: [
      {
        heading: '1. Kabul',
        paragraphs: [
          'Asset Tracker’ı web veya mobil üzerinden kullanarak bu Kullanım Koşullarını ve Gizlilik Politikamızı kabul etmiş olursunuz. Kabul etmiyorsanız hizmeti kullanmayın.',
        ],
      },
      {
        heading: '2. Hizmet',
        paragraphs: [
          'Asset Tracker nakit, döviz, kıymetli maden, fon, hisse ve kripto gibi kişisel varlıkları kaydetmenize ve izlemenize yardımcı olur. Piyasa fiyatları ve değerlemeler bilgilendirme amaçlıdır; gecikmeli, eksik veya kullanılamaz olabilir.',
          'Asset Tracker banka, aracı kurum, yatırım danışmanı, vergi danışmanı veya yetkili finansal aracı değildir. Uygulamadaki hiçbir içerik yatırım tavsiyesi veya alım-satım teklifi değildir.',
        ],
      },
      {
        heading: '3. Hesaplar',
        paragraphs: [
          'Kayıt bilgilerinizin doğru olması ve giriş bilgilerinizin gizli tutulması gerekir. Yeni kayıtlar yönetici onayı gerektirebilir ve sınırlı modda başlayabilir.',
          'Ayarlar’dan plan değişikliği talep edebilir ve hesabınızı silebilirsiniz. Hizmeti kötüye kullanan veya bu koşulları ihlal eden hesapları askıya alabilir veya sonlandırabiliriz.',
        ],
      },
      {
        heading: '4. Kabul edilebilir kullanım',
        paragraphs: [
          'Hizmeti kötüye kullanmamayı, yetkisiz erişim denememeyi, sürekliliği bozmamayı, normal uygulama kullanımını aşarak API’leri taramamayı ve hukuka aykırı içerik yüklememeyi kabul edersiniz.',
        ],
      },
      {
        heading: '5. Erişilebilirlik',
        paragraphs: [
          'Güvenilir çalışmayı hedefleriz ancak kesintisiz veya hatasız hizmeti garanti etmeyiz. Ürünü geliştirirken özellikler değişebilir.',
        ],
      },
      {
        heading: '6. Sorumluluğun sınırlandırılması',
        paragraphs: [
          'Yasaların izin verdiği ölçüde Asset Tracker ve işletmecileri; yatırım kayıplarından, uygulama verisine dayanılarak verilen kararlardan veya üçüncü taraf piyasa beslemeleri / ağ kesintilerinden doğan zararlardan sorumlu değildir. Uygulamayı kendi riskinizle kullanırsınız.',
        ],
      },
      {
        heading: '7. İletişim',
        paragraphs: [
          'Bu koşullarla ilgili sorularınızı uygulamadaki Bize ulaşın formuyla iletebilirsiniz.',
        ],
      },
    ],
  },
} as const;

export default function TermsPage() {
  const { language } = useI18n();
  const doc = CONTENT[language === 'tr' ? 'tr' : 'en'];
  return (
    <LegalDocument title={doc.title} updated={doc.updated} sections={[...doc.sections]} />
  );
}
