'use client';

import { LegalDocument } from '@/components/LegalDocument';
import { useI18n } from '@/lib/i18n';

const CONTENT = {
  en: {
    title: 'Privacy Policy',
    updated: '10 August 2026',
    sections: [
      {
        heading: '1. Who we are',
        paragraphs: [
          'Asset Tracker (“we”, “our”) provides a personal portfolio tracking application available on web and mobile. This Privacy Policy explains what data we collect, why we collect it, and the choices you have.',
        ],
      },
      {
        heading: '2. Data we collect',
        paragraphs: [
          'Account data: email address, display name, membership plan and approval status when you register.',
          'Portfolio data: assets you add (type, symbol, quantity, purchase price/date, and related valuation fields), activity history, and cloud-synced portfolio snapshots for approved users.',
          'Usage and technical data: authentication session information, basic diagnostics needed to operate the service, and messages you send via Contact us.',
        ],
      },
      {
        heading: '3. How we use data',
        paragraphs: [
          'We use your data to create and secure your account, calculate portfolio values and analytics, enforce plan limits, sync portfolios across devices when enabled, respond to support requests, and improve reliability of the service.',
          'We do not sell your personal data.',
        ],
      },
      {
        heading: '4. Storage and processors',
        paragraphs: [
          'Authentication and cloud data are processed with Firebase (Google). Application APIs may run on hosting providers such as Vercel. Market price lookups may call third-party market data endpoints necessary to value your holdings.',
        ],
      },
      {
        heading: '5. Retention and deletion',
        paragraphs: [
          'We keep account and portfolio data while your account is active. You may delete your account from Settings; that request permanently removes your authentication account, profile, and cloud portfolio data associated with it, and clears local portfolio data on that device.',
        ],
      },
      {
        heading: '6. Your rights',
        paragraphs: [
          'Depending on your location, you may have rights to access, correct, export, or delete personal data. Contact us in the app or via the Contact us form to exercise these rights.',
        ],
      },
      {
        heading: '7. Children',
        paragraphs: [
          'Asset Tracker is not directed to children under 13 (or the equivalent minimum age in your jurisdiction).',
        ],
      },
      {
        heading: '8. Changes',
        paragraphs: [
          'We may update this policy from time to time. The “Last updated” date at the top will change when we do. Continued use after an update means you accept the revised policy.',
        ],
      },
    ],
  },
  tr: {
    title: 'Gizlilik Politikası',
    updated: '10 Ağustos 2026',
    sections: [
      {
        heading: '1. Kimiz',
        paragraphs: [
          'Asset Tracker (“biz”), web ve mobil üzerinden sunulan kişisel portföy takip uygulamasıdır. Bu Gizlilik Politikası hangi verileri topladığımızı, neden topladığımızı ve seçeneklerinizi açıklar.',
        ],
      },
      {
        heading: '2. Topladığımız veriler',
        paragraphs: [
          'Hesap verileri: kayıt olduğunuzda e-posta, görünen ad, üyelik planı ve onay durumu.',
          'Portföy verileri: eklediğiniz varlıklar (tür, sembol, miktar, alış fiyatı/tarihi ve değerleme alanları), etkinlik geçmişi ve onaylı kullanıcılar için bulut senkron portföy kayıtları.',
          'Kullanım ve teknik veriler: oturum/kimlik doğrulama bilgisi, hizmeti işletmek için gerekli temel tanılama ve Bize ulaşın formuyla gönderdiğiniz mesajlar.',
        ],
      },
      {
        heading: '3. Verileri nasıl kullanırız',
        paragraphs: [
          'Verilerinizi hesabınızı oluşturmak ve güvenceye almak, portföy değerleri ile analizleri hesaplamak, plan limitlerini uygulamak, etkinse cihazlar arası senkron sağlamak, destek taleplerine yanıt vermek ve hizmet güvenilirliğini artırmak için kullanırız.',
          'Kişisel verilerinizi satmayız.',
        ],
      },
      {
        heading: '4. Saklama ve işleyenler',
        paragraphs: [
          'Kimlik doğrulama ve bulut verileri Firebase (Google) üzerinden işlenir. Uygulama API’leri Vercel gibi barındırma sağlayıcılarında çalışabilir. Varlık değerlemesi için gerekli piyasa verisi uç noktalarına istek atılabilir.',
        ],
      },
      {
        heading: '5. Saklama süresi ve silme',
        paragraphs: [
          'Hesap ve portföy verileri hesabınız aktifken saklanır. Ayarlar’dan hesabınızı silebilirsiniz; bu işlem kimlik doğrulama hesabınızı, profilinizi ve ilişkili bulut portföyünü kalıcı olarak siler ve o cihazdaki yerel portföy verisini temizler.',
        ],
      },
      {
        heading: '6. Haklarınız',
        paragraphs: [
          'Bulunduğunuz yere göre kişisel verilere erişme, düzeltme, aktarma veya silme haklarına sahip olabilirsiniz. Bu haklarınızı uygulamadaki Bize ulaşın formuyla kullanabilirsiniz.',
        ],
      },
      {
        heading: '7. Çocuklar',
        paragraphs: [
          'Asset Tracker 13 yaşın altındaki (veya bulunduğunuz ülkedeki eşdeğer asgari yaşın altındaki) çocuklara yönelik değildir.',
        ],
      },
      {
        heading: '8. Değişiklikler',
        paragraphs: [
          'Bu politikayı zaman zaman güncelleyebiliriz. Güncellemede üstteki “Son güncelleme” tarihi değişir. Güncellemeden sonra hizmeti kullanmaya devam etmeniz revize politikayı kabul ettiğiniz anlamına gelir.',
        ],
      },
    ],
  },
} as const;

export default function PrivacyPage() {
  const { language } = useI18n();
  const doc = CONTENT[language === 'tr' ? 'tr' : 'en'];
  return (
    <LegalDocument title={doc.title} updated={doc.updated} sections={[...doc.sections]} />
  );
}
