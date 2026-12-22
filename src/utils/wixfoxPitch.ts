export const WIXFOX_BRAND = {
  name: 'WixFox Digital Solutions',
  shortName: 'WIXFOX',
  website: 'www.wixfox.com',
  phone: '+91 85110 83277',
  phoneRaw: '918511083277',
  email: 'teamwixfox@gmail.com',
  location: 'Borichi, Gandhidham, Gujarat 370110',
  headline:
    'Grow faster with high-converting websites, AI development, Android apps & custom ERP — built by the team behind this smart billing software.'
};

export function getWixfoxWhatsAppLink(): string {
  const msg =
    'Hi WixFox! I saw your branding on a Cell Buddyy CRM bill. I want a free growth audit / custom software for my business.';
  return `https://wa.me/${WIXFOX_BRAND.phoneRaw}?text=${encodeURIComponent(msg)}`;
}
