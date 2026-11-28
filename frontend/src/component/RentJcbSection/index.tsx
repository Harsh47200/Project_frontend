import React, { useState, useEffect, useRef } from "react";
import { Star, Calendar, IndianRupee, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import Swal from "sweetalert2";
import scss from "./RentJcbSection.module.scss";
import { Image } from "@chakra-ui/react";

interface FormData {
  name: string;
  email: string;
  mobile: string;
  state: string;
  district: string;
  village: string;
  rentTime: string;
  equipmentType: string;
}

interface RentOption {
  value: string;
  label: string;
  rate: number;
}

interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  options: SelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
}

const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  options,
  placeholder = "Select an option",
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className={scss["jcb-rent-section__custom-select"]}>
      <button
        type="button"
        className={`${scss["jcb-rent-section__select-trigger"]} ${open ? scss.open : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={!selectedOption ? scss["jcb-rent-section__select-placeholder"] : ""}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className={scss["jcb-rent-section__select-chevron"]} />
      </button>
      {open && (
        <ul role="listbox" className={scss["jcb-rent-section__select-menu"]}>
          {options.map((opt) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value === value}
              className={`${scss["jcb-rent-section__select-option"]} ${
                opt.value === value ? scss.selected : ""
              }`}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const JCBRentSection = () => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    mobile: "",
    state: "",
    district: "",
    village: "",
    rentTime: "",
    equipmentType: "JCB",
  });

  const jcbImages = [
    "/images/jcb-rent-1.jpg",
    "/images/jcb-rent-2.jpg",
    "/images/jcb-rent-3.jpg",
    "/images/jcb-rent-4.jpg",
    "/images/jcb-rent-5.jpg",
  ];

  const rentTimeOptions: RentOption[] = [
    { value: "1hour", label: "1 Hour", rate: 1100 },
    { value: "2hours", label: "2 Hours", rate: 2200 },
    { value: "halfday", label: "Half Day", rate: 5500 },
    { value: "fullday", label: "Full Day", rate: 8800 },
  ];

  const indianStates = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
    "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
    "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % jcbImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [jcbImages.length]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const formatCurrency = (value: number) => new Intl.NumberFormat("en-IN").format(value);

  const calculateRate = () => {
    const selected = rentTimeOptions.find((option) => option.value === formData.rentTime);
    return selected ? selected.rate : 0;
  };

  const validate = () => {
    if (!formData.name || !formData.email || !formData.mobile || !formData.state || !formData.district || !formData.village || !formData.rentTime) {
      Swal.fire("Missing fields", "Please fill all fields", "warning");
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(formData.mobile)) {
      Swal.fire("Invalid Mobile Number", "Please enter a valid 10-digit Indian mobile number", "error");
      return false;
    }
    if (!/^[A-Za-z0-9+_.-]+@(.+)$/.test(formData.email)) {
      Swal.fire("Invalid Email", "Please enter a valid email address", "warning");
      return false;
    }
    return true;
  };

  const buildWhatsAppUrl = (rate: number) => {
    const ownerWhatsApp = process.env.NEXT_PUBLIC_OWNER_WHATSAPP || "917990178938";
    const selectedOption = rentTimeOptions.find((option) => option.value === formData.rentTime);
    const durationLabel = selectedOption ? selectedOption.label : formData.rentTime;

    const message = [
      "*New Equipment Rental Request*",
      "--------------------------------",
      `*Name:* ${formData.name}`,
      `*Mobile:* ${formData.mobile}`,
      `*Email:* ${formData.email}`,
      `*Equipment:* ${formData.equipmentType}`,
      `*Duration:* ${durationLabel}`,
      `*Rate:* Rs. ${formatCurrency(rate)}`,
      `*Location:* ${formData.village}, ${formData.district}, ${formData.state}`,
    ].join("\n");

    return `https://wa.me/${ownerWhatsApp}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);

    const rate = calculateRate();
    const payload = { ...formData, rate };
    const whatsappUrl = buildWhatsAppUrl(rate);

    // Save to backend in the background with keepalive so it completes even if the tab navigates
    fetch(`${apiUrl}/api/contact/rent-request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch((error) => {
      console.error("Failed to save rental request to backend:", error);
    });

    // Open synchronously inside the submit gesture so browsers don't block WhatsApp
    const win = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    if (!win) {
      window.location.href = whatsappUrl;
    }

    setSubmitting(false);
    setFormData({
      name: "", email: "", mobile: "", state: "", district: "", village: "", rentTime: "", equipmentType: "JCB",
    });

    Swal.fire({
      icon: "success",
      title: "Opening WhatsApp",
      text: "Your rental details are ready in WhatsApp — just tap Send to message the owner!",
      confirmButtonText: "Open WhatsApp",
      showCancelButton: true,
      cancelButtonText: "Close",
    }).then((result) => {
      if (result.isConfirmed) {
        window.location.href = whatsappUrl;
      }
    });
  };

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % jcbImages.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + jcbImages.length) % jcbImages.length);

  return (
    <section id="rentjcb" className={scss["jcb-rent-section"]}>
      <div className={scss["jcb-rent-section__container"]}>
        {/* Header */}
        <div className={scss["jcb-rent-section__header"]}>
          <h2 className={scss["jcb-rent-section__title"]}>JCB & Equipment Rental Services</h2>
          <p className={scss["jcb-rent-section__subtitle"]}>
            Premium heavy machinery rental with professional operators. Construction, excavation & industrial projects made easy.
          </p>
        </div>

        {/* Content Grid */}
        <div className={scss["jcb-rent-section__content-grid"]}>
          {/* Gallery */}
          <div className={scss["jcb-rent-section__gallery"]}>
            <div className={scss["jcb-rent-section__main-image-container"]}>
              <Image className={scss["jcb-rent-section__main-image"]} src={jcbImages[currentImageIndex]} alt="JCB Equipment" />
              <div className={scss["jcb-rent-section__image-overlay"]}>
                <div className={scss["jcb-rent-section__overlay-content"]}>
                  <span className={scss["jcb-rent-section__availability-badge"]}>Available Now</span>
                  <div className={scss["jcb-rent-section__rating"]}>
                    <Star size={18} />
                    4.8
                  </div>
                </div>
              </div>
              <div className={`${scss["jcb-rent-section__nav-arrow"]} ${scss["jcb-rent-section__nav-arrow--left"]}`} onClick={prevImage}><ChevronLeft /></div>
              <div className={`${scss["jcb-rent-section__nav-arrow"]} ${scss["jcb-rent-section__nav-arrow--right"]}`} onClick={nextImage}><ChevronRight /></div>
            </div>
            <div className={scss["jcb-rent-section__thumbnails"]}>
              {jcbImages.map((img, idx) => (
                <div
                  key={idx}
                  className={`${scss["jcb-rent-section__thumbnail"]} ${currentImageIndex === idx ? scss.active : ""}`}
                  onClick={() => setCurrentImageIndex(idx)}
                >
                  <Image src={img} alt="" />
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          <div className={scss["jcb-rent-section__form-container"]}>
            <div className={scss["jcb-rent-section__form-card"]}>
              <div className={scss["jcb-rent-section__form-header"]}>
                <h3>Book Your Equipment</h3>
                <p>Fill the form below to reserve your equipment.</p>
              </div>
              <form onSubmit={handleSubmit}>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>Full Name *</label>
                  <input name="name" value={formData.name} onChange={handleInputChange} placeholder="Enter your full name" />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>Email *</label>
                  <input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="you@example.com" />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>Mobile Number *</label>
                  <input type="tel" name="mobile" value={formData.mobile} onChange={handleInputChange} placeholder="Enter 10-digit mobile number" />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>Equipment Type *</label>
                  <CustomSelect
                    value={formData.equipmentType}
                    placeholder="Select Equipment Type"
                    options={[
                      { value: "JCB", label: "JCB Equipment" },
                      { value: "Breaker", label: "Breaker Equipment" },
                    ]}
                    onChange={(val) => setFormData({ ...formData, equipmentType: val })}
                  />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>State *</label>
                  <CustomSelect
                    value={formData.state}
                    placeholder="Select State"
                    options={indianStates.map((s) => ({ value: s, label: s }))}
                    onChange={(val) => setFormData({ ...formData, state: val })}
                  />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>District *</label>
                  <input name="district" value={formData.district} onChange={handleInputChange} placeholder="Enter district" />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>Village/City *</label>
                  <input name="village" value={formData.village} onChange={handleInputChange} placeholder="Enter village or city" />
                </div>
                <div className={scss["jcb-rent-section__form-group"]}>
                  <label>Rental Duration *</label>
                  <CustomSelect
                    value={formData.rentTime}
                    placeholder="Select rental duration"
                    options={rentTimeOptions.map((o) => ({
                      value: o.value,
                      label: `${o.label} - ₹${formatCurrency(o.rate)}`,
                    }))}
                    onChange={(val) => setFormData({ ...formData, rentTime: val })}
                  />
                </div>

                {formData.rentTime && (
                  <div className={scss["jcb-rent-section__rate"]}>
                    <span>Total Rate:</span>
                    <div>
                      <IndianRupee />
                      {formatCurrency(calculateRate())}
                    </div>
                  </div>
                )}

                <button type="submit" className={scss["jcb-rent-section__submit-btn"]} disabled={submitting}>
                  <Calendar /> Book Now
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default JCBRentSection;
