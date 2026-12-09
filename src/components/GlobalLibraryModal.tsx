import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Download,
  Globe,
  HardDrive,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { BookFormat, LibraryBook } from "../data/tavisLibrary";
import { CONTINENTS, GLOBAL_LANGUAGES } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { LOCAL_ASSETS } from "../assets/localAssets";

interface GlobalLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  books: LibraryBook[];
  offlineBooks: LibraryBook[];
  isOnline: boolean;
  currencyCode: string;
  targetLanguage: string;
  commissionPct: number;
  ownerId: string;
  authorDefaultName: string;
  onPublishBook: (book: LibraryBook) => Promise<void> | void;
  onSaveOffline: (book: LibraryBook) => Promise<void> | void;
  onRemoveOffline: (bookId: string) => Promise<void> | void;
  onBuyBookEscrow: (book: LibraryBook) => void;
}

const COVER_OPTIONS = [
  {
    label: "Sovereign Trade Gold",
    url: LOCAL_ASSETS.vipSaffronLuxury,
  },
  {
    label: "Engineering & Solar",
    url: LOCAL_ASSETS.videoCraftsmanSolarB,
  },
  {
    label: "Heritage & Arts",
    url: LOCAL_ASSETS.videoArtisanCeramicsB,
  },
  {
    label: "Industrial Textiles",
    url: LOCAL_ASSETS.videoFactoryTextilesB,
  },
];

