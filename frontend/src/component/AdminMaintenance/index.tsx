import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
} from "@chakra-ui/react";
import { Download, Trash2, Eye, Plus, LogOut, Wrench, ArrowLeft, ChevronDown, MessageCircle, Printer, BellRing } from "lucide-react";
import Swal from "sweetalert2";
import scss from "./AdminMaintenance.module.scss";

interface SelectOption {
  value: string;
  label: string;
}

const AdminSelect: React.FC<{
  value: string;
  options: SelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
}> = ({ value, options, placeholder = "Select", onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={scss.admin__custom_select}>
      <button
        type="button"
        className={`${scss.admin__select_trigger} ${open ? scss["admin__select_trigger--open"] : ""}`}
        onClick={() => setOpen((p) => !p)}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <ChevronDown
          size={15}
          className={`${scss.admin__select_chevron} ${open ? scss["admin__select_chevron--open"] : ""}`}
        />
      </button>
      {open && (
        <ul className={scss.admin__select_menu}>
          {options.map((opt) => (
            <li
              key={opt.value}
              className={`${scss.admin__select_option} ${
                opt.value === value ? scss["admin__select_option--selected"] : ""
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

interface MaintenanceItem {
  id: number;
  requestNo: string;
  customerName: string;
  mobile: string;
  email?: string;
  brandId: number;
  brandName: string;
  modelName: string;
  modelYear?: number;
  serialNo?: string;
  state: string;
  district: string;
  village: string;
  description?: string;
  preferredDate?: string;
  status: string;
  priority: string;
  assignedTo?: string;
  adminNotes?: string;
  services: { id: number; name: string; category: string }[];
  images: { id: number; fileName: string; url: string }[];
  createdAt: string;
}

interface StatsResponse {
  total: number;
  byStatus: Record<string, number>;
  byBrand: Record<string, number>;
  byState: Record<string, number>;
}

interface CatalogBrand {
  id: number;
  name: string;
  active: boolean;
}

interface CatalogModel {
  id: number;
  brandId: number;
  brandName: string;
  modelName: string;
  category: string;
  active: boolean;
}

interface CatalogService {
  id: number;
  brandId: number;
  brandName: string;
  name: string;
  category: string;
  active: boolean;
}

interface AdminUserItem {
  id: number;
  username: string;
  fullName: string;
  role: string;
  active: boolean;
  createdAt: string;
}

interface RentalInquiryItem {
  id: number;
  name: string;
  email: string;
  mobile: string;
  equipmentType: string;
  state: string;
  district: string;
  village: string;
  rentTime: string;
  rate: number;
  createdAt: string;
}

const STATUSES = ["NEW", "CONTACTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

const AdminMaintenance: React.FC = () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
  const [adminToken, setAdminToken] = useState("");
  const [usernameInput, setUsernameInput] = useState("admin");
  const [passwordInput, setPasswordInput] = useState("");
  const [loggedInUser, setLoggedInUser] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<"requests" | "rentals" | "followup" | "catalog" | "users">("requests");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [requests, setRequests] = useState<MaintenanceItem[]>([]);
  const [rentals, setRentals] = useState<RentalInquiryItem[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [filterBrand, setFilterBrand] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterState, setFilterState] = useState("");
  const [search, setSearch] = useState("");

  // Selected detail modal
  const [selected, setSelected] = useState<MaintenanceItem | null>(null);
  const [techInput, setTechInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [statusNote, setStatusNote] = useState("");

  // Catalog state
  const [brands, setBrands] = useState<CatalogBrand[]>([]);
  const [models, setModels] = useState<CatalogModel[]>([]);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [newBrandName, setNewBrandName] = useState("");
  const [newModel, setNewModel] = useState({ brandId: "", modelName: "", category: "" });
  const [newService, setNewService] = useState({ brandId: "", name: "", category: "" });

  // Users & Password state
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [newUser, setNewUser] = useState({ username: "", password: "", fullName: "" });
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });

  const headers = useCallback(
    (json = true): HeadersInit => {
      const h: Record<string, string> = { "X-Admin-Token": adminToken };
      if (json) h["Content-Type"] = "application/json";
      return h;
    },
    [adminToken]
  );

  const loadAll = useCallback(async () => {
    if (!adminToken) return;
    try {
      const params = new URLSearchParams({ page: String(page), size: "15" });
      if (filterBrand) params.set("brandId", filterBrand);
      if (filterStatus) params.set("status", filterStatus);
      if (filterState) params.set("state", filterState);
      if (search.trim()) params.set("search", search.trim());

      const [statsRes, listRes, bRes, mRes, sRes, uRes, rRes] = await Promise.all([
        fetch(`${apiUrl}/api/admin/maintenance-requests/stats`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/maintenance-requests?${params.toString()}`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/brands`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/models`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/service-types`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/users`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/rent-requests`, { headers: headers(false) }),
      ]);

      if (statsRes.status === 401 || statsRes.status === 403) {
        window.sessionStorage.removeItem("mamta_admin_token");
        setAdminToken("");
        setAuthenticated(false);
        setAuthError("Session expired. Please log in again.");
        return;
      }

      const [statsData, listData, bData, mData, sData, uData, rData] = await Promise.all([
        statsRes.json(),
        listRes.json(),
        bRes.json(),
        mRes.json(),
        sRes.json(),
        uRes.json(),
        rRes.ok ? rRes.json() : [],
      ]);

      setStats(statsData);
      setRequests(listData.content || []);
      setTotalPages(Math.max(1, listData.totalPages || 1));
      setBrands(Array.isArray(bData) ? bData : []);
      setModels(Array.isArray(mData) ? mData : []);
      setServices(Array.isArray(sData) ? sData : []);
      setUsers(Array.isArray(uData) ? uData : []);
      setRentals(Array.isArray(rData) ? rData : []);
      setAuthenticated(true);
      setAuthError("");
    } catch {
      setAuthError("Failed to connect to backend.");
    }
  }, [adminToken, apiUrl, filterBrand, filterState, filterStatus, headers, page, search]);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("mamta_admin_token");
    const savedUser = window.sessionStorage.getItem("mamta_admin_user");
    if (saved) setAdminToken(saved);
    if (savedUser) setLoggedInUser(savedUser);
  }, []);

  useEffect(() => {
    if (adminToken) loadAll();
  }, [adminToken, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!usernameInput.trim() || !passwordInput) return;
    try {
      const res = await fetch(`${apiUrl}/api/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: usernameInput.trim(), password: passwordInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.message || "Invalid username or password");
        return;
      }
      window.sessionStorage.setItem("mamta_admin_token", json.token);
      window.sessionStorage.setItem("mamta_admin_user", json.fullName || json.username);
      setLoggedInUser(json.fullName || json.username);
      setAdminToken(json.token);
      setPasswordInput("");
    } catch {
      setAuthError("Could not reach backend server.");
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch(`${apiUrl}/api/admin/auth/logout`, { method: "POST", headers: headers(false) }).catch(() => {});
    }
    window.sessionStorage.removeItem("mamta_admin_token");
    window.sessionStorage.removeItem("mamta_admin_user");
    setAdminToken("");
    setAuthenticated(false);
  };

  const handleStatusChange = async (id: number, status: string, note?: string) => {
    const res = await fetch(`${apiUrl}/api/admin/maintenance-requests/${id}/status`, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({ status, note: note || null, changedBy: "ADMIN" }),
    });
    if (res.ok) {
      setSelected((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
      Swal.fire({ icon: "success", title: "Status Updated", timer: 1400, showConfirmButton: false });
      setStatusNote("");
      loadAll();
    }
  };

  const handleAssign = async (id: number) => {
    if (!techInput.trim()) return;
    const res = await fetch(`${apiUrl}/api/admin/maintenance-requests/${id}/assign`, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({ assignedTo: techInput.trim() }),
    });
    if (res.ok) {
      setSelected((prev) => (prev && prev.id === id ? { ...prev, assignedTo: techInput.trim() } : prev));
      Swal.fire({ icon: "success", title: "Technician Assigned", timer: 1400, showConfirmButton: false });
      loadAll();
    }
  };

  const handleSaveNotes = async (id: number) => {
    const res = await fetch(`${apiUrl}/api/admin/maintenance-requests/${id}/notes`, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({ adminNotes: notesInput }),
    });
    if (res.ok) {
      setSelected(null);
      Swal.fire({ icon: "success", title: "Notes Saved", timer: 1400, showConfirmButton: false });
      loadAll();
    }
  };

  const escapeHtml = (val?: string | number | null) =>
    String(val ?? "N/A")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const handlePrintJobCard = (item: MaintenanceItem) => {
    const servicesHtml = item.services
      .map(
        (s) =>
          `<li style="margin:4px 0;"><span style="display:inline-block;width:14px;height:14px;border:1.5px solid #111;margin-right:8px;vertical-align:middle;"></span>${escapeHtml(s.name)} <small style="color:#555;">(${escapeHtml(s.category)})</small></li>`
      )
      .join("");

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Job Card - ${escapeHtml(item.requestNo)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; max-width: 760px; margin: 0 auto; }
            h1 { margin: 0; font-size: 20px; }
            .sub { color: #4b5563; font-size: 13px; margin-bottom: 16px; }
            .box { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px 16px; margin-bottom: 14px; }
            .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 16px; font-size: 13px; }
            ul { list-style: none; padding: 0; margin: 6px 0 0; font-size: 13px; }
            .sig { display: flex; justify-content: space-between; margin-top: 40px; font-size: 12px; color: #374151; }
          </style>
        </head>
        <body>
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #f59e0b;padding-bottom:10px;margin-bottom:16px;">
            <div>
              <h1>Mamta Engineering Works — Technician Job Card</h1>
              <div class="sub">Near Bus Station, Highway Road, Unjha, Gujarat &bull; +91 98244 62201</div>
            </div>
            <div style="text-align:right;">
              <strong style="font-size:16px;">${escapeHtml(item.requestNo)}</strong><br/>
              <small>${new Date(item.createdAt).toLocaleDateString()}</small>
            </div>
          </div>
          <div class="box">
            <strong>Customer &amp; Location</strong>
            <div class="grid" style="margin-top:8px;">
              <div><b>Customer:</b> ${escapeHtml(item.customerName)}</div>
              <div><b>Mobile:</b> ${escapeHtml(item.mobile)}</div>
              <div><b>Location:</b> ${escapeHtml(item.village)}, ${escapeHtml(item.district)}, ${escapeHtml(item.state)}</div>
              <div><b>Preferred Date:</b> ${escapeHtml(item.preferredDate || "Flexible")}</div>
            </div>
          </div>
          <div class="box">
            <strong>Machine Details</strong>
            <div class="grid" style="margin-top:8px;">
              <div><b>Brand:</b> ${escapeHtml(item.brandName)}</div>
              <div><b>Model:</b> ${escapeHtml(item.modelName)} (${escapeHtml(item.modelYear)})</div>
              <div><b>Serial / Reg No:</b> ${escapeHtml(item.serialNo)}</div>
              <div><b>Technician:</b> ${escapeHtml(item.assignedTo || "Unassigned")}</div>
            </div>
          </div>
          <div class="box">
            <strong>Requested Service Checklist (${item.services.length})</strong>
            <ul>${servicesHtml}</ul>
            ${item.description ? `<p style="margin-top:10px;font-size:13px;"><b>Problem Details:</b> ${escapeHtml(item.description)}</p>` : ""}
          </div>
          <div class="box">
            <strong>Technician Remarks / Notes</strong>
            <p style="min-height:48px;font-size:13px;">${escapeHtml(item.adminNotes || "")}</p>
          </div>
          <div class="sig">
            <div>Technician Signature: ______________________</div>
            <div>Customer Signature: ______________________</div>
          </div>
        </body>
      </html>
    `;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    const cleanup = () => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    };
    iframe.contentWindow.onafterprint = cleanup;
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(cleanup, 60000);
  };

  const handleDelete = async (id: number) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "Delete Request?",
      text: "This will soft-delete the request from active views.",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
    });
    if (!confirm.isConfirmed) return;
    await fetch(`${apiUrl}/api/admin/maintenance-requests/${id}`, {
      method: "DELETE",
      headers: headers(false),
    });
    loadAll();
  };

  const handleExport = async () => {
    const params = new URLSearchParams();
    if (filterBrand) params.set("brandId", filterBrand);
    if (filterStatus) params.set("status", filterStatus);
    if (filterState) params.set("state", filterState);
    if (search.trim()) params.set("search", search.trim());

    const res = await fetch(`${apiUrl}/api/admin/maintenance-requests/export?${params.toString()}`, {
      headers: headers(false),
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "maintenance-requests.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const res = await fetch(`${apiUrl}/api/admin/brands`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ name: newBrandName.trim(), active: true }),
    });
    if (res.ok) {
      setNewBrandName("");
      loadAll();
    }
  };

  const handleAddModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModel.brandId || !newModel.modelName.trim() || !newModel.category.trim()) return;
    const res = await fetch(`${apiUrl}/api/admin/models`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        brandId: Number(newModel.brandId),
        modelName: newModel.modelName.trim(),
        category: newModel.category.trim(),
        active: true,
      }),
    });
    if (res.ok) {
      setNewModel({ brandId: "", modelName: "", category: "" });
      loadAll();
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.brandId || !newService.name.trim() || !newService.category.trim()) return;
    const res = await fetch(`${apiUrl}/api/admin/service-types`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        brandId: Number(newService.brandId),
        name: newService.name.trim(),
        category: newService.category.trim(),
        active: true,
      }),
    });
    if (res.ok) {
      setNewService({ brandId: "", name: "", category: "" });
      loadAll();
    }
  };

  const toggleCatalogItem = async (type: "brands" | "models" | "service-types", id: number) => {
    await fetch(`${apiUrl}/api/admin/${type}/${id}/toggle`, {
      method: "PATCH",
      headers: headers(false),
    });
    loadAll();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/api/admin/auth/change-password`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(pwForm),
    });
    const json = await res.json();
    if (!res.ok) {
      Swal.fire({ icon: "error", title: "Error", text: json.message || "Failed to update password" });
      return;
    }
    setPwForm({ currentPassword: "", newPassword: "" });
    Swal.fire({ icon: "success", title: "Password Updated", timer: 1600, showConfirmButton: false });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.username.trim() || !newUser.password || !newUser.fullName.trim()) return;
    const res = await fetch(`${apiUrl}/api/admin/users`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(newUser),
    });
    const json = await res.json();
    if (!res.ok) {
      Swal.fire({ icon: "error", title: "Error", text: json.message || "Failed to create user" });
      return;
    }
    setNewUser({ username: "", password: "", fullName: "" });
    loadAll();
  };

  const handleToggleUser = async (id: number) => {
    const res = await fetch(`${apiUrl}/api/admin/users/${id}/toggle`, {
      method: "PATCH",
      headers: headers(false),
    });
    if (!res.ok) {
      const json = await res.json();
      Swal.fire({ icon: "error", title: "Error", text: json.message || "Cannot update user" });
      return;
    }
    loadAll();
  };

  if (!authenticated) {
    return (
      <div className={scss.admin} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <form className={scss.admin__card} style={{ maxWidth: 420, width: "100%" }} onSubmit={handleLogin}>
          <h1 style={{ fontSize: "1.35rem", fontWeight: 800, marginBottom: "0.75rem" }}>
            <Wrench size={18} style={{ display: "inline", marginRight: 6, color: "#facc15" }} />
            Maintenance Admin Login
          </h1>
          <p style={{ fontSize: "0.85rem", color: "#94a3b8", marginBottom: "1rem" }}>
            Sign in with your admin account from the <code>users</code> table.
          </p>
          <input
            type="text"
            className={scss.admin__input}
            placeholder="Username"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            style={{ marginBottom: "0.75rem" }}
          />
          <input
            type="password"
            className={scss.admin__input}
            placeholder="Password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            style={{ marginBottom: "0.85rem" }}
          />
          {authError && (
            <p style={{ color: "#fca5a5", fontSize: "0.85rem", marginBottom: "0.75rem" }}>{authError}</p>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Link href="/" style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
              &larr; Back to Website
            </Link>
            <button type="submit" className={scss.admin__btn}>
              Unlock Dashboard
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className={scss.admin}>
      <div className={scss.admin__container}>
        <div className={scss.admin__topbar}>
          <h1>
            Mamta Engineering <span>Maintenance Admin</span>
          </h1>
          <div style={{ display: "flex", gap: "0.65rem" }}>
            <Link href="/" className={`${scss.admin__btn} ${scss["admin__btn--secondary"]}`}>
              <ArrowLeft size={15} /> Website
            </Link>
            <button type="button" className={`${scss.admin__btn} ${scss["admin__btn--danger"]}`} onClick={handleLogout}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>

        {stats && (
          <div className={scss.admin__stats_grid}>
            <div className={scss.admin__stat_box}>
              <div className="label">Total Requests</div>
              <div className="value">{stats.total}</div>
            </div>
            {STATUSES.map((st) => (
              <div key={st} className={scss.admin__stat_box}>
                <div className="label">{st.replace("_", " ")}</div>
                <div className="value">{stats.byStatus[st] || 0}</div>
              </div>
            ))}
            {Object.entries(stats.byBrand).map(([brandName, count]) => (
              <div key={brandName} className={scss.admin__stat_box}>
                <div className="label">Brand: {brandName}</div>
                <div className="value">{count}</div>
              </div>
            ))}
          </div>
        )}

        <div className={scss.admin__tabs}>
          <button
            type="button"
            className={`${scss.admin__tab} ${tab === "requests" ? scss["admin__tab--active"] : ""}`}
            onClick={() => setTab("requests")}
          >
            Service Requests
          </button>
          <button
            type="button"
            className={`${scss.admin__tab} ${tab === "rentals" ? scss["admin__tab--active"] : ""}`}
            onClick={() => setTab("rentals")}
          >
            Rental Inquiries ({rentals.length})
          </button>
          <button
            type="button"
            className={`${scss.admin__tab} ${tab === "followup" ? scss["admin__tab--active"] : ""}`}
            onClick={() => setTab("followup")}
          >
            <BellRing size={14} style={{ display: "inline", marginRight: 5 }} />
            Due for Service
          </button>
          <button
            type="button"
            className={`${scss.admin__tab} ${tab === "catalog" ? scss["admin__tab--active"] : ""}`}
            onClick={() => setTab("catalog")}
          >
            Brands, Models &amp; Services Catalog
          </button>
          <button
            type="button"
            className={`${scss.admin__tab} ${tab === "users" ? scss["admin__tab--active"] : ""}`}
            onClick={() => setTab("users")}
          >
            Users &amp; Password ({loggedInUser || "Admin"})
          </button>
        </div>

        {tab === "requests" ? (
          <div className={scss.admin__card}>
            <div className={scss.admin__filters}>
              <input
                type="text"
                className={scss.admin__input}
                placeholder="Search MR-ID, name, mobile..."
                value={search}
                onChange={(e) => {
                  setPage(0);
                  setSearch(e.target.value);
                }}
              />
              <AdminSelect
                value={filterBrand}
                placeholder="All Brands"
                options={[
                  { value: "", label: "All Brands" },
                  ...brands.map((b) => ({ value: String(b.id), label: b.name })),
                ]}
                onChange={(val) => {
                  setPage(0);
                  setFilterBrand(val);
                }}
              />
              <AdminSelect
                value={filterStatus}
                placeholder="All Statuses"
                options={[
                  { value: "", label: "All Statuses" },
                  ...STATUSES.map((s) => ({ value: s, label: s })),
                ]}
                onChange={(val) => {
                  setPage(0);
                  setFilterStatus(val);
                }}
              />
              <input
                type="text"
                className={scss.admin__input}
                placeholder="Filter by State..."
                value={filterState}
                onChange={(e) => {
                  setPage(0);
                  setFilterState(e.target.value);
                }}
              />
              <button type="button" className={scss.admin__btn} onClick={handleExport}>
                <Download size={15} /> Export CSV
              </button>
            </div>

            <div className={scss.admin__table_wrap}>
              <table className={scss.admin__table}>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Date</th>
                    <th>Customer Name</th>
                    <th>Mobile No</th>
                    <th>Brand</th>
                    <th>Model</th>
                    <th>Services</th>
                    <th>State</th>
                    <th>District</th>
                    <th>Village</th>
                    <th>Status</th>
                    <th>Technician</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.requestNo}</strong>
                      </td>
                      <td style={{ whiteSpace: "nowrap", color: "#cbd5e1" }}>
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td>{r.customerName}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.mobile}</td>
                      <td>{r.brandName}</td>
                      <td>
                        {r.modelName}
                        {r.modelYear ? ` (${r.modelYear})` : ""}
                      </td>
                      <td>
                        {r.services.slice(0, 2).map((s) => (
                          <span key={s.id} className={scss.admin__service_pill}>
                            {s.name}
                          </span>
                        ))}
                        {r.services.length > 2 && (
                          <button
                            type="button"
                            className={`${scss.admin__service_pill} ${scss["admin__service_pill--more"]}`}
                            onClick={() => {
                              setSelected(r);
                              setTechInput(r.assignedTo || "");
                              setNotesInput(r.adminNotes || "");
                            }}
                          >
                            +{r.services.length - 2} more
                          </button>
                        )}
                      </td>
                      <td>{r.state}</td>
                      <td>{r.district}</td>
                      <td>{r.village}</td>
                      <td>
                        <AdminSelect
                          value={r.status}
                          options={STATUSES.map((s) => ({ value: s, label: s }))}
                          onChange={(val) => handleStatusChange(r.id, val)}
                        />
                      </td>
                      <td>{r.assignedTo || "Unassigned"}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          className={`${scss.admin__btn} ${scss["admin__btn--secondary"]}`}
                          style={{ marginRight: 6 }}
                          onClick={() => {
                            setSelected(r);
                            setTechInput(r.assignedTo || "");
                            setNotesInput(r.adminNotes || "");
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className={`${scss.admin__btn} ${scss["admin__btn--danger"]}`}
                          onClick={() => handleDelete(r.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {requests.length === 0 && (
                    <tr>
                      <td colSpan={13} style={{ textAlign: "center", color: "#94a3b8" }}>
                        No maintenance requests match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem" }}>
              <button
                type="button"
                className={`${scss.admin__btn} ${scss["admin__btn--secondary"]}`}
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: "0.85rem", color: "#cbd5e1" }}>
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                className={`${scss.admin__btn} ${scss["admin__btn--secondary"]}`}
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        ) : tab === "rentals" ? (
          <div className={scss.admin__card}>
            <h2 style={{ fontWeight: 700, marginBottom: "0.85rem", color: "#facc15" }}>
              Equipment Rental Inquiries
            </h2>
            <div className={scss.admin__table_wrap}>
              <table className={scss.admin__table}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Email</th>
                    <th>Equipment</th>
                    <th>Duration</th>
                    <th>Rate (₹)</th>
                    <th>Location</th>
                    <th>WhatsApp</th>
                  </tr>
                </thead>
                <tbody>
                  {rentals.map((r) => (
                    <tr key={r.id}>
                      <td><strong>#{r.id}</strong></td>
                      <td style={{ whiteSpace: "nowrap" }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td>{r.name}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.mobile}</td>
                      <td>{r.email}</td>
                      <td>{r.equipmentType}</td>
                      <td>{r.rentTime}</td>
                      <td>₹{r.rate}</td>
                      <td>{r.village}, {r.district}, {r.state}</td>
                      <td>
                        <a
                          href={`https://wa.me/91${r.mobile.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Hello ${r.name}, regarding your ${r.equipmentType} rental inquiry (#${r.id}) for ${r.rentTime} at ${r.village}, ${r.district}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={scss.admin__btn}
                          style={{ background: "#25d366", color: "#0f172a" }}
                        >
                          <MessageCircle size={14} /> Chat
                        </a>
                      </td>
                    </tr>
                  ))}
                  {rentals.length === 0 && (
                    <tr>
                      <td colSpan={10} style={{ textAlign: "center", color: "#94a3b8" }}>
                        No rental inquiries found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === "followup" ? (
          <div className={scss.admin__card}>
            <h2 style={{ fontWeight: 700, marginBottom: "0.5rem", color: "#facc15" }}>
              Preventive Maintenance Follow-Up (Completed Jobs)
            </h2>
            <p style={{ fontSize: "0.85rem", color: "#94a3b8", marginBottom: "1rem" }}>
              Send periodic 250-hr / 500-hr service reminders to customers whose previous service is completed.
            </p>
            <div className={scss.admin__table_wrap}>
              <table className={scss.admin__table}>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Completed / Created</th>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Machine</th>
                    <th>Location</th>
                    <th>Reminder</th>
                  </tr>
                </thead>
                <tbody>
                  {requests
                    .filter((r) => r.status === "COMPLETED")
                    .map((r) => {
                      const daysAgo = Math.max(
                        0,
                        Math.floor((Date.now() - new Date(r.createdAt).getTime()) / (1000 * 60 * 60 * 24))
                      );
                      return (
                        <tr key={r.id}>
                          <td><strong>{r.requestNo}</strong></td>
                          <td>{daysAgo === 0 ? "Today" : `${daysAgo} day(s) ago`}</td>
                          <td>{r.customerName}</td>
                          <td>{r.mobile}</td>
                          <td>{r.brandName} {r.modelName}</td>
                          <td>{r.village}, {r.district}</td>
                          <td>
                            <a
                              href={`https://wa.me/91${r.mobile.replace(/\D/g, "")}?text=${encodeURIComponent(
                                `Hello ${r.customerName}, it's time for your periodic preventive checkup (engine oil, hydraulic filter & greasing) for your ${r.brandName} ${r.modelName} (last service ${r.requestNo}). Reply to schedule a technician! - Mamta Engineering Works`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={scss.admin__btn}
                              style={{ background: "#25d366", color: "#0f172a", textDecoration: "none" }}
                            >
                              <MessageCircle size={14} /> Send Reminder
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  {requests.filter((r) => r.status === "COMPLETED").length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>
                        No completed requests found on this page yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === "catalog" ? (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            {/* Brands */}
            <div className={scss.admin__card}>
              <h2 style={{ fontWeight: 700, marginBottom: "0.75rem", color: "#facc15" }}>Brands</h2>
              <form onSubmit={handleAddBrand} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.85rem" }}>
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="New Brand Name (e.g. Kobelco, Tata)"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                />
                <button type="submit" className={scss.admin__btn}>
                  <Plus size={15} /> Add Brand
                </button>
              </form>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {brands.map((b) => (
                  <span key={b.id} className={scss.admin__badge}>
                    {b.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Models */}
            <div className={scss.admin__card}>
              <h2 style={{ fontWeight: 700, marginBottom: "0.75rem", color: "#facc15" }}>Machine Models</h2>
              <form onSubmit={handleAddModel} className={scss.admin__filters}>
                <AdminSelect
                  value={newModel.brandId}
                  placeholder="Select Brand"
                  options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
                  onChange={(val) => setNewModel((p) => ({ ...p, brandId: val }))}
                />
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="Model Name (e.g. ZX220)"
                  value={newModel.modelName}
                  onChange={(e) => setNewModel((p) => ({ ...p, modelName: e.target.value }))}
                />
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="Category (e.g. Excavator)"
                  value={newModel.category}
                  onChange={(e) => setNewModel((p) => ({ ...p, category: e.target.value }))}
                />
                <button type="submit" className={scss.admin__btn}>
                  <Plus size={15} /> Add Model
                </button>
              </form>
              <div className={scss.admin__table_wrap}>
                <table className={scss.admin__table}>
                  <thead>
                    <tr><th>Brand</th><th>Model</th><th>Category</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {models.map((m) => (
                      <tr key={m.id}>
                        <td>{m.brandName}</td>
                        <td>{m.modelName}</td>
                        <td>{m.category}</td>
                        <td>
                          <button
                            type="button"
                            className={`${scss.admin__btn} ${m.active ? "" : scss["admin__btn--secondary"]}`}
                            onClick={() => toggleCatalogItem("models", m.id)}
                          >
                            {m.active ? "Active" : "Disabled"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Service Types */}
            <div className={scss.admin__card}>
              <h2 style={{ fontWeight: 700, marginBottom: "0.75rem", color: "#facc15" }}>Service Types</h2>
              <form onSubmit={handleAddService} className={scss.admin__filters}>
                <AdminSelect
                  value={newService.brandId}
                  placeholder="Select Brand"
                  options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
                  onChange={(val) => setNewService((p) => ({ ...p, brandId: val }))}
                />
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="Service Name"
                  value={newService.name}
                  onChange={(e) => setNewService((p) => ({ ...p, name: e.target.value }))}
                />
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="Category (e.g. Hydraulics)"
                  value={newService.category}
                  onChange={(e) => setNewService((p) => ({ ...p, category: e.target.value }))}
                />
                <button type="submit" className={scss.admin__btn}>
                  <Plus size={15} /> Add Service
                </button>
              </form>
              <div className={scss.admin__table_wrap}>
                <table className={scss.admin__table}>
                  <thead>
                    <tr><th>Brand</th><th>Service</th><th>Category</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {services.map((s) => (
                      <tr key={s.id}>
                        <td>{s.brandName}</td>
                        <td>{s.name}</td>
                        <td>{s.category}</td>
                        <td>
                          <button
                            type="button"
                            className={`${scss.admin__btn} ${s.active ? "" : scss["admin__btn--secondary"]}`}
                            onClick={() => toggleCatalogItem("service-types", s.id)}
                          >
                            {s.active ? "Active" : "Disabled"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            <div className={scss.admin__card}>
              <h2 style={{ fontWeight: 700, marginBottom: "0.75rem", color: "#facc15" }}>Change Your Password</h2>
              <form onSubmit={handleChangePassword} className={scss.admin__filters}>
                <input
                  type="password"
                  className={scss.admin__input}
                  placeholder="Current Password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                />
                <input
                  type="password"
                  className={scss.admin__input}
                  placeholder="New Password (min 6 chars)"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                />
                <button type="submit" className={scss.admin__btn}>
                  Update Password
                </button>
              </form>
            </div>

            <div className={scss.admin__card}>
              <h2 style={{ fontWeight: 700, marginBottom: "0.75rem", color: "#facc15" }}>Manage Admin Users</h2>
              <form onSubmit={handleCreateUser} className={scss.admin__filters}>
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="Username"
                  value={newUser.username}
                  onChange={(e) => setNewUser((p) => ({ ...p, username: e.target.value }))}
                />
                <input
                  type="text"
                  className={scss.admin__input}
                  placeholder="Full Name"
                  value={newUser.fullName}
                  onChange={(e) => setNewUser((p) => ({ ...p, fullName: e.target.value }))}
                />
                <input
                  type="password"
                  className={scss.admin__input}
                  placeholder="Password (min 6 chars)"
                  value={newUser.password}
                  onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                />
                <button type="submit" className={scss.admin__btn}>
                  <Plus size={15} /> Add Admin User
                </button>
              </form>
              <div className={scss.admin__table_wrap}>
                <table className={scss.admin__table}>
                  <thead>
                    <tr><th>Username</th><th>Full Name</th><th>Role</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.username}</td>
                        <td>{u.fullName}</td>
                        <td>{u.role}</td>
                        <td>
                          <button
                            type="button"
                            className={`${scss.admin__btn} ${u.active ? "" : scss["admin__btn--secondary"]}`}
                            onClick={() => handleToggleUser(u.id)}
                          >
                            {u.active ? "Active" : "Disabled"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Request Detail Drawer (Right-side Chakra Drawer) */}
      <Drawer
        isOpen={Boolean(selected)}
        placement="right"
        size="lg"
        onClose={() => setSelected(null)}
      >
        <DrawerOverlay bg="rgba(2, 6, 23, 0.78)" backdropFilter="blur(6px)" />
        <DrawerContent
          bgGradient="linear(to-b, #1e293b, #0f172a)"
          color="#f8fafc"
          borderLeft="1px solid rgba(250, 204, 21, 0.35)"
        >
          <DrawerCloseButton
            color="#facc15"
            border="1px solid rgba(148, 163, 184, 0.3)"
            borderRadius="md"
            top="14px"
            right="14px"
            _hover={{ borderColor: "#facc15", bg: "rgba(30, 41, 59, 0.9)" }}
          />
          {selected && (
            <>
              <DrawerHeader
                borderBottomWidth="1px"
                borderColor="rgba(148, 163, 184, 0.2)"
                py="1rem"
                pr="3rem"
              >
                <div style={{ fontSize: "0.72rem", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Maintenance Request Details
                </div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#facc15" }}>
                  {selected.requestNo} — {selected.customerName}
                </div>
              </DrawerHeader>

              <DrawerBody py="1rem" overflowY="auto">
                <div className={scss.admin__modal_section}>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                    REQUEST &amp; CUSTOMER DETAILS
                  </div>
                  <div className={scss.admin__detail_grid}>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Request ID</div>
                      <div className="detail_val">{selected.requestNo}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Created Date</div>
                      <div className="detail_val">{new Date(selected.createdAt).toLocaleString()}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Customer Name</div>
                      <div className="detail_val">{selected.customerName}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Mobile No</div>
                      <div className="detail_val">{selected.mobile}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Email ID</div>
                      <div className="detail_val">{selected.email || "N/A"}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Preferred Date</div>
                      <div className="detail_val">{selected.preferredDate || "Flexible"}</div>
                    </div>
                  </div>
                </div>

                <div className={scss.admin__modal_section}>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                    MACHINE &amp; LOCATION
                  </div>
                  <div className={scss.admin__detail_grid}>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Machine Brand</div>
                      <div className="detail_val">{selected.brandName}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Model</div>
                      <div className="detail_val">{selected.modelName}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Model Year</div>
                      <div className="detail_val">{selected.modelYear || "N/A"}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Serial / Reg. No</div>
                      <div className="detail_val">{selected.serialNo || "N/A"}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">State</div>
                      <div className="detail_val">{selected.state}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">District</div>
                      <div className="detail_val">{selected.district}</div>
                    </div>
                    <div className={scss.admin__detail_item}>
                      <div className="detail_label">Village / Town</div>
                      <div className="detail_val">{selected.village}</div>
                    </div>
                  </div>
                </div>

                <div className={scss.admin__modal_section}>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                    REQUESTED SERVICES ({selected.services.length})
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {selected.services.map((s) => (
                      <span key={s.id} className={scss.admin__service_pill}>
                        {s.name} ({s.category})
                      </span>
                    ))}
                  </div>
                  {selected.description && (
                    <div style={{ marginTop: "0.75rem", fontSize: "0.86rem", color: "#cbd5e1" }}>
                      <strong>Problem Details:</strong> {selected.description}
                    </div>
                  )}
                </div>

                {selected.images.length > 0 && (
                  <div className={scss.admin__modal_section}>
                    <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                      ATTACHED PHOTOS ({selected.images.length})
                    </div>
                    <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                      {selected.images.map((img) => {
                        const imgSrc = img.url.startsWith("http") ? img.url : `${apiUrl}${img.url}`;
                        return (
                          <a
                            key={img.id}
                            href={imgSrc}
                            target="_blank"
                            rel="noreferrer"
                            className={scss.admin__photo_thumb}
                          >
                            <Image
                              src={imgSrc}
                              alt={img.fileName}
                              width={88}
                              height={88}
                              unoptimized
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={scss.admin__modal_section}>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                    ASSIGN TECHNICIAN
                  </div>
                  <div className={scss.admin__modal_row}>
                    <input
                      type="text"
                      className={scss.admin__input}
                      placeholder="Assign technician name..."
                      value={techInput}
                      onChange={(e) => setTechInput(e.target.value)}
                    />
                    <button type="button" className={scss.admin__btn} onClick={() => handleAssign(selected.id)}>
                      Assign
                    </button>
                  </div>
                </div>

                <div className={scss.admin__modal_section}>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                    UPDATE STATUS
                  </div>
                  <div className={scss.admin__modal_row}>
                    <input
                      type="text"
                      className={scss.admin__input}
                      placeholder="Status change note (optional)"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                    />
                    <div style={{ minWidth: 165 }}>
                      <AdminSelect
                        value={selected.status}
                        options={STATUSES.map((s) => ({ value: s, label: s }))}
                        onChange={(val) => handleStatusChange(selected.id, val, statusNote)}
                      />
                    </div>
                  </div>
                </div>

                <div className={scss.admin__modal_section} style={{ marginBottom: 0 }}>
                  <div style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700, marginBottom: "0.5rem" }}>
                    INTERNAL ADMIN NOTES
                  </div>
                  <textarea
                    className={scss.admin__input}
                    rows={3}
                    placeholder="Internal admin notes..."
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                  />
                </div>
              </DrawerBody>

              <DrawerFooter
                borderTopWidth="1px"
                borderColor="rgba(148, 163, 184, 0.2)"
                justifyContent="space-between"
                flexWrap="wrap"
                gap="0.6rem"
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  <a
                    href={`https://wa.me/91${selected.mobile.replace(/\D/g, "")}?text=${encodeURIComponent(
                      `Hello ${selected.customerName}, update on your service request ${selected.requestNo} (${selected.brandName} ${selected.modelName}):\nStatus: ${selected.status}${
                        selected.assignedTo ? `\nAssigned Technician: ${selected.assignedTo}` : ""
                      }\n- Mamta Engineering Works`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={scss.admin__btn}
                    style={{ background: "#25d366", color: "#0f172a", textDecoration: "none" }}
                  >
                    <MessageCircle size={15} /> Send WhatsApp Update
                  </a>
                  <button
                    type="button"
                    className={`${scss.admin__btn} ${scss["admin__btn--secondary"]}`}
                    onClick={() => handlePrintJobCard(selected)}
                  >
                    <Printer size={15} /> Print Job Card
                  </button>
                </div>
                <button
                  type="button"
                  className={scss.admin__btn}
                  onClick={() => handleSaveNotes(selected.id)}
                >
                  Save Notes &amp; Close
                </button>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
};

export default AdminMaintenance;

