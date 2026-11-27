import React, { useEffect, useState } from "react";
import { X, Megaphone, ArrowDownCircle } from "lucide-react";
import scss from "./RentalNoticeModal.module.scss";

const RentalNoticeModal = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoToForm = () => {
    setIsOpen(false);
    const rentSection = document.getElementById("rentjcb");
    if (rentSection) {
      rentSection.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div
      className={scss.notice__overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rental-notice-title"
      onClick={() => setIsOpen(false)}
    >
      <div
        className={scss.notice__card}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={scss.notice__close}
          onClick={() => setIsOpen(false)}
          aria-label="Close notice"
        >
          <X size={20} />
        </button>

        <div className={scss.notice__icon_wrap}>
          <Megaphone className={scss.notice__icon} size={28} />
        </div>

        <span className={scss.notice__badge}>Important Notice</span>

        <h3 id="rental-notice-title" className={scss.notice__title}>
          JCB, Hitachi &amp; Breaker Rental Service
        </h3>

        <p className={scss.notice__message}>
          If you need a <strong>JCB, Hitachi, or Breaker</strong> on rent,
          please visit our <strong>Rent / Service</strong> section, fill out the
          form, and submit your request.
        </p>

        <div className={scss.notice__actions}>
          <button
            type="button"
            className={scss.notice__btn_primary}
            onClick={handleGoToForm}
          >
            <ArrowDownCircle size={18} />
            Go to Rental Form
          </button>
          <button
            type="button"
            className={scss.notice__btn_secondary}
            onClick={() => setIsOpen(false)}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default RentalNoticeModal;

