# HindiType 1.4 · Office letters

Open PDF, Word & image OCR from the landing page, or open Hindi Writer → Tools. Select a file up to 15 MB. Review the text before inserting it into your draft. Download Word exports just the reviewed text. To retain your edits after leaving this screen, insert and save first.

- PDF uses the embedded text when available. Short or unreadable pages are rendered locally and recognized one at a time. Up to 20 pages per file. Force OCR when a page combines selectable headers with scanned text or displays legacy codes. Split large files first. Password-protected PDFs, unusual fonts and very high-resolution images may fail.
- Word reads body paragraphs and table text from DOCX. Explicit Kruti Dev 010 and 011 runs are decoded. Inherited fonts, headers, images, footnotes and exact formatting are outside this importer. For binary DOC use Save As DOCX. For a scan inside Word, save as PDF.
- Mixed Hindi and English recognition is the default. Verify reference IDs, dates, amounts, addresses, handwritten corrections and strikeouts. Look at the original for signatures and stamps. Do not infer unclear digits.
- Kruti Dev 010 is a legacy encoding. The downloaded DOCX assigns the selected Kruti Dev font to Hindi runs and Arial to ordinary Latin runs. Install a licensed copy on the receiving computer. Other legacy mappings may be incompatible. The Unicode choices are Mangal, Nirmala UI, Hind and Noto Sans Devanagari. TXT and Writer use Unicode.
- Choose परिवहन विभाग • शिकायत का उत्तर under Documents & templates. Replace all bracketed fields. Shortcuts /vishay, /alok and /adar followed by Space insert formal phrases.

## Verification

After npm run build, serve dist locally at port 4391. Run node scripts/office-check.mjs /path/to/printed-hindi.pdf with Playwright Chromium installed. The script takes the browser offline, checks for Hindi in the scan, then round-trips synthetic mixed text through Word. Never commit the private input file.

For GitHub Pages, set Settings → Pages → Source to GitHub Actions. Deploy the source at repository root. Existing users should save work and accept the offline update before testing.
