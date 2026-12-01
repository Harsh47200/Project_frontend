import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export interface LanguageOption {
  code: string;
  short: string;
  label: string;
  dir?: "ltr" | "rtl";
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", short: "EN", label: "English" },
  { code: "gu", short: "ગુજ", label: "ગુજરાતી (Gujarati)" },
  { code: "hi", short: "हिं", label: "हिन्दी (Hindi)" },
  { code: "mr", short: "मरा", label: "मराठी (Marathi)" },
  { code: "pa", short: "ਪੰ", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ta", short: "தமி", label: "தமிழ் (Tamil)" },
  { code: "te", short: "తె", label: "తెలుగు (Telugu)" },
  { code: "kn", short: "ಕ", label: "ಕನ್ನಡ (Kannada)" },
  { code: "gom", short: "कों", label: "कोंकणी (Konkani)" },
  { code: "bn", short: "বাং", label: "বাংলা (Bengali)" },
  { code: "es", short: "ES", label: "Español (Spanish)" },
  { code: "fr", short: "FR", label: "Français (French)" },
  { code: "ar", short: "AR", label: "العربية (Arabic)", dir: "rtl" },
];

interface LanguageContextValue {
  lang: string;
  setLang: (lang: string) => void;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  isTranslating: false,
});

const STORAGE_KEY = "mamta_lang";
const CACHE_PREFIX = "mamta_dyn_v1_";
const TRANSLATABLE_ATTRS = ["placeholder", "aria-label", "title"] as const;

function shouldSkipText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 2) return true;
  if (/^[\d\s.,₹+\-*/:;!?()•©🚨📧🔧📱⚙️]+$/.test(trimmed)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  if (/^\+?\d[\d\s-]{6,}$/.test(trimmed)) return true;
  return false;
}

