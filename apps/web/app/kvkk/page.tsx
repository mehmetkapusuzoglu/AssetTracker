'use client';

import { LegalDocument } from '@/components/LegalDocument';
import { useI18n } from '@/lib/i18n';

const CONTENT = {
  en: {
    title: 'KVKK Notice',
    updated: '10 August 2026',
    sections: [
      {
        heading: '1. Data controller',
        paragraphs: [
          'For users in Türkiye, this notice is provided under the Personal Data Protection Law No. 6698 (“KVKK”). Asset Tracker acts as data controller for personal data processed in connection with the application.',
        ],
      },
      {
        heading: '2. Categories of personal data',
        paragraphs: [
          'Identity and contact: display name, email, optional phone if provided in Contact us.',
          'Account and membership: role/plan, approval status, valuation usage counters.',
          'Portfolio content you enter: holdings and related valuation fields; activity history.',
          'Transaction security / technical: authentication identifiers and service logs required for operation.',
        ],
      },
      {
        heading: '3. Purposes and legal bases',
        paragraphs: [
          'Providing the portfolio service and account features (KVKK Art. 5/2-c and/or 5/1 where consent applies).',
          'Security, abuse prevention, and service integrity (KVKK Art. 5/2-f).',
          'Responding to support requests you submit (KVKK Art. 5/1 or 5/2-c as applicable).',
        ],
      },
      {
        heading: '4. Transfers',
        paragraphs: [
          'Data may be processed via infrastructure providers (for example Firebase/Google and hosting providers) as required to run the service. Transfers outside Türkiye, if any, are handled with appropriate safeguards required by applicable rules.',
        ],
      },
      {
        heading: '5. Retention',
        paragraphs: [
          'Data is retained while your account remains active and for limited periods afterwards if required by law or dispute resolution. Account deletion removes profile and cloud portfolio data as described in the Privacy Policy.',
        ],
      },
      {
        heading: '6. Your KVKK rights',
        paragraphs: [
          'Under KVKK Art. 11 you may request information about processing, access, correction, deletion/destruction, objection to automated results that significantly affect you, and compensation for damage caused by unlawful processing.',
          'You can submit requests through the in-app Contact us form. We will respond within the periods required by applicable law.',
        ],
      },
    ],
  },
  tr: {
    title: 'KVKK Aydınlatma Metni',
    updated: '10 Ağustos 2026',
    sections: [
      {
        heading: '1. Veri sorumlusu',
        paragraphs: [
          'Türkiye’deki kullanıcılar için bu metin 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) kapsamında sunulur. Asset Tracker, uygulama kapsamında işlenen kişisel veriler bakımından veri sorumlusudur.',
        ],
      },
      {
        heading: '2. Kişisel veri kategorileri',
        paragraphs: [
          'Kimlik ve iletişim: görünen ad, e-posta; Bize ulaşın formunda paylaşılırsa telefon.',
          'Hesap ve üyelik: rol/plan, onay durumu, değerleme kullanım sayaçları.',
          'Girdiğiniz portföy içeriği: varlıklar ve ilişkili değerleme alanları; etkinlik geçmişi.',
          'İşlem güvenliği / teknik: kimlik doğrulama tanımlayıcıları ve işletim için gerekli hizmet logları.',
        ],
      },
      {
        heading: '3. İşleme amaçları ve hukuki sebepler',
        paragraphs: [
          'Portföy hizmetinin ve hesap özelliklerinin sunulması (KVKK m. 5/2-c ve/veya gerektiğinde m. 5/1).',
          'Güvenlik, kötüye kullanımın önlenmesi ve hizmet bütünlüğü (KVKK m. 5/2-f).',
          'İlettiğiniz destek taleplerinin yanıtlanması (uygun olduğu ölçüde KVKK m. 5/1 veya 5/2-c).',
        ],
      },
      {
        heading: '4. Aktarımlar',
        paragraphs: [
          'Veriler, hizmetin yürütülmesi için gerekli olduğu ölçüde altyapı sağlayıcıları (ör. Firebase/Google ve barındırma sağlayıcıları) aracılığıyla işlenebilir. Türkiye dışına aktarım söz konusu olursa yürürlükteki kurallara uygun güvenceler uygulanır.',
        ],
      },
      {
        heading: '5. Saklama',
        paragraphs: [
          'Veriler hesabınız aktifken ve yasaların veya uyuşmazlıkların gerektirdiği sınırlı sürelerle sonrasında saklanabilir. Hesap silme; Gizlilik Politikası’nda belirtildiği gibi profil ve bulut portföy verilerini kaldırır.',
        ],
      },
      {
        heading: '6. KVKK kapsamındaki haklarınız',
        paragraphs: [
          'KVKK m. 11 uyarınca işleme hakkında bilgi talep etme, erişim, düzeltme, silme/yok etme, sizi etkileyen otomatik sonuçlara itiraz ve hukuka aykırı işlemeden doğan zararın giderilmesini talep etme haklarına sahipsiniz.',
          'Taleplerinizi uygulamadaki Bize ulaşın formuyla iletebilirsiniz. Yasal süreler içinde yanıtlanır.',
        ],
      },
    ],
  },
} as const;

export default function KvkkPage() {
  const { language } = useI18n();
  const doc = CONTENT[language === 'tr' ? 'tr' : 'en'];
  return (
    <LegalDocument title={doc.title} updated={doc.updated} sections={[...doc.sections]} />
  );
}