export const GlobalLibraryModal: React.FC<GlobalLibraryModalProps> = ({
  isOpen,
  onClose,
  books,
  offlineBooks,
  isOnline,
  currencyCode,
  targetLanguage,
  commissionPct,
  ownerId,
  authorDefaultName,
  onPublishBook,
  onSaveOffline,
  onRemoveOffline,
  onBuyBookEscrow,
}) => {
  const [activeTab, setActiveTab] = useState<"browse" | "offline" | "publish">("browse");
  const [searchText, setSearchText] = useState("");
  const [accessFilter, setAccessFilter] = useState<"all" | "free" | "paid">("all");
  const [readingBook, setReadingBook] = useState<LibraryBook | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [readerTheme, setReaderTheme] = useState<"paper" | "sepia" | "night">("paper");
  const [readerFontPx, setReaderFontPx] = useState(16);
  const [translatedChapters, setTranslatedChapters] = useState<Record<string, string>>({});
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);
  const [readerNotice, setReaderNotice] = useState<string | null>(null);

  // Publish Form State
  const [libraryName, setLibraryName] = useState("My Global Knowledge Library");
  const [authorName, setAuthorName] = useState(authorDefaultName || "Scholar & Author");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Education & Vocational Skills");
  const [format, setFormat] = useState<BookFormat>("PDF E-Book");
  const [language, setLanguage] = useState(targetLanguage || "English");
  const [continent, setContinent] = useState("Asia");
  const [isFreeOpenAccess, setIsFreeOpenAccess] = useState(false);
  const [priceUsd, setPriceUsd] = useState(8);
  const [coverImageUrl, setCoverImageUrl] = useState(COVER_OPTIONS[0].url);
  const [summary, setSummary] = useState("");
  const [chapter1Title, setChapter1Title] = useState("Chapter 1: Core Principles");
  const [chapter1Content, setChapter1Content] = useState("");
  const [chapter2Title, setChapter2Title] = useState("Chapter 2: Practical Field Guide");
  const [chapter2Content, setChapter2Content] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);

  const offlineIds = useMemo(() => new Set(offlineBooks.map((b) => b.id)), [offlineBooks]);

  const filteredBooks = useMemo(() => {
    const base = !isOnline ? offlineBooks : books;
    const needle = searchText.trim().toLowerCase();
    return base.filter((b) => {
      if (accessFilter === "free" && !b.isFreeOpenAccess && b.priceUsd > 0) return false;
      if (accessFilter === "paid" && (b.isFreeOpenAccess || b.priceUsd <= 0)) return false;
      if (!needle) return true;
      return `${b.title} ${b.authorName} ${b.libraryName} ${b.subject} ${b.language}`
        .toLowerCase()
        .includes(needle);
    });
  }, [books, offlineBooks, isOnline, searchText, accessFilter]);

  if (!isOpen) return null;

  const openBookReader = (book: LibraryBook) => {
    setReadingBook(book);
    setActiveChapterIdx(0);
    setReaderNotice(null);
  };

  const handleTranslateChapter = async (book: LibraryBook, chapterIdx: number) => {
    const chapter = book.chapters[chapterIdx];
    if (!chapter) return;
    if (!isOnline) {
      setReaderNotice("Device is offline — showing your saved offline text.");
      return;
    }
    const cacheKey = `${book.id}_${chapterIdx}_${targetLanguage}`;
    setTranslatingKey(cacheKey);
    setReaderNotice(null);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `${chapter.title}\n\n${chapter.content}`,
          targetLanguage,
          context: "digital library book chapter",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Translation failed");
      setTranslatedChapters((prev) => ({
        ...prev,
        [cacheKey]: data.translatedText || chapter.content,
      }));
    } catch (err) {
      setReaderNotice(err instanceof Error ? err.message : "Could not translate chapter right now.");
    } finally {
      setTranslatingKey(null);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !chapter1Content.trim()) return;
    setPublishing(true);
    setPublishFeedback(null);
    try {
      const chapters = [
        { title: chapter1Title.trim() || "Chapter 1", content: chapter1Content.trim() },
      ];
      if (chapter2Content.trim()) {
        chapters.push({
          title: chapter2Title.trim() || "Chapter 2",
          content: chapter2Content.trim(),
        });
      }
      const newBook: LibraryBook = {
        id: `book_${Date.now()}`,
        ownerId: ownerId || "tavis_author",
        libraryName: libraryName.trim() || "TAVIS Personal Library",
        authorName: authorName.trim() || authorDefaultName || "Author",
        title: title.trim(),
        subject: subject.trim() || "General Knowledge",
        format,
        language,
        continent,
        priceUsd: isFreeOpenAccess ? 0 : Math.max(1, Number(priceUsd) || 1),
        isFreeOpenAccess,
        pagesCount: Math.max(12, chapters.length * 24),
        verifiedByFounder: false,
        coverImageUrl,
        summary:
          summary.trim() ||
          `${format} published directly in ${libraryName.trim()} (${language}) with offline reading support.`,
        chapters,
      };
      await onPublishBook(newBook);
      setTitle("");
      setSummary("");
      setChapter1Content("");
      setChapter2Content("");
      setPublishFeedback(`"${newBook.title}" is now live in the Global Library & Offline Store!`);
      setActiveTab("browse");
    } finally {
      setPublishing(false);
    }
  };

  const readerThemeClass =
    readerTheme === "night"
      ? "bg-slate-950 text-slate-100 border-slate-800"
      : readerTheme === "sepia"
      ? "bg-amber-50 text-amber-950 border-amber-200"
      : "bg-white text-slate-900 border-slate-200";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                TAVIS Global Library &amp; Offline Book Store
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Create personal libraries · Read 100% offline · Sell globally ({commissionPct}% Escrow fee)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-300">
              {isOnline ? "Cloud Connected" : "Offline Mode · Local Vault"}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Close Global Library"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        {!readingBook && (
          <div className="px-5 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("browse")}
                className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  activeTab === "browse"
                    ? "bg-slate-950 text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                Explore Books ({books.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("offline")}
                className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "offline"
                    ? "bg-emerald-700 text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Offline Shelf ({offlineBooks.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("publish")}
                className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "publish"
                    ? "bg-blue-600 text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Personal Library &amp; Publish</span>
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {publishFeedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{publishFeedback}</span>
            </div>
          )}

          {/* Built-in Interactive Offline + AI Reader View */}
          {readingBook ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <button
                    type="button"
                    onClick={() => setReadingBook(null)}
                    className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    &larr; Back to Library Catalog
                  </button>
                  <h3 className="font-display text-lg font-extrabold text-slate-950 mt-1">
                    {readingBook.title}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {readingBook.libraryName} · {readingBook.authorName} · {readingBook.format}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-slate-200 overflow-hidden text-xs">
                    {(["paper", "sepia", "night"] as const).map((theme) => (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => setReaderTheme(theme)}
                        className={`px-2.5 py-1.5 font-semibold capitalize cursor-pointer ${
                          readerTheme === theme
                            ? "bg-slate-950 text-white"
                            : "bg-white text-slate-700"
                        }`}
                      >
                        {theme}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setReaderFontPx((p) => Math.max(13, p - 2))}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderFontPx((p) => Math.min(24, p + 2))}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
                  >
                    A+
                  </button>
                  {offlineIds.has(readingBook.id) ? (
                    <button
                      type="button"
                      onClick={() => void onRemoveOffline(readingBook.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Saved Offline</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onSaveOffline(readingBook)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save for Offline Reading</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Chapter Switcher + AI Translate */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {readingBook.chapters.map((ch, idx) => (
                    <button
                      key={ch.title}
                      type="button"
                      onClick={() => setActiveChapterIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        activeChapterIdx === idx
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                      }`}
                    >
                      {ch.title}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleTranslateChapter(readingBook, activeChapterIdx)}
                  disabled={
                    translatingKey === `${readingBook.id}_${activeChapterIdx}_${targetLanguage}`
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {translatingKey === `${readingBook.id}_${activeChapterIdx}_${targetLanguage}` ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>Translate Chapter ({targetLanguage})</span>
                </button>
              </div>

              {readerNotice && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {readerNotice}
                </p>
              )}

              {/* Chapter Text Surface */}
              {readingBook.chapters[activeChapterIdx] && (
                <article
                  className={`p-6 sm:p-8 rounded-2xl border space-y-4 leading-relaxed transition-colors ${readerThemeClass}`}
                  style={{ fontSize: `${readerFontPx}px` }}
                >
                  <h4 className="font-display font-bold text-xl">
                    {readingBook.chapters[activeChapterIdx].title}
                  </h4>
                  <p className="whitespace-pre-line">
                    {translatedChapters[
                      `${readingBook.id}_${activeChapterIdx}_${targetLanguage}`
                    ] || readingBook.chapters[activeChapterIdx].content}
                  </p>
                </article>
              )}

              {!readingBook.isFreeOpenAccess && readingBook.priceUsd > 0 && (
                <div className="p-4 rounded-2xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="font-bold text-amber-300 block">
                      Support Author &amp; Unlock Complete Edition
                    </span>
                    <span className="text-slate-300">
                      Protected by TAVIS 256-bit Safe Escrow · Only {commissionPct}% platform fee
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBuyBookEscrow(readingBook)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Buy {readingBook.format} · {formatMoney(readingBook.priceUsd, currencyCode)}
                    </span>
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === "publish" ? (
            <form onSubmit={handleCreateBook} className="space-y-4 max-w-3xl mx-auto">
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-center gap-3 text-xs text-blue-950">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Publish physical books, PDF e-books, religious/academic texts, or courses under your
                  own library name across 7 continents with instant Safe Escrow checkout.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Personal Library Name
                  </label>
                  <input
                    type="text"
                    required
                    value={libraryName}
                    onChange={(e) => setLibraryName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Author / Teacher Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Book / Course Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Complete Digital Tailoring & Pattern Design Handbook"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as BookFormat)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="PDF E-Book">PDF E-Book</option>
                    <option value="Physical + E-Book">Physical + E-Book</option>
                    <option value="Course Pack">Course Pack</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {GLOBAL_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Continent</label>
                  <select
                    value={continent}
                    onChange={(e) => setContinent(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFreeOpenAccess}
                    onChange={(e) => setIsFreeOpenAccess(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Publish as Free Open-Access (Students &amp; Rural Offline Readers)</span>
                </label>
                {!isFreeOpenAccess && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700">Price (USD):</span>
                    <input
                      type="number"
                      min={1}
                      value={priceUsd}
                      onChange={(e) => setPriceUsd(Number(e.target.value) || 1)}
                      className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                    />
                  </div>
                )}
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Cover Visual Theme
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {COVER_OPTIONS.map((c) => (
                    <button
                      key={c.url}
                      type="button"
                      onClick={() => setCoverImageUrl(c.url)}
                      className={`p-2 rounded-xl border text-left text-xs cursor-pointer ${
                        coverImageUrl === c.url
                          ? "border-blue-600 bg-blue-50 font-bold text-blue-950"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <img
                        src={c.url}
                        alt={c.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-14 object-cover rounded-lg mb-1"
                      />
                      <span className="block truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Summary / Synopsis
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Short description for readers across 7 continents"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={chapter1Title}
                  onChange={(e) => setChapter1Title(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
                <textarea
                  rows={4}
                  required
                  value={chapter1Content}
                  onChange={(e) => setChapter1Content(e.target.value)}
                  placeholder="Paste or write Chapter 1 content here so students can save & read offline..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={chapter2Title}
                  onChange={(e) => setChapter2Title(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
                <textarea
                  rows={3}
                  value={chapter2Content}
                  onChange={(e) => setChapter2Content(e.target.value)}
                  placeholder="Optional Chapter 2 content..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={publishing}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                {publishing ? "Publishing..." : "Publish to TAVIS Global Library"}
              </button>
            </form>
          ) : activeTab === "offline" ? (
            <div className="space-y-4">
              {!isOnline && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>
                    Offline Active: All saved books below work 100% locally with zero internet required.
                  </span>
                </div>
              )}

              {offlineBooks.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
                  <HardDrive className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-900">Your Offline Shelf is empty</p>
                  <p className="text-xs text-slate-600">
                    Tap &ldquo;Save for Offline Reading&rdquo; on any book to store full chapters in
                    your device vault for zero-data reading.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {offlineBooks.map((book) => (
                    <div
                      key={book.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex gap-4"
                    >
                      <img
                        src={book.coverImageUrl}
                        alt={book.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-28 object-cover rounded-xl shrink-0 bg-slate-200"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-semibold text-emerald-700 block truncate">
                            Stored Locally · {book.format}
                          </span>
                          <h4 className="font-display text-sm font-bold text-slate-950 line-clamp-2 mt-0.5">
                            {book.title}
                          </h4>
                          <p className="text-xs text-slate-600 truncate">{book.authorName}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openBookReader(book)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-950 text-white text-xs font-bold cursor-pointer"
                          >
                            Read Offline
                          </button>
                          <button
                            type="button"
                            onClick={() => void onRemoveOffline(book.id)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Search title, library, scholar, or subject..."
                    className="w-full bg-transparent text-xs text-slate-950 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(["all", "free", "paid"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setAccessFilter(mode)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                        accessFilter === mode
                          ? "bg-slate-950 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {mode === "all" ? "All" : mode === "free" ? "Free Open Access" : "Paid Editions"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBooks.map((book) => {
                  const saved = offlineIds.has(book.id);
                  return (
                    <div
                      key={book.id}
                      className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-36 bg-slate-100">
                          <img
                            src={book.coverImageUrl}
                            alt={book.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                          <div className="absolute bottom-2.5 left-3 right-3 text-white">
                            <span className="text-[11px] font-semibold text-amber-300 block truncate">
                              {book.libraryName}
                              {book.verifiedByFounder ? " · Founder Verified" : ""}
                            </span>
                            <h3 className="font-display text-sm font-bold line-clamp-2">
                              {book.title}
                            </h3>
                          </div>
                        </div>

                        <div className="p-4 space-y-2">
                          <p className="text-xs text-slate-600 font-medium">
                            {book.authorName} · {book.language} · {book.pagesCount} pages
                          </p>
                          <p className="text-xs text-slate-700 line-clamp-2">{book.summary}</p>
                        </div>
                      </div>

                      <div className="p-4 pt-0 space-y-2">
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                          <span className="font-semibold text-slate-600">{book.format}</span>
                          <span className="font-mono-num font-extrabold text-slate-950">
                            {book.isFreeOpenAccess || book.priceUsd === 0
                              ? "FREE OPEN ACCESS"
                              : formatMoney(book.priceUsd, currencyCode)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openBookReader(book)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                          >
                            Read Now
                          </button>

                          {saved ? (
                            <button
                              type="button"
                              onClick={() => void onRemoveOffline(book.id)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Offline Ready</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void onSaveOffline(book)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Save Offline</span>
                            </button>
                          )}
                        </div>

                        {!book.isFreeOpenAccess && book.priceUsd > 0 && (
                          <button
                            type="button"
                            onClick={() => onBuyBookEscrow(book)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>1-Tap Safe Escrow Buy</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
