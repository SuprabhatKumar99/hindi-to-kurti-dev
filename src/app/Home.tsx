import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { list } from '../features/documents/storage';
import type { Doc } from '../features/documents/model';
import { backup } from '../features/documents/backup';
import { download } from '../features/documents/export';
import { FileText, ScanText, FileStack, Calculator } from 'lucide-react';
export function Home({ hi }: { hi: boolean }) {
  const [docs, set] = useState<Doc[]>([]),
    [query, search] = useState(''),
    [status, tell] = useState(''),
    [space, estimate] = useState<StorageEstimate>({});
  const [sample, type] = useState('');
  useEffect(() => {
    void list()
      .then((d) =>
        set(
          d
            .filter((x) => !x.deleted)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        ),
      )
      .catch((e) => tell(String(e)));
    void navigator.storage
      ?.estimate?.()
      .then(estimate)
      .catch(() => {});
  }, []);
  const results = docs
    .filter((d) =>
      (d.title + ' ' + d.text).toLowerCase().includes(query.toLowerCase()),
    )
    .slice(0, 8);
  return (
    <section className="workspace home">
      <div className="eyebrow">HINDITYPE / 2.2 Beta</div>
      <h1>{hi ? 'आज क्या लिखना है?' : 'What would you like to write?'}</h1>
      <div className="cards">
        {(
          [
            ['', 'Hindi Writer', 'हिंदी लेखक', FileText],
            ['templates', 'Office templates', 'कार्यालय प्रारूप', FileStack],
            ['ocr', 'Import PDF, Word or image', 'पीडीएफ, वर्ड और चित्र', ScanText],
            ['tools', 'Number to words', 'अंक से शब्द', Calculator],
          ] as const
        ).map(([key, en, h, I]) => (
          <Link key={en} to={'/studio' + (key ? '?panel=' + key : '')}>
            <I size={22} />
            {hi ? h : en}
          </Link>
        ))}
      </div>
      <div className="homePanel">
        <h2>{hi ? 'हाल के दस्तावेज़' : 'Recent documents'}</h2>
        <input
          type="search"
          aria-label="Search all documents"
          placeholder={hi ? 'नाम या पाठ खोजें' : 'Search by title or text'}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {results.length ? (
          results.map((d) => (
            <Link
              key={d.id}
              onClick={() => sessionStorage.setItem('ht-open', d.id)}
              to="/studio"
            >
              {d.title || 'Untitled'}{' '}
              <small>
                {new Date(d.updatedAt).toLocaleDateString()} · v{d.revision}
              </small>
            </Link>
          ))
        ) : (
          <p>
            {hi
              ? 'कोई दस्तावेज़ नहीं मिला।'
              : 'No matching documents. Use Save in Hindi Writer to add one.'}
          </p>
        )}
      </div>
      <div className="homePanel">
        <h2>{hi ? 'लिखना सीखें' : 'Try phonetic typing'}</h2>
        <p>
          {hi
            ? 'namaste लिखकर स्पेस दबाएँ।'
            : 'Type namaste and press Space. Use Ctrl+/ in Writer to switch languages.'}
        </p>
        <input
          aria-label="Practice namaste"
          value={sample}
          onChange={(e) =>
            type(
              /^namaste\s$/i.test(e.target.value) ? 'नमस्ते' : e.target.value,
            )
          }
          placeholder="namaste"
        />
        {sample === 'नमस्ते' && <span role="status"> ✓ नमस्ते</span>}
      </div>
      <div className="homePanel">
        <h2>{hi ? 'स्थानीय संग्रह' : 'Device storage'}</h2>
        <p>
          {space.quota
            ? Math.round((space.usage ?? 0) / 1048576) +
              ' MB / ' +
              Math.round(space.quota / 1048576) +
              ' MB for this browser origin'
            : ''}
        </p>
        {space.quota && (space.usage ?? 0) / space.quota > 0.8 && (
          <strong>Storage is almost full. Export a backup now.</strong>
        )}
        <p>
          {Date.now() - Number(localStorage.getItem('ht-backup') || 0) >
          604800000
            ? 'Keep a backup outside this browser.'
            : 'Backup requested within the last week.'}
        </p>
        <button
          className="tool"
          onClick={() =>
            void backup()
              .then(() => tell('Download requested'))
              .catch((e) => tell(String(e)))
          }
        >
          Backup documents & drafts
        </button>
        <button
          className="tool"
          onClick={async () => {
            try {
              tell(
                (await navigator.storage.persist())
                  ? 'Persistent storage granted'
                  : 'Permission unavailable. Keep external backups.',
              );
            } catch {
              tell('Storage protection unavailable');
            }
          }}
        >
          Request persistent storage
        </button>
        <Link to="/documents">Import backup</Link>
        <span role="status">{status}</span>
      </div>
    </section>
  );
}
export function Help() {
  const [note, set] = useState('');
  return (
    <section className="workspace home">
      <div className="eyebrow">HINDITYPE 2.2 Beta / HELP</div>
      <h1>Help & privacy · सहायता</h1>
      <div className="homePanel">
        <h2>Start writing</h2>
        <p>
          Hindi Writer → Hindi → type hum hai kon? to get हम हैं कौन? Use Space
          to convert, arrows to choose and Esc to keep English. Switch to
          English before pasting English. Select Tools for templates, OCR and
          numbers.
        </p>
        <p>
          हिंदी में लिखने के लिए रोमन अक्षरों में शब्द लिखकर स्पेस दबाएँ।
          दस्तावेज़ सुरक्षित करने के लिए Save चुनें।
        </p>
        <h2>Writer shortcuts</h2>
        <p>
          Ctrl+S saves, Ctrl+Shift+S saves as, Ctrl+O opens the saved document
          list, Ctrl+N starts a draft, Ctrl+P prints, Ctrl+/ switches language
          and Ctrl+Z undoes. Browsers may reserve some shortcuts.
        </p>
        <h2>Install and update</h2>
        <p>
          Open the site over HTTPS. Wait for Offline assets ready and reload
          before going offline. Use Install when offered or the browser menu’s
          install or Add to Home Screen option. Save work before updating.
        </p>
      </div>
      <div className="homePanel">
        <h2>Privacy & terms</h2>
        <p>
          Documents, OCR and typing suggestions are processed on your device.
          This app has no sign-in, analytics or document upload. The hosting
          provider receives ordinary asset requests. Other apps on the same
          origin may share browser storage. Avoid sensitive records on shared
          devices. Clearing browser data removes drafts, learning and saved
          files. Backups are readable JSON. Keep them private.
        </p>
        <p>
          Save in Writer updates one document. Save copy creates another. The
          five most recent saved versions are available in Tools. Backups
          restore documents and drafts as new copies and replace included typing
          preferences. Use Settings and typing controls to manage personal data.
        </p>
        <p>
          Review conversions, OCR and office templates before relying on them.
          No guarantee of accuracy or official acceptance. You retain
          responsibility for documents you create. Third-party assets retain
          their licences.
        </p>
        <a href="./notices/NOTICE.txt">Data and software notices</a>
      </div>
      <div className="homePanel">
        <h2>Report a problem</h2>
        <p>
          Describe the steps without private content. Download the report and
          share it with the site operator or repository Issues page.
        </p>
        <textarea
          aria-label="Feedback"
          value={note}
          onChange={(e) => set(e.target.value)}
        />
        <button
          className="tool"
          onClick={() =>
            download(new Blob(['HindiType 2.2 Beta\n' + note]), 'feedback.txt')
          }
        >
          Download feedback
        </button>
      </div>
    </section>
  );
}
