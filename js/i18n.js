/**
 * FixMyWard Internationalization (English & Kannada)
 * Aligns with Section 7.6 & 9 of Build Plan
 */

export const TRANSLATIONS = {
  en: {
    appTitle: "FixMyWard",
    appSubtitle: "Chikodi Municipal Council • Civic Grievance System",
    home: "Home",
    report: "Report a Problem",
    track: "Track Complaint",
    officer: "Officer Dashboard",
    gallery: "Resolved Gallery",
    analytics: "Analytics & Reports",
    
    // Statuses
    Submitted: "Submitted",
    Assigned: "Assigned",
    "In Progress": "In Progress",
    Resolved: "Resolved",
    
    // Categories
    roads: "Roads",
    lighting: "Lighting",
    waste: "Waste",
    drainage: "Drainage",
    water: "Water",
    parks: "Parks",
    
    // Actions & Form
    submit: "Submit",
    search: "Search",
    locate: "Use my location",
    title: "Title",
    description: "Description",
    address: "Address",
    landmark: "Landmark (optional)",
    ward: "Ward",
    photo: "Upload Photo",
    name: "Your Name",
    mobile: "Mobile (10 digits)",
    email: "Email (optional)",
    upvote: "Upvote (+1)",
    mineDifferent: "Mine is different",
    
    // Counters
    totalComplaints: "Total Complaints",
    openComplaints: "Open Complaints",
    resolvedComplaints: "Resolved Issues",
    avgResolution: "Avg Days to Resolve",
    
    // Messages
    registeredSuccess: "Complaint registered successfully",
    duplicateFound: "Nearby duplicate detected",
    demoNote: "DEMO SIMULATION"
  },
  kn: {
    appTitle: "ಫಿಕ್ಸ್ ಮೈ ವಾರ್ಡ್ (FixMyWard)",
    appSubtitle: "ಚಿಕ್ಕೋಡಿ ಪುರಸಭೆ • ಸಾರ್ವಜನಿಕ ಕುಂದುಕೊರತೆ ಪರಿಹಾರ ಪೋರ್ಟಲ್",
    home: "ಮುಖಪುಟ",
    report: "ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ",
    submit: "ಸಲ್ಲಿಸಿ",
    track: "ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ",
    officer: "ಅಧಿಕಾರಿಗಳ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    gallery: "ಪರಿಹರಿಸಲಾದ ಸಮಸ್ಯೆಗಳು",
    analytics: "ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಅಂಕಿಅಂಶ",
    
    // Statuses (Section 9)
    Submitted: "ಸಲ್ಲಿಸಲಾಗಿದೆ",
    Assigned: "ನಿಯೋಜಿಸಲಾಗಿದೆ",
    "In Progress": "ಪ್ರಗತಿಯಲ್ಲಿದೆ",
    Resolved: "ಪರಿಹರಿಸಲಾಗಿದೆ",
    
    // Categories
    roads: "ರಸ್ತೆಗಳು ಮತ್ತು ಗುಂಡಿಗಳು",
    lighting: "ಬೀದಿ ದೀಪಗಳು",
    waste: "ಕಸ ವಿಲೇವಾರಿ",
    drainage: "ಒಳಚರಂಡಿ",
    water: "ಕುಡಿಯುವ ನೀರು",
    parks: "ಉದ್ಯಾನವನಗಳು",
    
    // Actions & Form
    search: "ಹುಡುಕಿ",
    locate: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
    title: "ಶೀರ್ಷಿಕೆ",
    description: "ವಿವರಣೆ",
    address: "ವಿಳಾಸ",
    landmark: "ಗುರುತಿಸಬಹುದಾದ ಸ್ಥಳ (ಐಚ್ಛಿಕ)",
    ward: "ವಾರ್ಡ್",
    photo: "ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ",
    name: "ನಿಮ್ಮ ಹೆಸರು",
    mobile: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
    email: "ಇಮೇಲ್ (ಐಚ್ಛಿಕ)",
    upvote: "ಬೆಂಬಲಿಸಿ (+1)",
    mineDifferent: "ನನ್ನ ಸಮಸ್ಯೆ ಬೇರೆ",
    
    // Counters
    totalComplaints: "ಒಟ್ಟು ದೂರುಗಳು",
    openComplaints: "ಬಾಕಿ ಇರುವ ದೂರುಗಳು",
    resolvedComplaints: "ಪರಿಹರಿಸಲಾದ ದೂರುಗಳು",
    avgResolution: "ಸರಾಸರಿ ಪರಿಹಾರ ದಿನಗಳು",
    
    // Messages
    registeredSuccess: "ದೂರನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನೋಂದಾಯಿಸಲಾಗಿದೆ",
    duplicateFound: "ಹತ್ತಿರದಲ್ಲಿ ಇದೇ ರೀತಿಯ ಸಮಸ್ಯೆ ಕಂಡುಬಂದಿದೆ",
    demoNote: "ಡೆಮೊ ಸಿಮ್ಯುಲೇಶನ್"
  }
};

export function getLang() {
  return localStorage.getItem('fmw_lang') || 'en';
}

export function setLang(lang) {
  localStorage.setItem('fmw_lang', lang);
  applyTranslations();
}

export function t(key) {
  const lang = getLang();
  return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || (TRANSLATIONS.en && TRANSLATIONS.en[key]) || key;
}

export function applyTranslations() {
  const lang = getLang();
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.placeholder = dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
  });

  const langBtn = document.getElementById('btn-lang-toggle');
  if (langBtn) {
    langBtn.textContent = lang === 'en' ? 'ಕನ್ನಡ' : 'English';
  }
}
