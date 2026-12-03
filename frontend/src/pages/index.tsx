import Head from "next/head";
import Header from "@/component/Header";
import HeroSection from "@/component/HeroSection";
import DescriptionSection from "@/component/DescriptionSection";
import ServicesSection from "@/component/ServicesSection";
import AboutSection from "@/component/AboutSection";
import LocationSection from "@/component/LocationSection";
import TestimonialsSection from "@/component/TestimonialsSection";
import ContactSection from "@/component/ContactSection";
import Footer from "@/component/Footer";
import JCBRentSection from "@/component/RentJcbSection";
import MaintenanceRequestSection from "@/component/MaintenanceRequestSection";
import RentalNoticeModal from "@/component/RentalNoticeModal";

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Mamta Engineering Works",
  description:
    "Authorized JCB & Hitachi heavy machinery repair, hydraulic pump & seal kit service, and JCB/Hitachi equipment rental in Unjha, Mehsana, Gujarat.",
  telephone: "+91-9824462201",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Near Bus Station, Highway Road",
    addressLocality: "Unjha",
    addressRegion: "Gujarat",
    addressCountry: "IN",
  },
  areaServed: ["Gujarat", "Rajasthan", "Maharashtra", "India"],
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>
          Mamta Engineering Works | JCB &amp; Hitachi Repair, Service &amp; Rental — Unjha, Gujarat
        </title>
        <meta
          name="description"
          content="Expert JCB & Hitachi excavator maintenance, KPC & hydraulic seal kit repair, pin & bushing work, and heavy machinery rental in Unjha, Mehsana, Gujarat."
        />
        <meta
          name="keywords"
          content="JCB repair Unjha, Hitachi excavator service Gujarat, JCB rental Mehsana, KPC service, hydraulic pump repair, Mamta Engineering Works"
        />
        <meta
          property="og:title"
          content="Mamta Engineering Works | JCB & Hitachi Specialists"
        />
        <meta
          property="og:description"
          content="Book JCB & Hitachi maintenance service, track repair status, or rent heavy machinery across Gujarat and India."
        />
        <meta property="og:type" content="website" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />
      </Head>
      <RentalNoticeModal />
      <Header />
      <HeroSection />
      <DescriptionSection />
      <ServicesSection />
      <MaintenanceRequestSection />
      <AboutSection />
      <JCBRentSection />
      <LocationSection />
      <TestimonialsSection />
      <ContactSection />
      <Footer />
    </div>
  );
}
