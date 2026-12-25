import { distance } from './smart';

// Fold only within a curated set. A global b/v substitution breaks names.
function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/^[bw]/, 'v')
    .replace(/sh/g, 's')
    .replace(/aa+/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/([aeiou])\1+/g, '$1');
}
const lexicon = [
  'विषय vishay visay vishya visaya vishaye vishai vishy',
  'विषयक vishayak visyak',
  'उपर्युक्त uparyukt uparyukta uparyuk uproykt upryukt',
  'उपरोक्त uprokt uparokt uparokta',
  'उपयुक्त upyukt upyukta upayukt upayukta',
  'उक्त ukt ukta',
  'कहना kehna kahna kahana kehana khna',
  'कहने kehne kahne kahane',
  'संबंध sambandh sambhandh samband sambndh sambadh sambandha samvandh sambandhh',
  'संबंधित sambandhit sambndhit sambandit sambhandhit',
  'संदर्भ sandarbh sandrbh sandarv sandarbhh',
  'संदर्भित sandarbhit sandrbhit',
  'सूचित suchit soochit sucit',
  'सूचना suchna soochana suchana',
  'निवेदन nivedan nivedn niwedan nivedana',
  'सविनय savinay sabinay svinay',
  'अनुरोध anurodh anurod anurodha anrodh',
  'अनुमति anumati anumti',
  'अनुमोदन anumodan anumodn',
  'आवेदन aavedan awedan avedan aavedn awedn avedn',
  'आवश्यक avashyak awasyak avshyak avasyak awashyak avashayak',
  'कार्रवाई karwai karrawai karravai karyavai',
  'कार्यवाही karyawahi karyavahi karywahi',
  'कृपया kripya kripaya kirpya krpya',
  'प्रार्थना prarthna prarthana parthna',
  'प्रेषित preshit presit prehsit',
  'सत्यापन satyapan satyapn',
  'संलग्न sanlagn sanlagna sanlagan salagn',
  'स्वीकृति swikriti svikriti swikrti',
  'अवकाश avkash avakash awkas',
  'प्रदान pradan pradaan',
  'महोदय mahoday mhoday',
  'कार्यालय karyalay karyalaya karyaly',
  'दिनांक dinank dinaank',
  'जिलाधिकारी jiladhikari jilaadhikari ziladhikari',
  'निदेशानुसार nideshanusar nidesanusaar',
  'निर्देशानुसार nirdeshanusar nirdeshanusaar',
  'उपरोक्तानुसार uproktanusar uparoktanusar',
  'कृपा kripa krpa kirpa',
  'प्रतिलिपि pratilipi pratilpi',
  'अनुसार anusar anusaar',
  'उपर्युक्त uparyukth',
];
const direct = new Map<string, string>(),
  variants = new Map<string, string>();
for (const row of lexicon) {
  const [text, ...forms] = row.split(' ');
  for (const form of forms) {
    direct.set(form, text);
    variants.set(fold(form), text);
  }
}
// Only allow typo-based overrides where the previous word supports the reading.
const expected: Record<string, string[]> = {
  उपर्युक्त: ['विषय'],
  उपयुक्त: ['विषय'],
  उपरोक्त: ['विषय'],
  उक्त: ['विषय'],
  सविनय: ['निवेदन'],
  आपसे: ['अनुरोध', 'निवेदन'],
  कृपया: ['आवश्यक'],
  आवश्यक: ['कार्रवाई', 'कार्यवाही'],
  अवकाश: ['प्रदान'],
  के: ['संबंध', 'संदर्भ'],
  में: ['कहना', 'निवेदन', 'सूचित'],
};
export function officeWord(key: string, context: string) {
  const word = direct.get(key);
  if (word) return word;
  if (key.length < 4 || key.length > 18) return;
  const prev = context.slice(-35).trim().split(/\s+/).at(-1) ?? '';
  if (['kaha', 'kahan', 'kahaun', 'kaise', 'sath', 'sabhi'].includes(key))
    return;
  const normalized = fold(key);
  const possible = expected[prev] ?? [];
  const folded = variants.get(normalized);
  if (
    folded &&
    (possible.includes(folded) || !/^[bw]/.test(key) || folded === 'विषय')
  )
    return folded;
  if (!possible.length) return;
  let best = 1.01,
    choice;
  for (const [form, target] of variants) {
    if (
      !possible.includes(target) ||
      Math.abs(form.length - normalized.length) > 1 ||
      form[0] !== normalized[0]
    )
      continue;
    const score = distance(normalized, form);
    if (score < best) {
      best = score;
      choice = target;
    }
  }
  return choice;
}
