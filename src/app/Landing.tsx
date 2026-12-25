import { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
  FileText,
  ScanText,
  ArrowLeftRight,
  Keyboard,
  Download,
  PenLine,
  ShieldCheck,
} from 'lucide-react';
import { useEffect } from 'react';
import { OfflineStatus } from './OfflineStatus';
import './landing.css';

const examples = ['mera bharat mahan hai', 'aap kaise hain', 'namaste'];
export function Landing({ hi, toggle }: { hi: boolean; toggle: () => void }) {
  const [input, write] = useState(examples[0]);
  const [copied, feedback] = useState('');
  const [output, render] = useState('मेरा भारत महान है');
  useEffect(() => {
    if (input === examples[0]) {
      render('मेरा भारत महान है');
      return;
    }
    let current = true;
    void import('../features/transliteration/engine')
      .then((m) => {
        if (current) render(m.transliterate(input));
      })
      .catch(() => {
        if (current) render('Try again after offline setup');
      });
    return () => {
      current = false;
    };
  }, [input]);
  const result = useRef<HTMLOutputElement>(null);
  const tools = useRef<HTMLElement>(null),
    guide = useRef<HTMLElement>(null);
  const t = (english: string, hindi: string) => (hi ? hindi : english);
  function change(s: string) {
    render('');
    write(s);
    feedback('');
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      feedback('✓');
    } catch {
      if (result.current)
        window.getSelection()?.selectAllChildren(result.current);
      feedback(t('Select and copy the result', 'पाठ चुनें और कॉपी करें'));
    }
  }
  const entries = [
    [
      '#/',
      'Quick typing',
      'त्वरित टाइपिंग',
      'Type with Hindi and English word suggestions.',
      'छोटे संदेश लिखें और हिंदी शब्द चुनें।',
      Keyboard,
    ],
    [
      '#/studio?panel=templates',
      'Letters & forms',
      'पत्र और आवेदन',
      'Start with one of 19 editable office templates.',
      '१९ कार्यालय प्रारूपों में से चुनें।',
      FileText,
    ],
    [
      '#/studio?panel=ocr',
      'PDF, Word & image OCR',
      'पीडीएफ, वर्ड और चित्र',
      'Review text and export a Kruti Dev 010 or 011 Word file.',
      'पाठ जाँचें और कृति देव 010 में सहेजें।',
      ScanText,
    ],
    [
      '#/unicode',
      'Font converter',
      'फ़ॉन्ट कनवर्टर',
      'Convert between Unicode Hindi and Kruti Dev 010.',
      'यूनिकोड और कृति देव 010 के बीच बदलें।',
      ArrowLeftRight,
    ],
  ] as const;
  return (
    <div className="landing" lang={hi ? 'hi' : 'en'}>
      <div className="lpWrap">
        <div className="lpNav">
          <a className="lpLogo" href="#/welcome">
            <b>हि</b>HindiType
          </a>
          <div className="lpLinks">
            <button onClick={() => tools.current?.scrollIntoView()}>
              {t('Tools', 'साधन')}
            </button>
            <button onClick={() => guide.current?.scrollIntoView()}>
              {t('Getting started', 'शुरुआत')}
            </button>
            <a href="#/help">{t('Help', 'सहायता')}</a>
          </div>
          <button className="lpLang" onClick={toggle}>
            {t('हिंदी', 'English')}
          </button>
          <a className="lpDash" href="#/home">
            {t('My workspace', 'मेरा कार्यक्षेत्र')} <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="lpHero">
          <div>
            <div className="lpLabel">
              <i />
              {t('OFFLINE HINDI WRITING', 'ऑफ़लाइन हिंदी लेखन')}
            </div>
            <h1>
              {t('Write in Hindi', 'हिंदी लिखें')}
              <br />
              <em>{t('as you speak.', 'जैसे आप बोलते हैं।')}</em>
            </h1>
            <p>
              {t(
                'Type Hindi with your English keyboard. Draft a letter, turn a photo into text, or save a document as Word or PDF.',
                'अंग्रेज़ी कीबोर्ड से हिंदी लिखें। पत्र बनाएँ, फ़ोटो से पाठ निकालें और Word या PDF में सहेजें।',
              )}
            </p>
            <div className="lpActions">
              <a href="#/studio">
                {t('Open Hindi Writer', 'हिंदी लेखक खोलें')}
                <ArrowRight size={19} />
              </a>
              <a href="#/">
                {t('Quick typing', 'त्वरित टाइपिंग')}
                <Keyboard size={18} />
              </a>
            </div>
            <div className="lpPrivacy">
              <ShieldCheck size={17} />
              {t(
                'No account needed. Your documents stay on this device.',
                'बिना खाते के काम करें। दस्तावेज़ इसी डिवाइस पर रहते हैं।',
              )}
            </div>
          </div>
          <div className="lpStage">
            <div className="lpDemo">
              <div className="lpDemoTop">
                <b>
                  <PenLine size={17} />
                  {t('Try it here', 'यहाँ आज़माएँ')}
                </b>
                <span>ABC → अ</span>
              </div>
              <label htmlFor="demo">
                {t('Type in Roman Hindi', 'रोमन हिंदी में लिखें')}
              </label>
              <input
                id="demo"
                value={input}
                maxLength={120}
                spellCheck={false}
                onFocus={(e) => e.target.select()}
                onChange={(e) => change(e.target.value)}
                placeholder="namaste"
              />
              <div className="lpResult">
                <output ref={result} lang="hi" htmlFor="demo">
                  {output || '…'}
                </output>
                <button
                  aria-label={t('Copy Hindi', 'हिंदी कॉपी करें')}
                  disabled={!output}
                  onClick={copy}
                >
                  {copied === '✓' ? <Check size={20} /> : <Copy size={19} />}
                </button>
              </div>
              <div className="lpExamples">
                {examples.map((s) => (
                  <button
                    key={s}
                    onClick={() => change(s)}
                    aria-pressed={input === s}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <small role="status">
                {copied === '✓'
                  ? t('Copied to clipboard', 'कॉपी हो गया')
                  : copied ||
                    t(
                      'A live preview. Copy the result to keep it.',
                      'यह पूर्वावलोकन है। रखने के लिए पाठ कॉपी करें।',
                    )}
              </small>
            </div>
          </div>
        </div>
        <section className="lpTools" ref={tools}>
          <h2>{t('What are you working on?', 'आप क्या करना चाहते हैं?')}</h2>
          <div>
            {entries.map(([href, en, h, desc, d, Icon]) => (
              <a href={href} key={en}>
                <div>
                  <Icon size={24} />
                  <ArrowUpRight size={18} />
                </div>
                <h3>{t(en, h)}</h3>
                <p>{t(desc, d)}</p>
              </a>
            ))}
          </div>
        </section>
        <section className="lpGuide" ref={guide}>
          <div>
            <div className="lpLabel">
              <Download size={16} />
              {t('GETTING STARTED', 'शुरुआत')}
            </div>
            <h2>{t('Write offline, too.', 'ऑफ़लाइन भी लिखें।')}</h2>
            <OfflineStatus />
          </div>
          <ol>
            <li>
              {t(
                'Open the site online once. Wait for “Offline assets ready”, then reload.',
                'पहली बार इंटरनेट से खोलें। “Offline assets ready” दिखने पर फिर लोड करें।',
              )}
            </li>
            <li>
              {t(
                'In Hindi Writer, type namaste and press Space. Use English mode for names or addresses.',
                'हिंदी लेखक में namaste लिखकर स्पेस दबाएँ। नाम और पते के लिए English चुनें।',
              )}
            </li>
            <li>
              {t(
                'Save your work. Download a backup before clearing site data or changing devices.',
                'काम सहेजें। ब्राउज़र डेटा हटाने या डिवाइस बदलने से पहले बैकअप लें।',
              )}{' '}
              <a href="#/documents">{t('My documents', 'मेरे दस्तावेज़')} ↗</a>
            </li>
          </ol>
        </section>
        <details className="lpRelease">
          <summary>
            {t(
              'Version 2.2 Beta · Changes and limitations',
              'संस्करण 2.2 Beta · बदलाव और सीमाएँ',
            )}
          </summary>
          <p>
            {t(
              'Type kala for काला, kalaa for कला or kal for कल. Choose another spelling to remember it locally.',
              'काला के लिए kala, कला के लिए kalaa और कल के लिए kal लिखें।',
            )}
          </p>
          <p>
            {t(
              'Files do not sync between devices. Review spelling and scanned text. Direct PDF downloads contain page images. For selectable text, try Print / PDF instead. Some controls are English only.',
              'फ़ाइलें दूसरे डिवाइस पर अपने आप नहीं जातीं। वर्तनी और स्कैन की जाँच करें। PDF डाउनलोड में पृष्ठ चित्र होते हैं। पाठ चुनने के लिए Print / PDF आज़माएँ। कुछ विकल्प केवल अंग्रेज़ी में हैं।',
            )}
          </p>
        </details>
        <div className="lpFooter">
          <b>HindiType 2.2 Beta</b>
          <a href="#/practice">{t('Typing practice', 'अभ्यास')}</a>
          <a href="#/help">{t('Help & privacy', 'सहायता और गोपनीयता')}</a>
        </div>
      </div>
    </div>
  );
}
