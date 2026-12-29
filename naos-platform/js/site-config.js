export const SITE_CONFIG = {
  brandName: "NAOS",
  brandFullName: "National Association of Ogbaru Students",
  logoUrl: "assets/images/logo-Naos.jpg", 
  defaultLocale: "en",
  supportedLocales: [
    { code: "en", label: "EN • English", dir: "ltr" },
    { code: "fr", label: "FR • Français", dir: "ltr" },
    { code: "es", label: "ES • Español", dir: "ltr" },
    { code: "ar", label: "AR • العربية", dir: "rtl" },
    { code: "ig", label: "IG • Igbo", dir: "ltr" }
  ],
  announcement: {
    enabled: true,
    text: "NAOS: Building a Stronger Student Community.",
    linkText: "Learn More",
    linkUrl: "about.html"
  },
  socials: [
    {
      platform: "Facebook", url: "https://www.facebook.com/share/g/14vpLWNWz9p/", icon: "https://img.icons8.com/?size=100&id=p62ASPK2Kpqp&format=png&color=000000"
    },
    {
      platform: "Instagram", url: "https://instagram.com/", icon: "https://img.icons8.com/?size=100&id=Xy10Jcu1L2Su&format=png&color=000000"
    },
    {
      platform: "X", url: "https://x.com/", icon: "https://img.icons8.com/?size=100&id=bUGbDbW2XLqs&format=png&color=000000 ",
    },
    {
      platform: "whatsapp", url: "https://wa.me/2349076292400", icon: "https://img.icons8.com/?size=100&id=AltfLkFSP7XN&format=png&color=000000"
    }
  ],

  
  contact: {
    email: "info@naos-placeholder.org",
    phone: "+234 (0) 000 000 0000",
    address: "Atani, Ogbaru LGA, Anambra State, Nigeria"
  } ,
  donationBank : {
    bankName: "ZENITH BANK",
    accountName: "National Association of Ogbaru student",
    accountNumber: "1311091530",
  },
  contact: {
    email: "info@naos-placeholder.org",
    phone: "+234 907 629 2400",
    address: "Atani, Ogbaru LGA, Anambra State, Nigeria"
  },
  supabase: {
    url: "https://kpsrlmwztafialrqsnyv.supabase.co",
    anonKey: "sb_publishable_SAQ5dqJ2PKl57p0aLxQ6oQ_7Q_hoKgg",
    functionsUrl: "https://kpsrlmwztafialrqsnyv.supabase.co/functions/v1"
  }
};

window.NAOS_CONFIG = {
  SUPABASE_URL: SITE_CONFIG.supabase.url,
  SUPABASE_ANON_KEY: SITE_CONFIG.supabase.anonKey,
  SUPABASE_FUNCTIONS_URL: SITE_CONFIG.supabase.functionsUrl
};
