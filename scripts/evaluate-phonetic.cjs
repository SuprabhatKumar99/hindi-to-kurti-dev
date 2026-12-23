/* eslint-disable @typescript-eslint/no-require-imports -- accepts CommonJS modules from CLI */
const {candidates,transliterate}=require(process.argv[2]);
const {vocabulary}=require(process.argv[3]);
const sentences=`mera bharat mahan hai|मेरा भारत महान है
aap kaise hain|आप कैसे हैं
hindi bhasha|हिंदी भाषा
mera naam ram hai|मेरा नाम राम है
aaj baithak hai|आज बैठक है
kal vidyalaya jana hai|कल विद्यालय जाना है
kripaya patra likho|कृपया पत्र लिखो
sadar nivedan hai|सादर निवेदन है
adhyaksh ka aadesh|अध्यक्ष का आदेश
rajya sarkar|राज्य सरकार
hum ghar jao|हम घर जाओ
pani aur chai|पानी और चाय
mata aur pita|माता और पिता
shiksha ka adhikar|शिक्षा का अधिकार
samay par aao|समय पर आओ
sachiv ka patra|सचिव का पत्र
gram panchayat|ग्राम पंचायत
naya niyam|नया नियम
sahi uttar|सही उत्तर
pariksha ka parinam|परीक्षा का परिणाम
sarkari karyalaya|सरकारी कार्यालय
avashyak suchana|आवश्यक सूचना
pradhan mantri|प्रधान मंत्री
rashtriya bhasha|राष्ट्रीय भाषा
swatantrata aur samman|स्वतंत्रता और सम्मान
shubh janmadin|शुभ जन्मदिन
aap ka swagat hai|आप का स्वागत है
bahut dhanyavad|बहुत धन्यवाद
kisan aur krishi|किसान और कृषि
jai bharat|जय भारत`.split('\n').map(s=>s.split('|'));
const top=vocabulary.filter(([r,h])=>candidates(r)[0].text===h).length;const coverage=vocabulary.filter(([r,h])=>candidates(r).some(c=>c.text===h)).length;console.log(JSON.stringify({words:vocabulary.length,top,coverage,sentences:sentences.length,exact:sentences.filter(([r,h])=>transliterate(r)===h).length},null,2));
