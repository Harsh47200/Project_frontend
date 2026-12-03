import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Download, Trash2, Eye, Plus, LogOut, Wrench, ArrowLeft, ChevronDown } from "lucide-react";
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

const STATUSES = ["NEW", "CONTACTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

const AdminMaintenance: React.FC = () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
  const [adminToken, setAdminToken] = useState("");
  const [usernameInput, setUsernameInput] = useState("admin");
  const [passwordInput, setPasswordInput] = useState("");
  const [loggedInUser, setLoggedInUser] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<"requests" | "catalog" | "users">("requests");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [requests, setRequests] = useState<MaintenanceItem[]>([]);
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

      const [statsRes, listRes, bRes, mRes, sRes, uRes] = await Promise.all([
        fetch(`${apiUrl}/api/admin/maintenance-requests/stats`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/maintenance-requests?${params.toString()}`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/brands`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/models`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/service-types`, { headers: headers(false) }),
        fetch(`${apiUrl}/api/admin/users`, { headers: headers(false) }),
      ]);

      if (statsRes.status === 401 || statsRes.status === 403) {
        window.sessionStorage.removeItem("mamta_admin_token");
        setAdminToken("");
        setAuthenticated(false);
        setAuthError("Session expired. Please log in again.");
        return;
      }

      const [statsData, listData, bData, mData, sData, uData] = await Promise.all([
        statsRes.json(),
        listRes.json(),
        bRes.json(),
        mRes.json(),
        sRes.json(),
        uRes.json(),
      ]);

      setStats(statsData);
      setRequests(listData.content || []);
      setTotalPages(Math.max(1, listData.totalPages || 1));
      setBrands(Array.isArray(bData) ? bData : []);
      setModels(Array.isArray(mData) ? mData : []);
      setServices(Array.isArray(sData) ? sData : []);
      setUsers(Array.isArray(uData) ? uData : []);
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

      {/* Request Detail Modal */}
      {selected && (
        <div className={scss.admin__modal_backdrop} onClick={() => setSelected(null)}>
          <div className={scss.admin__modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Maintenance Request Details
                </div>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#facc15" }}>
                  {selected.requestNo} — {selected.customerName}
                </h2>
              </div>
              <button
                type="button"
                className={`${scss.admin__btn} ${scss["admin__btn--secondary"]}`}
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>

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
              <button
                type="button"
                className={scss.admin__btn}
                style={{ marginTop: "0.6rem" }}
                onClick={() => handleSaveNotes(selected.id)}
              >
                Save Notes &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMaintenance;

