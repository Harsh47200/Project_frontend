import React, { useState, useRef, useEffect } from "react";
import { Menu, X, Globe, ChevronDown, Check, Loader2 } from "lucide-react";
import { GiGearHammer } from "react-icons/gi";
import scss from "./Header.module.scss";
import { clsx } from "@/utils/string";
import { useLanguage, SUPPORTED_LANGUAGES } from "@/context/LanguageContext";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const { lang, setLang, isTranslating } = useLanguage();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setIsLangOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsLangOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const currentLangOption =
    SUPPORTED_LANGUAGES.find((opt) => opt.code === lang) || SUPPORTED_LANGUAGES[0];

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const menuItems = ["Home", "Services", "About", "Reviews", "RentJcb", "Contact"];

  return (
    <header className={scss.header}>
      <div className={scss.header__container}>
        <div className={scss.header__content}>
          {/* Brand Logo */}
          <div className={scss.header__brand}>
            <div className={scss.header__logo}>
              <GiGearHammer className={scss.header__logo_icon} />
            </div>
            <div className={scss.header__text}>
              <h1 className={scss.header__title}>
                Mamta<span>Engineering</span>
              </h1>
              <p className={scss.header__subtitle}>
                Heavy Machinery Specialists
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className={scss.header__nav}>
            {menuItems.map((item, index) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className={scss.header__nav_link}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {item}
              </a>
            ))}
          </nav>

          {/* Actions: Language Dropdown + Mobile Menu Button */}
          <div className={scss.header__actions}>
            <div
              ref={langRef}
              className={scss.header__lang_dropdown}
              data-no-translate="true"
            >
              <button
                type="button"
                className={clsx(
                  scss.header__lang_trigger,
                  isLangOpen && scss["header__lang_trigger--open"]
                )}
                onClick={() => setIsLangOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isLangOpen}
                aria-label="Select language"
              >
                {isTranslating ? (
                  <Loader2 className={clsx(scss.header__lang_globe, scss.header__lang_spin)} />
                ) : (
                  <Globe className={scss.header__lang_globe} />
                )}
                <span className={scss.header__lang_short}>
                  {currentLangOption.short}
                </span>
                <span className={scss.header__lang_full}>
                  {currentLangOption.label.split(" ")[0]}
                </span>
                <ChevronDown className={scss.header__lang_chevron} />
              </button>

              {isLangOpen && (
                <ul
                  role="listbox"
                  className={scss.header__lang_menu}
                  aria-label="Language options"
                >
                  {SUPPORTED_LANGUAGES.map((opt) => (
                    <li
                      key={opt.code}
                      role="option"
                      aria-selected={lang === opt.code}
                      className={clsx(
                        scss.header__lang_option,
                        lang === opt.code && scss["header__lang_option--active"]
                      )}
                      onClick={() => {
                        setLang(opt.code);
                        setIsLangOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {lang === opt.code && <Check size={15} />}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              className={scss.header__mobile_btn}
              onClick={toggleMenu}
              aria-label="Toggle navigation menu"
            >
              {isMenuOpen ? (
                <X className={clsx(scss.header__menu_icon, scss.header__menu_icon__close)} />
              ) : (
                <Menu className={scss.header__menu_icon} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <nav className={scss.header__mobile_nav}>
            <div className={scss.header__mobile_nav_content}>
              {menuItems.map((item, index) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className={scss.header__mobile_nav_link}
                  onClick={() => setIsMenuOpen(false)}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  {item}
                </a>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
