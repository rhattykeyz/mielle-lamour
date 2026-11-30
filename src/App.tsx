import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { Route, Routes } from "react-router-dom";
import { RequireAccess } from "@/components/admin/RequireAccess";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageLoading } from "@/components/layout/PageLoading";
import { HomePage } from "@/pages/HomePage";

// Home stays eager so the first screen does not wait on another round trip.
// Every other page, including admin and the Excel export, loads when opened.
function load(
  factory: () => Promise<Record<string, ComponentType<any>>>,
  name: string,
): LazyExoticComponent<ComponentType<any>> {
  return lazy(async () => {
    const mod = await factory();
    return { default: mod[name] };
  });
}

const ServicesPage = load(() => import("@/pages/ServicesPage"), "ServicesPage");
const GalleryPage = load(() => import("@/pages/GalleryPage"), "GalleryPage");
const AboutPage = load(() => import("@/pages/AboutPage"), "AboutPage");
const DiscountsPage = load(() => import("@/pages/DiscountsPage"), "DiscountsPage");
const LuxuryPage = load(() => import("@/pages/LuxuryPage"), "LuxuryPage");
const EventInquiryPage = load(() => import("@/pages/EventInquiryPage"), "EventInquiryPage");
const BookPage = load(() => import("@/pages/BookPage"), "BookPage");
const ConfirmedPage = load(() => import("@/pages/ConfirmedPage"), "ConfirmedPage");
const ContactPage = load(() => import("@/pages/ContactPage"), "ContactPage");
const PrivacyPage = load(() => import("@/pages/PrivacyPage"), "PrivacyPage");
const CancellationPage = load(() => import("@/pages/CancellationPage"), "CancellationPage");
const ManageBookingPage = load(() => import("@/pages/ManageBookingPage"), "ManageBookingPage");
const AdminLayout = load(() => import("@/pages/admin/AdminLayout"), "AdminLayout");
const LoginPage = load(() => import("@/pages/admin/LoginPage"), "LoginPage");
const DashboardPage = load(() => import("@/pages/admin/DashboardPage"), "DashboardPage");
const CalendarPage = load(() => import("@/pages/admin/CalendarPage"), "CalendarPage");
const NewBookingPage = load(() => import("@/pages/admin/NewBookingPage"), "NewBookingPage");
const AdminServicesPage = load(() => import("@/pages/admin/ServicesPage"), "AdminServicesPage");
const AdminStaffPage = load(() => import("@/pages/admin/StaffPage"), "AdminStaffPage");
const AdminClientsPage = load(() => import("@/pages/admin/ClientsPage"), "AdminClientsPage");
const GalleryAdminPage = load(() => import("@/pages/admin/GalleryAdminPage"), "GalleryAdminPage");
const ContentPage = load(() => import("@/pages/admin/ContentPage"), "ContentPage");
const SettingsPage = load(() => import("@/pages/admin/SettingsPage"), "SettingsPage");
const ExportPage = load(() => import("@/pages/admin/ExportPage"), "ExportPage");
const ActivityPage = load(() => import("@/pages/admin/ActivityPage"), "ActivityPage");

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/discounts" element={<DiscountsPage />} />
        <Route path="/luxury" element={<LuxuryPage />} />
        <Route path="/events" element={<EventInquiryPage />} />
        <Route path="/book" element={<BookPage />} />
        <Route path="/book/confirmed" element={<ConfirmedPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/cancellation" element={<CancellationPage />} />
        <Route path="/manage/:token" element={<ManageBookingPage />} />
      </Route>
      <Route
        path="/admin/login"
        element={
          <Suspense fallback={<PageLoading />}>
            <LoginPage />
          </Suspense>
        }
      />
      <Route
        path="/admin"
        element={
          <Suspense fallback={<PageLoading />}>
            <AdminLayout />
          </Suspense>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="calendar" element={<RequireAccess permission="calendar"><CalendarPage /></RequireAccess>} />
        <Route path="bookings/new" element={<RequireAccess permission="bookings"><NewBookingPage /></RequireAccess>} />
        <Route path="services" element={<RequireAccess permission="services"><AdminServicesPage /></RequireAccess>} />
        <Route path="staff" element={<RequireAccess ownerOnly><AdminStaffPage /></RequireAccess>} />
        <Route path="clients" element={<RequireAccess permission="clients"><AdminClientsPage /></RequireAccess>} />
        <Route path="gallery" element={<RequireAccess permission="gallery"><GalleryAdminPage /></RequireAccess>} />
        <Route path="content" element={<RequireAccess permission="content"><ContentPage /></RequireAccess>} />
        <Route path="settings" element={<RequireAccess permission="settings"><SettingsPage /></RequireAccess>} />
        <Route path="export" element={<RequireAccess permission="export"><ExportPage /></RequireAccess>} />
        <Route path="activity" element={<RequireAccess permission="activity"><ActivityPage /></RequireAccess>} />
      </Route>
    </Routes>
  );
}
