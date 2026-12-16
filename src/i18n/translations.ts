import type { LanguageCode } from '../shared/types';

export const LANGUAGE_LABELS: Record<LanguageCode, { native: string; speechLang: string }> = {
  en: { native: 'English', speechLang: 'en-IN' },
  hi: { native: 'हिन्दी', speechLang: 'hi-IN' },
  te: { native: 'తెలుగు', speechLang: 'te-IN' },
  mr: { native: 'मराठी', speechLang: 'mr-IN' },
};

export interface TranslationDict {
  navPrices: string;
  navTrends: string;
  navMarkets: string;
  navDataDesk: string;
  signIn: string;
  account: string;
  heroTitle: string;
  heroSubtitle: string;
  actionPricesTitle: string;
  actionPricesDesc: string;
  actionTrendsTitle: string;
  actionTrendsDesc: string;
  actionMarketsTitle: string;
  actionMarketsDesc: string;
  unitQuintal: string;
  unitKg: string;
  searchPlaceholder: string;
  voiceSearch: string;
  listening: string;
  listenPrice: string;
  stopListening: string;
  allCrops: string;
  allStates: string;
  allDistricts: string;
  allMandis: string;
  minPrice: string;
  modalPrice: string;
  maxPrice: string;
  arrivals: string;
  tonnes: string;
  reportWrongPrice: string;
  verifiedSource: string;
  updated: string;
  offlineBanner: string;
  lastSynced: string;
  installApp: string;
  setAlertTitle: string;
  targetPrice: string;
  alertChannel: string;
  saveAlert: string;
  compareTitle: string;
  quantityLabel: string;
  bestReturn: string;
  netTakeHome: string;
  transportCost: string;
  mandiFee: string;
  noResults: string;
  resetFilters: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: {
    navPrices: "Today's Prices",
    navTrends: 'Trends & Alerts',
    navMarkets: 'Nearby Markets',
    navDataDesk: 'Data Desk',
    signIn: 'Sign In',
    account: 'Account',
    heroTitle: 'Trusted daily Mandi rates for your harvest.',
    heroSubtitle: 'Compare verified wholesale prices, check 7-day demand trends, and calculate net profit after transport.',
    actionPricesTitle: "Check Today's Prices",
    actionPricesDesc: 'Live min, modal & max rates',
    actionTrendsTitle: 'Price Trends & Alerts',
    actionTrendsDesc: '7-day & 30-day forecasts',
    actionMarketsTitle: 'Nearby Markets',
    actionMarketsDesc: 'Net profit after transport',
    unitQuintal: 'Per Quintal (100 kg)',
    unitKg: 'Per Kilogram (1 kg)',
    searchPlaceholder: 'Search crop, district, or Mandi...',
    voiceSearch: 'Voice Search',
    listening: 'Listening...',
    listenPrice: 'Listen',
    stopListening: 'Stop',
    allCrops: 'All Crops',
    allStates: 'All States',
    allDistricts: 'All Districts',
    allMandis: 'All Mandis',
    minPrice: 'Min',
    modalPrice: 'Modal (Avg)',
    maxPrice: 'Max',
    arrivals: 'Arrivals',
    tonnes: 'Tonnes',
    reportWrongPrice: 'Report Incorrect Price',
    verifiedSource: 'Verified',
    updated: 'Updated',
    offlineBanner: 'Offline Mode — Showing saved local prices',
    lastSynced: 'Last synced',
    installApp: 'Install App',
    setAlertTitle: 'Smart Price Alert',
    targetPrice: 'Target Price',
    alertChannel: 'Notify via',
    saveAlert: 'Set Price Alert',
    compareTitle: 'Compare Nearby Mandis & Net Profit',
    quantityLabel: 'Your Harvest Quantity (Quintals)',
    bestReturn: 'Best Net Return',
    netTakeHome: 'Net Take-Home',
    transportCost: 'Est. Transport',
    mandiFee: 'Mandi Fee',
    noResults: 'No Mandi listings match your current filters.',
    resetFilters: 'Reset Filters',
  },
  hi: {
    navPrices: 'आज के भाव',
    navTrends: 'रुझान और अलर्ट',
    navMarkets: 'नज़दीकी मंडियाँ',
    navDataDesk: 'डेटा डेस्क',
    signIn: 'लॉग इन',
    account: 'खाता',
    heroTitle: 'आपकी फसल के लिए भरोसेमंद दैनिक मंडी भाव।',
    heroSubtitle: 'सत्यापित थोक भाव देखें, 7-दिन का मांग पूर्वानुमान समझें और भाड़े के बाद शुद्ध मुनाफा जोड़ें।',
    actionPricesTitle: 'आज के भाव देखें',
    actionPricesDesc: 'न्यूनतम, औसत व अधिकतम भाव',
    actionTrendsTitle: 'भाव रुझान व अलर्ट',
    actionTrendsDesc: '7-दिन व 30-दिन का ग्राफ',
    actionMarketsTitle: 'नज़दीकी मंडियाँ',
    actionMarketsDesc: 'परिवहन खर्च के बाद मुनाफा',
    unitQuintal: 'प्रति क्विंटल (100 किलो)',
    unitKg: 'प्रति किलो (1 किलो)',
    searchPlaceholder: 'फसल, जिला या मंडी खोजें...',
    voiceSearch: 'बोलकर खोजें',
    listening: 'सुन रहा है...',
    listenPrice: 'सुनें',
    stopListening: 'रोकें',
    allCrops: 'सभी फसलें',
    allStates: 'सभी राज्य',
    allDistricts: 'सभी जिले',
    allMandis: 'सभी मंडियाँ',
    minPrice: 'न्यूनतम',
    modalPrice: 'औसत (मॉडल)',
    maxPrice: 'अधिकतम',
    arrivals: 'आवक',
    tonnes: 'टन',
    reportWrongPrice: 'गलत भाव की रिपोर्ट करें',
    verifiedSource: 'सत्यापित',
    updated: 'अपडेट',
    offlineBanner: 'ऑफ़लाइन मोड — सेव किए गए मंडी भाव दिख रहे हैं',
    lastSynced: 'अंतिम अपडेट',
    installApp: 'ऐप इंस्टॉल करें',
    setAlertTitle: 'स्मार्ट भाव अलर्ट',
    targetPrice: 'लक्ष्य भाव',
    alertChannel: 'सूचना माध्यम',
    saveAlert: 'अलर्ट सेट करें',
    compareTitle: 'नज़दीकी मंडियों और शुद्ध मुनाफे की तुलना',
    quantityLabel: 'आपकी उपज मात्रा (क्विंटल)',
    bestReturn: 'सबसे अधिक शुद्ध लाभ',
    netTakeHome: 'शुद्ध प्राप्ति',
    transportCost: 'अनुमानित भाड़ा',
    mandiFee: 'मंडी शुल्क',
    noResults: 'चयनित फ़िल्टर के अनुसार कोई मंडी भाव नहीं मिला।',
    resetFilters: 'फ़िल्टर रीसेट करें',
  },
  te: {
    navPrices: 'నేటి ధరలు',
    navTrends: 'ధరల సరళి & అలర్ట్',
    navMarkets: 'సమీప మార్కెట్లు',
    navDataDesk: 'డేటా డెస్క్',
    signIn: 'సైన్ ఇన్',
    account: 'ఖాతా',
    heroTitle: 'మీ పంటకు నమ్మకమైన రోజువారీ మార్కెట్ ధరలు.',
    heroSubtitle: 'ధృవీకరించబడిన హోల్‌సేల్ ధరలు, 7-రోజుల డిమాండ్ అంచనా మరియు రవాణా ఖర్చు తర్వాత నికర లాభం చూడండి.',
    actionPricesTitle: 'నేటి ధరలు చూడండి',
    actionPricesDesc: 'కనిష్ట, సగటు & గరిష్ట ధరలు',
    actionTrendsTitle: 'ధరల సరళి & అలర్ట్‌లు',
    actionTrendsDesc: '7-రోజుల & 30-రోజుల చార్ట్',
    actionMarketsTitle: 'సమీప మార్కెట్లు',
    actionMarketsDesc: 'రవాణా తర్వాత నికర లాభం',
    unitQuintal: 'క్వింటాల్‌కు (100 కిలోలు)',
    unitKg: 'కిలోకు (1 కిలో)',
    searchPlaceholder: 'పంట, జిల్లా లేదా మార్కెట్ వెతకండి...',
    voiceSearch: 'వాయిస్ సెర్చ్',
    listening: 'వింటోంది...',
    listenPrice: 'వినండి',
    stopListening: 'ఆపండి',
    allCrops: 'అన్ని పంటలు',
    allStates: 'అన్ని రాష్ట్రాలు',
    allDistricts: 'అన్ని జిల్లాలు',
    allMandis: 'అన్ని మార్కెట్లు',
    minPrice: 'కనిష్ట',
    modalPrice: 'సగటు (మోడల్)',
    maxPrice: 'గరిష్ట',
    arrivals: 'రాక',
    tonnes: 'టన్నులు',
    reportWrongPrice: 'తప్పు ధరను నివేదించండి',
    verifiedSource: 'ధృవీకరించబడింది',
    updated: 'నవీకరించబడింది',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ — సేవ్ చేసిన ధరలు చూపబడుతున్నాయి',
    lastSynced: 'చివరి అప్‌డేట్',
    installApp: 'యాప్ ఇన్‌స్టాల్',
    setAlertTitle: 'స్మార్ట్ ధర అలర్ట్',
    targetPrice: 'లక్ష్య ధర',
    alertChannel: 'సందేశ మాధ్యమం',
    saveAlert: 'అలర్ట్ సెట్ చేయండి',
    compareTitle: 'సమీప మార్కెట్లు & నికర లాభం పోలిక',
    quantityLabel: 'మీ పంట పరిమాణం (క్వింటాళ్లు)',
    bestReturn: 'అత్యధిక నికర ఆదాయం',
    netTakeHome: 'నికర ఆదాయం',
    transportCost: 'రవాణా ఖర్చు',
    mandiFee: 'మార్కెట్ ఫీజు',
    noResults: 'మీ ఫిల్టర్లకు సరిపోలే మార్కెట్ ధరలు లేవు.',
    resetFilters: 'ఫిల్టర్లు రీసెట్ చేయండి',
  },
  mr: {
    navPrices: 'आजचे बाजारभाव',
    navTrends: 'कल आणि अलर्ट',
    navMarkets: 'जवळच्या बाजारपेठा',
    navDataDesk: 'डेटा डेस्क',
    signIn: 'साइन इन',
    account: 'खाते',
    heroTitle: 'तुमच्या पिकासाठी विश्वासार्ह दैनंदिन मंडी भाव.',
    heroSubtitle: 'प्रमाणित घाऊक दर तपासा, ७ दिवसांचा मागणी अंदाज पहा आणि वाहतूक खर्चानंतरचा निव्वळ नफा मोजा.',
    actionPricesTitle: 'आजचे भाव पहा',
    actionPricesDesc: 'किमान, सरासरी व कमाल दर',
    actionTrendsTitle: 'भाव कल व अलर्ट',
    actionTrendsDesc: '७-दिवस व ३०-दिवस आलेख',
    actionMarketsTitle: 'जवळच्या बाजारपेठा',
    actionMarketsDesc: 'वाहतूक खर्च वजा निव्वळ नफा',
    unitQuintal: 'प्रति क्विंटल (१०० किलो)',
    unitKg: 'प्रति किलो (१ किलो)',
    searchPlaceholder: 'पीक, जिल्हा किंवा बाजारपेठ शोधा...',
    voiceSearch: 'बोलून शोधा',
    listening: 'ऐकत आहे...',
    listenPrice: 'ऐका',
    stopListening: 'थांबा',
    allCrops: 'सर्व पिके',
    allStates: 'सर्व राज्ये',
    allDistricts: 'सर्व जिल्हे',
    allMandis: 'सर्व बाजारपेठा',
    minPrice: 'किमान',
    modalPrice: 'सरासरी (मॉडल)',
    maxPrice: 'कमाल',
    arrivals: 'आवक',
    tonnes: 'टन',
    reportWrongPrice: 'चुकीचा दर कळवा',
    verifiedSource: 'प्रमाणित',
    updated: 'अद्ययावत',
    offlineBanner: 'ऑफलाइन मोड — जतन केलेले बाजारभाव दिसत आहेत',
    lastSynced: 'शेवटचे अपडेट',
    installApp: 'ॲप इन्स्टॉल करा',
    setAlertTitle: 'स्मार्ट भाव अलर्ट',
    targetPrice: 'लक्ष्य दर',
    alertChannel: 'सूचना माध्यम',
    saveAlert: 'अलर्ट सेट करा',
    compareTitle: 'जवळच्या बाजारपेठा आणि निव्वळ नफा तुलना',
    quantityLabel: 'तुमचे पीक प्रमाण (क्विंटल)',
    bestReturn: 'सर्वोत्तम निव्वळ नफा',
    netTakeHome: 'निव्वळ उत्पन्न',
    transportCost: 'अंदाजे वाहतूक खर्च',
    mandiFee: 'बाजार शुल्क',
    noResults: 'निवडलेल्या फिल्टरनुसार कोणतेही बाजारभाव सापडले नाहीत.',
    resetFilters: 'फिल्टर रीसेट करा',
  },
};
