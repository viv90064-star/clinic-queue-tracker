// Each row contains English, Hindi, Bengali and Marathi in selector order.
const ClinicLanguage = (() => {
  const languages = {en:"English",hi:"हिन्दी",bn:"বাংলা",mr:"मराठी"};
  const words = {
    serving:["Now serving","अभी बुलाया गया टोकन","এখন চলছে","सध्या सुरू असलेला टोकन"],
    waitingCount:["Waiting:","प्रतीक्षा में:","অপেক্ষায়:","प्रतीक्षेत:"],
    call:["Call token","टोकन बुलाएँ","টোকেন ডাকুন","टोकन बोलवा"],
    doctor:["Choose a doctor","डॉक्टर चुनें","ডাক্তার বেছে নিন","डॉक्टर निवडा"],
    doctor1:["General physician · Room 1","सामान्य चिकित्सक · कक्ष 1","সাধারণ চিকিৎসক · কক্ষ ১","सामान्य चिकित्सक · कक्ष १"],
    doctor2:["General physician · Room 2","सामान्य चिकित्सक · कक्ष 2","সাধারণ চিকিৎসক · কক্ষ ২","सामान्य चिकित्सक · कक्ष २"],
    share:["Share booking link or QR code","बुकिंग लिंक या क्यूआर कोड साझा करें","বুকিং লিঙ্ক বা কিউআর কোড শেয়ার করুন","बुकिंग लिंक किंवा क्यूआर कोड शेअर करा"],
    guestBook:["Book as a guest","बिना खाते के बुक करें","অ্যাকাউন্ট ছাড়া বুক করুন","खात्याशिवाय नोंदणी करा"],
    visits:["My visits","मेरी बुकिंग","আমার বুকিং","माझ्या भेटी"],
    noVisits:["No visits yet","अभी कोई बुकिंग नहीं","এখনও কোনো বুকিং নেই","अद्याप भेटी नाहीत"],
    cancel:["Cancel appointment","अपॉइंटमेंट रद्द करें","অ্যাপয়েন্টমেন্ট বাতিল করুন","भेट रद्द करा"],
    confirmCancel:["Cancel this appointment?","यह अपॉइंटमेंट रद्द करें?","এই অ্যাপয়েন্টমেন্ট বাতিল করবেন?","ही भेट रद्द करायची?"],
    cancelled:["Cancelled","रद्द","বাতিল","रद्द"],
    eta:["Expected call time","अनुमानित बुलावे का समय","ডাকার সম্ভাব্য সময়","अपेक्षित वेळ"],
    bookedStatus:["Booked","बुक किया गया","বুক করা হয়েছে","नोंदणी झाली"],
    book:["Book today's appointment","आज का अपॉइंटमेंट बुक करें","আজকের অ্যাপয়েন্টমেন্ট বুক করুন","आजची भेट नोंदवा"],
    sameDay:["Reserve a place in today's consultation queue. Booking again shows your existing token.","आज की परामर्श कतार में जगह लें। दोबारा बुक करने पर आपका मौजूदा टोकन दिखेगा।","আজকের পরামর্শের সারিতে জায়গা নিন। আবার বুক করলে আগের টোকেনটি দেখাবে।","आजच्या तपासणीसाठी रांगेत जागा घ्या. पुन्हा नोंदणी केल्यास आधीचा टोकन क्रमांक दिसेल."],
    booked:["Appointment confirmed for today. Your token is","आज का अपॉइंटमेंट पक्का है। आपका टोकन है","আজকের অ্যাপয়েন্টমেন্ট নিশ্চিত। আপনার টোকেন","आजची भेट निश्चित झाली. तुमचा टोकन क्रमांक"],
    clinic:["Patna Outpatient Clinic","पटना बाह्य रोगी क्लिनिक","পাটনা বহির্বিভাগ ক্লিনিক","पटना बाह्यरुग्ण दवाखाना"],
    language:["Language","भाषा","ভাষা","भाषा"],
    welcome:["Clinic sign-in","क्लिनिक में साइन इन करें","ক্লিনিকে সাইন ইন করুন","दवाखान्यात साइन इन करा"],
    role:["Sign in as","अपनी भूमिका चुनें","আপনার ভূমিকা বেছে নিন","तुमची भूमिका निवडा"],
    patient:["Patient","मरीज़","রোগী","रुग्ण"],
    staff:["Receptionist","रिसेप्शन कर्मचारी","রিসেপশন কর্মী","स्वागत कक्ष कर्मचारी"],
    email:["Email address","ईमेल पता","ইমেল ঠিকানা","ईमेल पत्ता"],
    password:["Password","पासवर्ड","পাসওয়ার্ড","पासवर्ड"],
    login:["Sign in","साइन इन करें","সাইন ইন করুন","साइन इन करा"],
    register:["Create patient account","मरीज़ का खाता बनाएँ","রোগীর অ্যাকাউন্ট খুলুন","रुग्णाचे खाते उघडा"],
    logout:["Sign out","साइन आउट करें","সাইন আউট করুন","साइन आउट करा"],
    demo:["Device demo. Use a test email and password. Accounts and bookings stay in this browser.","यह डेमो इसी ब्राउज़र पर चलता है। परीक्षण के लिए ईमेल और पासवर्ड इस्तेमाल करें। खाते और बुकिंग इसी ब्राउज़र में सहेजे जाते हैं।","এটি এই ব্রাউজারের ডেমো। পরীক্ষার জন্য ইমেল ও পাসওয়ার্ড ব্যবহার করুন। অ্যাকাউন্ট ও বুকিং এই ব্রাউজারেই থাকবে।","हा या ब्राउझरवरील डेमो आहे. चाचणीसाठी ईमेल आणि पासवर्ड वापरा. खाती आणि नोंदणी या ब्राउझरमध्ये साठवली जातात."],
    lookup:["Track a token","टोकन की स्थिति देखें","টোকেনের অবস্থা দেখুন","टोकनची स्थिती पाहा"],
    token:["Token number","टोकन नंबर","টোকেন নম্বর","टोकन क्रमांक"],
    check:["Check queue","कतार देखें","সারি দেখুন","रांग पाहा"],
    original:["Original queue dashboard (English)","पुराना कतार डैशबोर्ड (अंग्रेज़ी)","মূল সারি ড্যাশবোর্ড (ইংরেজি)","मूळ रांग डॅशबोर्ड (इंग्रजी)"],
    openDesk:["Open reception dashboard (English)","रिसेप्शन डैशबोर्ड खोलें (अंग्रेज़ी)","রিসেপশন ড্যাশবোর্ড খুলুন (ইংরেজি)","स्वागत कक्ष डॅशबोर्ड उघडा (इंग्रजी)"],
    invalid:["Check your email, password and role.","ईमेल, पासवर्ड और भूमिका जाँचें।","ইমেল, পাসওয়ার্ড ও ভূমিকা যাচাই করুন।","ईमेल, पासवर्ड आणि भूमिका तपासा."],
    roleError:["Choose the correct account role.","खाते की सही भूमिका चुनें।","অ্যাকাউন্টের সঠিক ভূমিকা বেছে নিন।","खात्याची योग्य भूमिका निवडा."],
    exists:["This email already has an account. Sign in.","इस ईमेल का खाता मौजूद है। साइन इन करें।","এই ইমেলে অ্যাকাউন্ট আছে। সাইন ইন করুন।","या ईमेलचे खाते आहे. साइन इन करा."],
    failure:["This action could not be completed. Please try again.","यह काम पूरा नहीं हुआ। फिर कोशिश करें।","কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।","ही क्रिया पूर्ण झाली नाही. पुन्हा प्रयत्न करा."],
    missing:["Token not found. Check the number on your slip.","टोकन नहीं मिला। पर्ची पर नंबर जाँचें।","টোকেন পাওয়া যায়নি। স্লিপের নম্বর দেখুন।","टोकन सापडले नाही. पावतीवरील क्रमांक तपासा."],
    waiting:["Waiting","प्रतीक्षा में","অপেক্ষায়","प्रतीक्षेत"],
    calling:["Your turn now","अब आपकी बारी है","এখন আপনার পালা","आता तुमची पाळी"],
    completed:["Consultation completed","परामर्श पूरा हुआ","পরামর্শ শেষ","तपासणी पूर्ण झाली"],
    ahead:["Patients ahead:","आपसे पहले मरीज़:","আপনার আগে রোগী:","आधीचे रुग्ण:"],
    wait:["Estimated wait:","अनुमानित प्रतीक्षा:","আনুমানিক অপেক্ষা:","अंदाजे प्रतीक्षा:"],
    minutes:["minutes","मिनट","মিনিট","मिनिटे"],
    room:["Go to","यहाँ जाएँ:","এখানে যান:","येथे जा:"]
  };
  const picker = document.getElementById("language");
  picker.replaceChildren(...Object.entries(languages).map(([code,label]) => new Option(label,code)));
  const saved = localStorage.getItem("clinic_language");
  picker.value = Object.hasOwn(languages,saved) ? saved : "en";
  function get(key) { return words[key]?.[Object.keys(languages).indexOf(picker.value)] ?? key; }
  function render() {
    document.documentElement.lang = picker.value;
    document.title = get("clinic");
    document.querySelectorAll("[data-msg]").forEach(el => el.textContent = get(el.dataset.msg));
  }
  picker.onchange = () => {
    localStorage.setItem("clinic_language",picker.value);
    window.dispatchEvent(new Event("clinic_language_changed"));
  };
  return {get,render};
})();
