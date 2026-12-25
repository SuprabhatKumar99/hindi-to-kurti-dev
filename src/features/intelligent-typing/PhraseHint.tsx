import { useState } from 'react';
import { candidates, type Preferences } from '../transliteration/engine';

const rules: [RegExp, string][] = [
  [
    /(?:^|\s)((?:(?:उपयुक्त|उपर्युक्त|उपरोक्त|उक्त|इस) )?विषय(?: के (?:संबंध|सन्दर्भ|संदर्भ))? में (?:कहना|निवेदन|अनुरोध) है(?: कि)?)$/,
    '$1',
  ],
  [
    /(?:^|\s)((?:इस|उक्त) (?:संबंध|संदर्भ) में (?:कहना|निवेदन|अनुरोध) है)$/,
    '$1 कि',
  ],
  [
    /(?:^|\s)((?:सविनय निवेदन|आपसे अनुरोध|आप से अनुरोध|मेरा निवेदन|नम्र निवेदन) है)$/,
    '$1 कि',
  ],
  [/(?:^|\s)((?:सूचित|अवगत) किया जाता है)$/, '$1 कि'],
  [/(?:^|\s)(कृपया आवश्यक (?:कार्रवाई|कार्यवाही))$/, '$1 करें'],
  [/(?:^|\s)(अवकाश प्रदान करने की कृपा)$/, '$1 करें'],
  [/(?:^|\s)(कृपया मेरे आवेदन पर विचार)$/, '$1 करें'],
  [/(?:^|\s)(सेवा में श्रीमान)$/, 'सेवा में, श्रीमान'],
];

export function phraseHint(left: string, prefs: Preferences) {
  const tail = left.slice(-250).match(/[A-Za-zऀ-ॿ \t]+$/u)?.[0];
  if (
    !tail ||
    !tail.includes(' ') ||
    left.lastIndexOf('[[') > left.lastIndexOf(']]')
  )
    return;
  const raw = tail.trimEnd();
  const token = raw.match(/[a-z]+$/i)?.[0] ?? '';
  if (
    token &&
    !/^(hai|he|hain|ki|kripa|kirpa|vichar|karwai|karyawahi|shriman)$/i.test(
      token,
    )
  )
    return;
  const text = (
    token
      ? raw.slice(0, -token.length) +
        candidates(token, prefs, raw.slice(0, -token.length))[0].text
      : raw
  ).replace(/[ \t]+/g, ' ');
  for (const [pattern, template] of rules) {
    const match = text.match(pattern);
    if (!match) continue;
    const phrase = match[1];
    const from = raw.match(
      new RegExp(
        '(?:[^ \\t]+[ \\t]+){' + (phrase.split(' ').length - 1) + '}[^ \\t]+$',
      ),
    )?.[0];
    if (!from) return;
    let result = template.replace('$1', phrase).replace('आप से', 'आपसे');
    if (phrase.includes('विषय')) {
      result = result.replace('विषय में', 'विषय के संबंध में');
      if (!result.endsWith(' कि')) result += ' कि';
    }
    const choices = [result];
    if (result.startsWith('उपयुक्त '))
      choices.push(result.replace('उपयुक्त', 'उपर्युक्त'));
    const options = choices.filter((s) => s !== phrase);
    if (options.length)
      return { source: from + tail.slice(raw.length), options };
  }
}

export function PhraseHint({
  left,
  prefs,
  apply,
}: {
  left: string;
  prefs: Preferences;
  apply: (source: string, value: string) => void;
}) {
  const [dismissed, dismiss] = useState<string | null>(null);
  if (dismissed === left) return null;
  const hint = phraseHint(left, prefs);
  if (!hint) return null;
  return (
    <div role="group" aria-label="Office phrase" className="officePhrase">
      <strong>पत्र सुझाव · Office wording</strong>
      <button
        type="button"
        aria-label="Dismiss office phrase"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => dismiss(left)}
      >
        ×
      </button>
      {hint.options.map((option) => (
        <button
          type="button"
          key={option}
          lang="hi"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply(hint.source, option + ' ')}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
