import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Globe,
  ChevronDown,
  Check,
  Loader2,
  Home,
  Settings,
  Wrench,
  Truck,
  Phone,
  ShieldCheck,
  MapPin,
} from "lucide-react";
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
      if (e.key === "Escape") {
        setIsLangOpen(false);
        setIsMenuOpen(false);
      }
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

  const menuItems = [
    { label: "Home", href: "/#home", icon: Home },
    { label: "Services", href: "/#services", icon: Settings },
    { label: "Service Request", href: "/#maintenance", icon: Wrench },
    { label: "RentJcb", href: "/#rentjcb", icon: Truck },
    { label: "Contact", href: "/#contact", icon: Phone },
    { label: "Admin", href: "/admin/maintenance", icon: ShieldCheck },
  ];

  return (
    <header className={scss.header}>
      <div className={scss.header__container}>
        <div className={scss.header__content}>
          {/* Left: Sidebar Menu Button + Brand Logo */}
          <div className={scss.header__brand}>
            <button
              className={scss.header__mobile_btn}
              onClick={toggleMenu}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? (
                <X className={clsx(scss.header__menu_icon, scss.header__menu_icon__close)} />
              ) : (
                <Menu className={scss.header__menu_icon} />
              )}
            </button>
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

          {/* Center Info Pill (Desktop) */}
          <div className={scss.header__info_pill}>
            <span className={scss.header__live_dot} aria-hidden="true" />
            <MapPin size={14} className={scss.header__info_icon} />
            <span>Unjha, Gujarat &bull; 24/7 Live Support</span>
          </div>

          {/* Actions: Quick CTAs + Language Dropdown */}
          <div className={scss.header__actions}>
            <a href="tel:+919824462201" className={scss.header__call_btn}>
              <Phone size={14} />
              <span>+91 98244 62201</span>
            </a>

            <Link href="/#maintenance" className={scss.header__cta_btn}>
              <Wrench size={14} />
              <span>Book Service</span>
            </Link>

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
          </div>
        </div>
      </div>

      {/* Slide-out Sidebar Drawer */}
      {isMenuOpen && (
        <div
          className={scss.header__sidebar_backdrop}
          onClick={() => setIsMenuOpen(false)}
          role="presentation"
        >
          <aside
            className={scss.header__sidebar}
            onClick={(e) => e.stopPropagation()}
            aria-label="Site navigation"
          >
            <div className={scss.header__sidebar_header}>
              <span className={scss.header__sidebar_title}>
                Mamta<span>Engineering</span>
              </span>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className={scss.header__sidebar_close}
                aria-label="Close sidebar"
              >
                <X size={22} />
              </button>
            </div>
            <nav className={scss.header__sidebar_nav}>
              {menuItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    className={scss.header__sidebar_link}
                    onClick={() => setIsMenuOpen(false)}
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <Icon size={18} className={scss.header__sidebar_icon} />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            <div className={scss.header__sidebar_footer}>
              <div className={scss.header__sidebar_badge}>
                <span className={scss.header__live_dot} aria-hidden="true" />
                <span>Unjha, Gujarat &bull; 24/7 Live Support</span>
              </div>
              <a
                href="tel:+919824462201"
                className={scss.header__sidebar_call}
                onClick={() => setIsMenuOpen(false)}
              >
                <Phone size={15} />
                <span>Call +91 98244 62201</span>
              </a>
              <Link
                href="/#maintenance"
                className={scss.header__sidebar_cta}
                onClick={() => setIsMenuOpen(false)}
              >
                <Wrench size={15} />
                <span>Book Service</span>
              </Link>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
};

export default Header;
