import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Wrench,
  Search,
  Upload,
  X,
  CheckCircle2,
  Loader2,
  ClipboardCheck,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import Swal from "sweetalert2";
import scss from "./MaintenanceRequestSection.module.scss";

interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  options: SelectOption[];
  placeholder: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  options,
  placeholder,
  disabled = false,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className={scss.maintenance__custom_select}>
      <button
        type="button"
        disabled={disabled}
        className={`${scss.maintenance__select_trigger} ${open ? scss["maintenance__select_trigger--open"] : ""
          }`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
      >
        <span className={!selected ? scss.maintenance__select_placeholder : ""}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={17}
          className={`${scss.maintenance__select_chevron} ${open ? scss["maintenance__select_chevron--open"] : ""
            }`}
        />
      </button>
      {open && !disabled && (
        <ul role="listbox" className={scss.maintenance__select_menu}>
          {options.map((opt) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value === value}
              className={`${scss.maintenance__select_option} ${opt.value === value ? scss["maintenance__select_option--selected"] : ""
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

interface VillageAutocompleteProps {
  value: string;
  options: { id: number; name: string }[];
  placeholder: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const VillageAutocomplete: React.FC<VillageAutocompleteProps> = ({
  value,
  options,
  placeholder,
  disabled = false,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return options;
    const matches = options.filter((o) => o.name.toLowerCase().includes(q));
    return matches.length > 0 ? matches : options;
  }, [options, value]);

  return (
    <div ref={containerRef} className={scss.maintenance__custom_select}>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <input
          type="text"
          className={scss.maintenance__input}
          style={{ paddingRight: "2.25rem" }}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onFocus={() => !disabled && setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!disabled) setOpen(true);
          }}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label="Toggle village suggestions"
          onClick={() => !disabled && setOpen((prev) => !prev)}
          style={{
            position: "absolute",
            right: "0.65rem",
            background: "transparent",
            border: "none",
            padding: 0,
            display: "inline-flex",
            cursor: disabled ? "not-allowed" : "pointer",
          }}
        >
          <ChevronDown
            size={17}
            className={`${scss.maintenance__select_chevron} ${
              open ? scss["maintenance__select_chevron--open"] : ""
            }`}
          />
        </button>
      </div>
      {open && !disabled && filtered.length > 0 && (
        <ul role="listbox" className={scss.maintenance__select_menu}>
          {filtered.map((v) => (
            <li
              key={v.id}
              role="option"
              aria-selected={v.name === value}
              className={`${scss.maintenance__select_option} ${
                v.name === value ? scss["maintenance__select_option--selected"] : ""
              }`}
              onClick={() => {
                onChange(v.name);
                setOpen(false);
              }}
            >
              {v.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface BrandOption {
  id: number;
  name: string;
}

interface ModelOption {
  id: number;
  brandId: number;
  modelName: string;
  category: string;
}

interface ServiceTypeOption {
  id: number;
  brandId: number;
  name: string;
  category: string;
}

interface LocationOption {
  id: number;
  name: string;
}

interface TrackResult {
  id: number;
  requestNo: string;
  customerName: string;
  brandName: string;
  modelName: string;
  status: string;
  statusLabel: string;
  assignedTo?: string;
  state: string;
  district: string;
  village: string;
  createdAt: string;
  services: { id: number; name: string; category: string }[];
  images?: { id: number; fileName: string; url: string }[];
  history: {
    oldStatus: string | null;
    newStatus: string;
    changedBy: string;
    note?: string;
    changedAt: string;
  }[];
}

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

async function compressImage(file: File): Promise<File> {
  if (file.size <= 350 * 1024) return file;
  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const compressedName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], compressedName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.8
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

const MaintenanceRequestSection: React.FC = () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
  const [activeTab, setActiveTab] = useState<"request" | "track">("request");

  // Catalog state
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeOption[]>([]);
  const [serviceSearch, setServiceSearch] = useState("");

  // Location state
  const [states, setStates] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);
  const [villages, setVillages] = useState<LocationOption[]>([]);
  const [selectedStateId, setSelectedStateId] = useState<string>("");
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>("");

  // Form fields
  const [brandId, setBrandId] = useState<string>("");
  const [modelId, setModelId] = useState<string>("");
  const [modelYear, setModelYear] = useState<string>("");
  const [serialNo, setSerialNo] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [stateName, setStateName] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [villageName, setVillageName] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [pinStatus, setPinStatus] = useState("");
  const pinPendingRef = useRef<{ district: string; village: string; postOffices: string[] } | null>(null);
  const [preferredDate, setPreferredDate] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  // Captcha
  const [captchaNums, setCaptchaNums] = useState<[number, number]>([3, 4]);
  const [captchaInput, setCaptchaInput] = useState("");

  // Photos
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  // UI state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState("");
  const [createdRequestNo, setCreatedRequestNo] = useState("");

  // Tracker state
  const [trackQuery, setTrackQuery] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [trackResults, setTrackResults] = useState<TrackResult[]>([]);
  const [expandedTrackId, setExpandedTrackId] = useState<number | null>(null);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    const list: number[] = [];
    for (let y = current; y >= 2000; y--) list.push(y);
    return list;
  }, []);

  const refreshCaptcha = () => {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    setCaptchaNums([a, b]);
    setCaptchaInput("");
  };

  useEffect(() => {
    refreshCaptcha();
    fetch(`${apiUrl}/api/brands`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setBrands(Array.isArray(data) ? data : []))
      .catch(() => { });
    fetch(`${apiUrl}/api/locations/states`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setStates(Array.isArray(data) ? data : []))
      .catch(() => { });
  }, [apiUrl]);
  console.log("data:", brands)

  // Load models & service types dynamically when brand changes
  useEffect(() => {
    setModelId("");
    setSelectedServiceIds([]);
    setServiceSearch("");
    if (!brandId) {
      setModels([]);
      setServiceTypes([]);
      return;
    }
    fetch(`${apiUrl}/api/models?brandId=${brandId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setModels(Array.isArray(data) ? data : []))
      .catch(() => setModels([]));
    console.log("r", brandId)
    fetch(`${apiUrl}/api/service-types?brandId=${brandId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setServiceTypes(Array.isArray(data) ? data : []))
      .catch(() => setServiceTypes([]));
  }, [apiUrl, brandId]);

  // Cascading districts
  useEffect(() => {
    setSelectedDistrictId("");
    if (!pinPendingRef.current) {
      setDistrictName("");
      setVillageName("");
    }
    setVillages([]);
    if (!selectedStateId) {
      setDistricts([]);
      return;
    }
    fetch(`${apiUrl}/api/locations/districts?stateId=${selectedStateId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: LocationOption[]) => {
        const list = Array.isArray(data) ? data : [];
        setDistricts(list);
        if (pinPendingRef.current) {
          const targetDist = pinPendingRef.current.district.toLowerCase();
          const matched = list.find(
            (d) =>
              d.name.toLowerCase() === targetDist ||
              d.name.toLowerCase().includes(targetDist) ||
              targetDist.includes(d.name.toLowerCase())
          );
          if (matched) {
            setSelectedDistrictId(String(matched.id));
            setDistrictName(matched.name);
          } else {
            setDistrictName(pinPendingRef.current.district);
            setVillageName(pinPendingRef.current.village);
            setVillages(
              pinPendingRef.current.postOffices.map((name, idx) => ({ id: 90000 + idx, name }))
            );
            pinPendingRef.current = null;
          }
        }
      })
      .catch(() => setDistricts([]));
  }, [apiUrl, selectedStateId]);

  // Cascading villages
  useEffect(() => {
    if (!pinPendingRef.current) {
      setVillageName("");
    }
    if (!selectedDistrictId) {
      setVillages([]);
      return;
    }
    fetch(`${apiUrl}/api/locations/villages?districtId=${selectedDistrictId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: LocationOption[]) => {
        const dbList = Array.isArray(data) ? data : [];
        if (pinPendingRef.current) {
          const pending = pinPendingRef.current;
          const existing = new Set(dbList.map((v) => v.name.toLowerCase()));
          const merged = [
            ...dbList,
            ...pending.postOffices
              .filter((name) => !existing.has(name.toLowerCase()))
              .map((name, idx) => ({ id: 90000 + idx, name })),
          ];
          setVillages(merged);
          setVillageName(pending.village);
          pinPendingRef.current = null;
        } else {
          setVillages(dbList);
        }
      })
      .catch(() => setVillages([]));
  }, [apiUrl, selectedDistrictId]);

  const handlePinChange = async (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 6);
    setPinCode(clean);
    if (clean.length < 6) {
      setPinStatus("");
      return;
    }
    setPinStatus("Looking up PIN...");
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
      const json = await res.json();
      const entry = Array.isArray(json) ? json[0] : null;
      const postOffices: { Name: string; District: string; State: string }[] =
        entry?.Status === "Success" && Array.isArray(entry.PostOffice) ? entry.PostOffice : [];
      if (postOffices.length === 0) {
        setPinStatus("PIN not found — select manually.");
        return;
      }
      const first = postOffices[0];
      const poNames = Array.from(new Set(postOffices.map((p) => p.Name)));
      const matchedState = states.find(
        (s) => s.name.toLowerCase() === first.State.toLowerCase()
      );
      if (matchedState) {
        pinPendingRef.current = {
          district: first.District,
          village: first.Name,
          postOffices: poNames,
        };
        setSelectedStateId(String(matchedState.id));
        setStateName(matchedState.name);
      } else {
        setStateName(first.State);
        setDistrictName(first.District);
        setVillageName(first.Name);
        setVillages(poNames.map((name, idx) => ({ id: 90000 + idx, name })));
      }
      setPinStatus(`Matched: ${first.District}, ${first.State}`);
    } catch {
      setPinStatus("PIN lookup unavailable — select manually.");
    }
  };

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return serviceTypes;
    return serviceTypes.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [serviceTypes, serviceSearch]);

  const toggleService = (id: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(e.target.files || []);
    if (!chosen.length) return;

    const nextFiles = [...files];
    const nextPreviews = [...previews];

    for (const file of chosen) {
      if (nextFiles.length >= MAX_IMAGES) {
        setErrors((prev) => ({
          ...prev,
          images: `Maximum ${MAX_IMAGES} images allowed.`,
        }));
        break;
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          images: "Only JPG, PNG, and WEBP images are allowed.",
        }));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setErrors((prev) => ({
          ...prev,
          images: `${file.name} exceeds 5 MB limit.`,
        }));
        continue;
      }
      const optimized = await compressImage(file);
      nextFiles.push(optimized);
      nextPreviews.push(URL.createObjectURL(optimized));
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.images;
        return copy;
      });
    }
    setFiles(nextFiles);
    setPreviews(nextPreviews);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!brandId) next.brandId = "Please select a machine brand.";
    if (!modelId) next.modelId = "Please select a machine model.";
    if (selectedServiceIds.length === 0)
      next.services = "Please select at least one service type.";
    if (!customerName.trim() || customerName.trim().length < 2)
      next.customerName = "Please enter customer name (min 2 characters).";
    if (!/^[6-9]\d{9}$/.test(mobile.trim()))
      next.mobile = "Enter a valid 10-digit Indian mobile number.";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = "Enter a valid email address.";
    if (!stateName.trim()) next.state = "Please select a state.";
    if (!districtName.trim()) next.district = "Please select a district.";
    if (!villageName.trim()) next.village = "Please select or enter village/town.";
    if (description.length > 500)
      next.description = "Description cannot exceed 500 characters.";
    const expected = captchaNums[0] + captchaNums[1];
    if (Number(captchaInput) !== expected)
      next.captcha = "Incorrect security answer.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const resetForm = () => {
    setBrandId("");
    setModelId("");
    setModelYear("");
    setSerialNo("");
    setSelectedServiceIds([]);
    setServiceSearch("");
    setCustomerName("");
    setMobile("");
    setEmail("");
    setSelectedStateId("");
    setStateName("");
    setSelectedDistrictId("");
    setDistrictName("");
    setVillageName("");
    setPinCode("");
    setPinStatus("");
    pinPendingRef.current = null;
    setPreferredDate("");
    setDescription("");
    setWebsite("");
    setErrors({});
    setSubmitError("");
    previews.forEach((u) => URL.revokeObjectURL(u));
    setFiles([]);
    setPreviews([]);
    refreshCaptcha();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setSubmitError("");
    setCreatedRequestNo("");
    if (!validate()) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        brandId: Number(brandId),
        modelId: Number(modelId),
        modelYear: modelYear ? Number(modelYear) : null,
        serialNo: serialNo.trim() || null,
        serviceTypeIds: selectedServiceIds,
        customerName: customerName.trim(),
        mobile: mobile.trim(),
        email: email.trim() || null,
        state: stateName.trim(),
        district: districtName.trim(),
        village: villageName.trim(),
        preferredDate: preferredDate || null,
        description: description.trim() || null,
        website,
        captchaExpected: captchaNums[0] + captchaNums[1],
        captchaAnswer: Number(captchaInput),
      };

      const body = new FormData();
      body.append(
        "data",
        new Blob([JSON.stringify(payload)], { type: "application/json" })
      );
      files.forEach((f) => body.append("images", f));

      const res = await fetch(`${apiUrl}/api/maintenance-requests`, {
        method: "POST",
        body,
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || "Failed to submit maintenance request.");
      }

      setCreatedRequestNo(json.requestNo);
      Swal.fire({
        icon: "success",
        title: "Service Request Submitted!",
        html: `<p>Your Request ID is <strong>${json.requestNo}</strong>.</p><p>Save this ID to track status anytime.</p>`,
        confirmButtonColor: "#f59e0b",
      });

      // Reset all form fields
      resetForm();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = trackQuery.trim();
    if (!raw) return;
    setTracking(true);
    setTrackError("");
    setTrackResults([]);
    try {
      const digitsOnly = raw.replace(/\D/g, "");
      const isMobileSearch = /^[6-9]\d{9}$/.test(digitsOnly) && !raw.toUpperCase().startsWith("MR-");
      const endpoint = isMobileSearch
        ? `${apiUrl}/api/maintenance-requests/by-mobile/${encodeURIComponent(digitsOnly)}`
        : `${apiUrl}/api/maintenance-requests/${encodeURIComponent(raw)}`;

      const res = await fetch(endpoint);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Request not found.");
      }
      const list: TrackResult[] = Array.isArray(json.data) ? json.data : [json.data];
      setTrackResults(list);
      setExpandedTrackId(list.length === 1 ? list[0].id : null);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : "Request not found.");
    } finally {
      setTracking(false);
    }
  };

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <section id="maintenance" className={scss.maintenance}>
      <div className={scss.maintenance__container}>
        <div className={scss.maintenance__header}>
          <span className={scss.maintenance__badge}>
            <Wrench size={15} />
            JCB &amp; Hitachi Certified Maintenance
          </span>
          <h2 className={scss.maintenance__title}>
            Book <span>Maintenance &amp; Service</span> Request
          </h2>
          <p className={scss.maintenance__subtitle}>
            Select your machine brand, model, and required services. Our
            field technicians will reach your site promptly.
          </p>
        </div>

        <div className={scss.maintenance__tabs}>
          <button
            type="button"
            className={`${scss.maintenance__tab} ${activeTab === "request" ? scss["maintenance__tab--active"] : ""
              }`}
            onClick={() => setActiveTab("request")}
          >
            <Wrench size={16} />
            New Service Request
          </button>
          <button
            type="button"
            className={`${scss.maintenance__tab} ${activeTab === "track" ? scss["maintenance__tab--active"] : ""
              }`}
            onClick={() => setActiveTab("track")}
          >
            <ClipboardCheck size={16} />
            Track Existing Request
          </button>
        </div>

        {activeTab === "request" ? (
          <form className={scss.maintenance__card} onSubmit={handleSubmit} noValidate>
            {/* Honeypot */}
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className={scss.maintenance__honeypot}
              aria-hidden="true"
            />

            <h3 className={scss.maintenance__section_title}>1. Machine Details</h3>
            <div className={scss.maintenance__grid}>
              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  Brand <span>*</span>
                </label>
                <CustomSelect
                  value={brandId}
                  placeholder="Select Brand"
                  options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
                  onChange={(val) => setBrandId(val)}
                />
                {errors.brandId && (
                  <span className={scss.maintenance__error}>{errors.brandId}</span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  Machine Model <span>*</span>
                </label>
                <CustomSelect
                  value={modelId}
                  placeholder={brandId ? "Select Model" : "Select Brand First"}
                  disabled={!brandId}
                  options={models.map((m) => ({
                    value: String(m.id),
                    label: `${m.modelName} (${m.category})`,
                  }))}
                  onChange={(val) => setModelId(val)}
                />
                {errors.modelId && (
                  <span className={scss.maintenance__error}>{errors.modelId}</span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>Model Year</label>
                <CustomSelect
                  value={modelYear}
                  placeholder="Select Year (Optional)"
                  options={years.map((y) => ({ value: String(y), label: String(y) }))}
                  onChange={(val) => setModelYear(val)}
                />
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  Serial / Registration No.
                </label>
                <input
                  type="text"
                  className={scss.maintenance__input}
                  placeholder="e.g. GJ-02-XX-1234"
                  maxLength={80}
                  value={serialNo}
                  onChange={(e) => setSerialNo(e.target.value)}
                />
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>Preferred Date</label>
                <input
                  type="date"
                  className={scss.maintenance__input}
                  min={todayStr}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                />
              </div>
            </div>

            <h3 className={scss.maintenance__section_title}>
              2. Service Types <span>*</span>
            </h3>
            <div className={scss.maintenance__multiselect}>
              <div className={scss.maintenance__search_box}>
                <Search size={16} color="#94a3b8" />
                <input
                  type="text"
                  placeholder={
                    brandId
                      ? "Search services (e.g. KPC, Pin, Track, Oil)..."
                      : "Select a brand above to load services..."
                  }
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  disabled={!brandId}
                />
              </div>

              {brandId ? (
                <div className={scss.maintenance__service_list}>
                  {filteredServices.map((st) => {
                    const checked = selectedServiceIds.includes(st.id);
                    return (
                      <label
                        key={st.id}
                        className={`${scss.maintenance__service_item} ${checked ? scss["maintenance__service_item--checked"] : ""
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleService(st.id)}
                        />
                        <div>
                          <div>{st.name}</div>
                          <span className={scss.maintenance__service_cat}>
                            {st.category}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                  {filteredServices.length === 0 && (
                    <p style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                      No matching services found.
                    </p>
                  )}
                </div>
              ) : (
                <p style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                  Please choose JCB or Hitachi above to view available services.
                </p>
              )}

              {selectedServiceIds.length > 0 && (
                <div className={scss.maintenance__selected_chips}>
                  {selectedServiceIds.map((id) => {
                    const found = serviceTypes.find((s) => s.id === id);
                    if (!found) return null;
                    return (
                      <span key={id} className={scss.maintenance__chip}>
                        {found.name}
                        <button
                          type="button"
                          onClick={() => toggleService(id)}
                          aria-label={`Remove ${found.name}`}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
              {errors.services && (
                <span className={scss.maintenance__error}>{errors.services}</span>
              )}
            </div>

            <h3 className={scss.maintenance__section_title}>
              3. Customer &amp; Site Location
            </h3>
            <div className={scss.maintenance__grid}>
              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  Customer Name <span>*</span>
                </label>
                <input
                  type="text"
                  className={scss.maintenance__input}
                  placeholder="Full Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                {errors.customerName && (
                  <span className={scss.maintenance__error}>
                    {errors.customerName}
                  </span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  Mobile Number <span>*</span>
                </label>
                <input
                  type="tel"
                  className={scss.maintenance__input}
                  placeholder="10-digit Indian mobile"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) =>
                    setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                />
                {errors.mobile && (
                  <span className={scss.maintenance__error}>{errors.mobile}</span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>Email ID</label>
                <input
                  type="email"
                  className={scss.maintenance__input}
                  placeholder="Optional (for status updates)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && (
                  <span className={scss.maintenance__error}>{errors.email}</span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  PIN Code (Auto-fill Location)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  className={scss.maintenance__input}
                  placeholder="6-digit PIN (Optional)"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => handlePinChange(e.target.value)}
                />
                {pinStatus && (
                  <span style={{ fontSize: "0.76rem", color: "#facc15" }}>
                    {pinStatus}
                  </span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  State <span>*</span>
                </label>
                <CustomSelect
                  value={selectedStateId}
                  placeholder="Select State"
                  options={states.map((s) => ({ value: String(s.id), label: s.name }))}
                  onChange={(id) => {
                    setSelectedStateId(id);
                    const found = states.find((s) => String(s.id) === id);
                    setStateName(found ? found.name : "");
                  }}
                />
                {errors.state && (
                  <span className={scss.maintenance__error}>{errors.state}</span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  District <span>*</span>
                </label>
                <CustomSelect
                  value={selectedDistrictId}
                  placeholder={selectedStateId ? "Select District" : "Select State First"}
                  disabled={!selectedStateId}
                  options={districts.map((d) => ({ value: String(d.id), label: d.name }))}
                  onChange={(id) => {
                    setSelectedDistrictId(id);
                    const found = districts.find((d) => String(d.id) === id);
                    setDistrictName(found ? found.name : "");
                  }}
                />
                {errors.district && (
                  <span className={scss.maintenance__error}>{errors.district}</span>
                )}
              </div>

              <div className={scss.maintenance__field}>
                <label className={scss.maintenance__label}>
                  Village / Town <span>*</span>
                </label>
                <VillageAutocomplete
                  value={villageName}
                  options={villages}
                  placeholder={
                    selectedDistrictId
                      ? "Select or type village/town"
                      : "Select district first"
                  }
                  disabled={!selectedDistrictId}
                  onChange={(val) => setVillageName(val)}
                />
                {errors.village && (
                  <span className={scss.maintenance__error}>{errors.village}</span>
                )}
              </div>
            </div>

            <h3 className={scss.maintenance__section_title}>
              4. Problem Details &amp; Photos
            </h3>
            <div className={scss.maintenance__field}>
              <label className={scss.maintenance__label}>
                Description / Problem Details
              </label>
              <textarea
                className={scss.maintenance__textarea}
                maxLength={500}
                placeholder="Describe leakage, noise, breakdown symptoms, or parts needed..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className={scss.maintenance__counter}>
                {description.length} / 500
              </div>
              {errors.description && (
                <span className={scss.maintenance__error}>
                  {errors.description}
                </span>
              )}
            </div>

            <div className={scss.maintenance__upload_box} style={{ marginTop: "1rem" }}>
              <label className={scss.maintenance__upload_label}>
                <Upload size={16} />
                Upload Machine Photos (Max 3, 5 MB each)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                />
              </label>
              {errors.images && (
                <div className={scss.maintenance__error} style={{ marginTop: "0.4rem" }}>
                  {errors.images}
                </div>
              )}
              {previews.length > 0 && (
                <div className={scss.maintenance__previews}>
                  {previews.map((src, idx) => (
                    <div key={src} className={scss.maintenance__preview_item}>
                      <Image
                        src={src}
                        alt={`Upload ${idx + 1}`}
                        width={88}
                        height={88}
                        unoptimized
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        aria-label="Remove image"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={scss.maintenance__captcha}>
              <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                Security Check: What is {captchaNums[0]} + {captchaNums[1]}? *
              </span>
              <input
                type="number"
                className={scss.maintenance__input}
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value)}
                placeholder="Answer"
              />
              {errors.captcha && (
                <span className={scss.maintenance__error}>{errors.captcha}</span>
              )}
            </div>

            {submitError && (
              <div className={scss.maintenance__banner_error}>
                <AlertCircle size={16} style={{ display: "inline", marginRight: 6 }} />
                {submitError}
              </div>
            )}

            {createdRequestNo && (
              <div className={scss.maintenance__banner_success}>
                <CheckCircle2 size={18} style={{ display: "inline", marginRight: 6 }} />
                Request logged! Tracking ID: <strong>{createdRequestNo}</strong>
              </div>
            )}

            <div className={scss.maintenance__submit_row}>
              <span style={{ fontSize: "0.82rem", color: "#94a3b8" }}>
                Fields marked * are required.
              </span>
              <div className={scss.maintenance__btn_group}>
                <button
                  type="submit"
                  className={scss.maintenance__submit_btn}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Wrench size={18} />
                      Submit Maintenance Request
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className={scss.maintenance__clear_btn}
                  onClick={() => {
                    setCreatedRequestNo("");
                    resetForm();
                  }}
                  disabled={submitting}
                >
                  <X size={17} />
                  Clear
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className={scss.maintenance__card}>
            <form onSubmit={handleTrack} className={scss.maintenance__track_bar}>
              <input
                type="text"
                className={scss.maintenance__input}
                placeholder="Enter 10-digit Mobile Number or Request ID (e.g. MR-2026-000001)"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
              />
              <button
                type="submit"
                className={scss.maintenance__submit_btn}
                disabled={tracking}
              >
                {tracking ? "Checking..." : "Track Status"}
              </button>
            </form>

            {trackError && (
              <div className={scss.maintenance__banner_error}>{trackError}</div>
            )}

            {trackResults.length > 0 && (
              <div className={scss.maintenance__track_results}>
                {trackResults.length > 1 && (
                  <div style={{ fontSize: "0.85rem", color: "#94a3b8", fontWeight: 600 }}>
                    Found {trackResults.length} service requests for this mobile number:
                  </div>
                )}
                {trackResults.map((item) => {
                  const isOpen = expandedTrackId === item.id;
                  return (
                    <div
                      key={item.id}
                      style={{
                        background: "rgba(15, 23, 42, 0.55)",
                        border: `1px solid ${isOpen ? "rgba(250, 204, 21, 0.45)" : "rgba(148, 163, 184, 0.22)"}`,
                        borderRadius: "0.85rem",
                        overflow: "hidden",
                        transition: "border-color 0.2s ease",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedTrackId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        style={{
                          width: "100%",
                          background: "transparent",
                          border: "none",
                          padding: "1rem",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "0.75rem",
                          cursor: "pointer",
                          textAlign: "left",
                          color: "inherit",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#facc15" }}>
                            {item.requestNo}
                          </div>
                          <div style={{ fontSize: "0.88rem", color: "#cbd5e1" }}>
                            {item.brandName} {item.modelName} &bull;{" "}
                            {item.village}, {item.district}, {item.state}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 2 }}>
                            Submitted: {new Date(item.createdAt).toLocaleString()}
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <div style={{ textAlign: "right" }}>
                            <span
                              style={{
                                padding: "0.3rem 0.75rem",
                                borderRadius: "9999px",
                                background: "rgba(250, 204, 21, 0.18)",
                                color: "#facc15",
                                fontWeight: 700,
                                fontSize: "0.85rem",
                              }}
                            >
                              {item.statusLabel}
                            </span>
                            {item.assignedTo && (
                              <div style={{ fontSize: "0.8rem", color: "#94a3b8", marginTop: 4 }}>
                                Technician: {item.assignedTo}
                              </div>
                            )}
                          </div>
                          <ChevronDown
                            size={18}
                            style={{
                              color: "#facc15",
                              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                              transition: "transform 0.2s ease",
                              flexShrink: 0,
                            }}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div
                          style={{
                            padding: "0 1rem 1rem",
                            borderTop: "1px solid rgba(148,163,184,0.2)",
                          }}
                        >
                          {item.services && item.services.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.85rem" }}>
                              {item.services.map((s) => (
                                <span
                                  key={s.id}
                                  style={{
                                    padding: "0.2rem 0.55rem",
                                    borderRadius: "9999px",
                                    background: "rgba(51, 65, 85, 0.8)",
                                    color: "#e2e8f0",
                                    fontSize: "0.76rem",
                                  }}
                                >
                                  {s.name}
                                </span>
                              ))}
                            </div>
                          )}

                          {item.images && item.images.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem", marginTop: "0.85rem" }}>
                              {item.images.map((img) => {
                                const imgSrc = img.url.startsWith("http") ? img.url : `${apiUrl}${img.url}`;
                                return (
                                  <a
                                    key={img.id}
                                    href={imgSrc}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                      display: "block",
                                      width: 72,
                                      height: 72,
                                      borderRadius: 8,
                                      overflow: "hidden",
                                      border: "1px solid rgba(250, 204, 21, 0.35)",
                                    }}
                                  >
                                    <Image
                                      src={imgSrc}
                                      alt={img.fileName}
                                      width={72}
                                      height={72}
                                      unoptimized
                                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    />
                                  </a>
                                );
                              })}
                            </div>
                          )}

                          <div className={scss.maintenance__timeline}>
                            {item.history.map((h, i) => (
                              <div key={i} className={scss.maintenance__timeline_item}>
                                <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                                  {h.newStatus}
                                </div>
                                {h.note && (
                                  <div style={{ fontSize: "0.84rem", color: "#cbd5e1" }}>
                                    {h.note}
                                  </div>
                                )}
                                <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                                  {new Date(h.changedAt).toLocaleString()} &bull; {h.changedBy}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default MaintenanceRequestSection;

