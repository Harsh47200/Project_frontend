import Header from "@/component/Header";
import Footer from "@/component/Footer";
import AdminMaintenance from "@/component/AdminMaintenance";

export default function AdminMaintenancePage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "#0f172a" }}>
      <Header />
      <main style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <AdminMaintenance />
      </main>
      <Footer />
    </div>
  );
}
