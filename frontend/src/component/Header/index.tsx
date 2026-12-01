import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
} from "@chakra-ui/react";
import {
  Menu,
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
  const { isOpen, onOpen, onClose } = useDisclosure();
  const menuBtnRef = useRef<HTMLButtonElement>(null);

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
          {/* Left: Sidebar Trigger + Brand Logo */}
          <div className={scss.header__brand}>
            <button
              ref={menuBtnRef}
              type="button"
              className={scss.header__mobile_btn}
              onClick={onOpen}
              aria-label="Open menu"
              aria-expanded={isOpen}
            >
              <Menu className={scss.header__menu_icon} />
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

          {/* Right: Quick CTAs + Language Dropdown */}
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

      {/* Chakra UI Left Sidebar Drawer */}
      <Drawer
        isOpen={isOpen}
        placement="left"
        onClose={onClose}
        finalFocusRef={menuBtnRef as React.RefObject<HTMLButtonElement>}
      >
        <DrawerOverlay bg="rgba(2, 6, 23, 0.72)" backdropFilter="blur(8px)" />
        <DrawerContent
          bgGradient="linear(to-b, #0f172a, #1e293b)"
          color="#f8fafc"
          borderRight="1px solid rgba(250, 204, 21, 0.3)"
          w="100%"
          maxW={{ base: "85vw", sm: "300px" }}
        >
          <DrawerCloseButton
            color="#facc15"
            border="1px solid rgba(148, 163, 184, 0.3)"
            borderRadius="md"
            top="14px"
            right="14px"
            _hover={{ borderColor: "#facc15", bg: "rgba(30, 41, 59, 0.9)" }}
          />
          <DrawerHeader
            borderBottomWidth="1px"
            borderColor="rgba(148, 163, 184, 0.2)"
            fontSize="1.05rem"
            fontWeight="800"
            py="1rem"
          >
            Mamta<span style={{ color: "#facc15" }}>Engineering</span>
          </DrawerHeader>

          <DrawerBody px={{ base: "0.85rem", sm: "1rem" }} py="1rem" overflowY="auto">
            <nav className={scss.header__sidebar_nav} aria-label="Site navigation">
              {menuItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    className={scss.header__sidebar_link}
                    onClick={onClose}
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <Icon size={18} className={scss.header__sidebar_icon} />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>
          </DrawerBody>

          <DrawerFooter
            display="block"
            px="1rem"
            py="1rem"
            borderTopWidth="1px"
            borderColor="rgba(148, 163, 184, 0.2)"
          >
            <div className={scss.header__sidebar_footer} style={{ marginTop: 0, paddingTop: 0, borderTop: "none" }}>
              <div className={scss.header__sidebar_badge}>
                <span className={scss.header__live_dot} aria-hidden="true" />
                <span>Unjha, Gujarat &bull; 24/7 Live Support</span>
              </div>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </header>
  );
};

export default Header;