function isExcludedElement(el: Element | null): boolean {
  if (!el) return true;
  const tag = el.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "IFRAME") {
    return true;
  }
  return Boolean(el.closest("[data-no-translate='true']"));
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<string>("en");
  const [isTranslating, setIsTranslating] = useState(false);

  const langRef = useRef<string>("en");
  const isApplyingRef = useRef(false);
  const originalTextMap = useRef(new WeakMap<Text, string>());
  const lastTranslatedTextMap = useRef(new WeakMap<Text, string>());
  const originalAttrMap = useRef(new WeakMap<Element, Record<string, string>>());
  const cacheRef = useRef<Record<string, Record<string, string>>>({});
  const inFlightRef = useRef<Set<string>>(new Set());
  const pendingTimerRef = useRef<number | null>(null);

  const getLangCache = (code: string): Record<string, string> => {
    if (cacheRef.current[code]) return cacheRef.current[code];
    try {
      const saved = window.localStorage.getItem(`${CACHE_PREFIX}${code}`);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, string>;
        cacheRef.current[code] = parsed;
        return parsed;
      }
    } catch {
      // Ignore invalid cache
    }
    cacheRef.current[code] = {};
    return cacheRef.current[code];
  };

  const saveLangCache = (code: string, dict: Record<string, string>) => {
    cacheRef.current[code] = dict;
    try {
      window.localStorage.setItem(`${CACHE_PREFIX}${code}`, JSON.stringify(dict));
    } catch {
      // Ignore storage quota errors
    }
  };

  const restoreOriginalDOM = useCallback(() => {
    isApplyingRef.current = true;
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;
      while (node) {
        const orig = originalTextMap.current.get(node);
        if (orig !== undefined && node.nodeValue !== orig) {
          node.nodeValue = orig;
        }
        lastTranslatedTextMap.current.delete(node);
        node = walker.nextNode() as Text | null;
      }

      document.querySelectorAll("[placeholder], [aria-label], [title]").forEach((el) => {
        const savedAttrs = originalAttrMap.current.get(el);
        if (!savedAttrs) return;
        for (const [attr, origVal] of Object.entries(savedAttrs)) {
          if (el.getAttribute(attr) !== origVal) {
            el.setAttribute(attr, origVal);
          }
        }
      });
    } finally {
      isApplyingRef.current = false;
    }
  }, []);

  const translatePage = useCallback(async (targetLang: string) => {
    if (targetLang === "en") {
      restoreOriginalDOM();
      return;
    }

    const dict = getLangCache(targetLang);
    const textNodes: { node: Text; orig: string }[] = [];
    const attrTargets: { el: Element; attr: string; orig: string }[] = [];
    const missingSet = new Set<string>();

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text | null;
    while (node) {
      if (!isExcludedElement(node.parentElement)) {
        const current = node.nodeValue ?? "";
        const lastApplied = lastTranslatedTextMap.current.get(node);

        let orig = originalTextMap.current.get(node);
        if (orig === undefined || (lastApplied !== undefined && current !== lastApplied)) {
          orig = current;
          originalTextMap.current.set(node, orig);
        }

        if (!shouldSkipText(orig)) {
          textNodes.push({ node, orig });
          if (!(orig in dict)) missingSet.add(orig);
        }
      }
      node = walker.nextNode() as Text | null;
    }

    document.querySelectorAll("[placeholder], [aria-label], [title]").forEach((el) => {
      if (isExcludedElement(el)) return;
      let savedAttrs = originalAttrMap.current.get(el);
      if (!savedAttrs) {
        savedAttrs = {};
        originalAttrMap.current.set(el, savedAttrs);
      }
      for (const attr of TRANSLATABLE_ATTRS) {
        const val = el.getAttribute(attr);
        if (!val) continue;
        if (!(attr in savedAttrs)) {
          savedAttrs[attr] = val;
        }
        const orig = savedAttrs[attr];
        if (!shouldSkipText(orig)) {
          attrTargets.push({ el, attr, orig });
          if (!(orig in dict)) missingSet.add(orig);
        }
      }
    });

    const applyTranslations = () => {
      if (langRef.current !== targetLang) return;
      isApplyingRef.current = true;
      try {
        for (const { node: textNode, orig } of textNodes) {
          const translated = dict[orig];
          if (translated && textNode.nodeValue !== translated) {
            textNode.nodeValue = translated;
            lastTranslatedTextMap.current.set(textNode, translated);
          }
        }
        for (const { el, attr, orig } of attrTargets) {
          const translated = dict[orig];
          if (translated && el.getAttribute(attr) !== translated) {
            el.setAttribute(attr, translated);
          }
        }
      } finally {
        isApplyingRef.current = false;
      }
    };

    // Apply any already-cached translations immediately before fetching missing ones
    applyTranslations();

    const toFetch = Array.from(missingSet).filter(
      (text) => !inFlightRef.current.has(`${targetLang}::${text}`)
    );

    if (toFetch.length > 0) {
      toFetch.forEach((text) => inFlightRef.current.add(`${targetLang}::${text}`));
      setIsTranslating(true);
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetLang, texts: toFetch }),
        });
        if (res.ok) {
          const data = (await res.json()) as { translations?: string[] };
          if (Array.isArray(data.translations)) {
            toFetch.forEach((src, i) => {
              dict[src] = data.translations?.[i] || src;
            });
            saveLangCache(targetLang, dict);
            applyTranslations();
          }
        }
      } catch (err) {
        console.error("Dynamic page translation error:", err);
      } finally {
        toFetch.forEach((text) => inFlightRef.current.delete(`${targetLang}::${text}`));
        setIsTranslating(false);
      }
    }
  }, [restoreOriginalDOM]);

  const setLang = useCallback(
    (nextLang: string) => {
      langRef.current = nextLang;
      setLangState(nextLang);
      try {
        window.localStorage.setItem(STORAGE_KEY, nextLang);
      } catch {
        // Ignore storage errors
      }
      const opt = SUPPORTED_LANGUAGES.find((l) => l.code === nextLang);
      document.documentElement.lang = nextLang;
      document.documentElement.dir = opt?.dir ?? "ltr";

      void translatePage(nextLang);
    },
    [translatePage]
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && saved !== "en") {
        setLang(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [setLang]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (isApplyingRef.current || langRef.current === "en") return;
      if (pendingTimerRef.current) {
        window.clearTimeout(pendingTimerRef.current);
      }
      pendingTimerRef.current = window.setTimeout(() => {
        void translatePage(langRef.current);
      }, 60);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (pendingTimerRef.current) {
        window.clearTimeout(pendingTimerRef.current);
      }
    };
  }, [translatePage]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, isTranslating }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
