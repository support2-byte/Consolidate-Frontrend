import AddConsignment from "./pages/consignments/AddConsignment";
import AuthorizeCustomers from "./pages/Customers/AuthorizeCustomers";
import Banks from "./pages/admin/Banks";
import BarcodePrintTest from "./pages/admin/BarcodePrintTest";
import BookingConfirmationsPage from "./pages/bookings/BookingConfirmations";
import BugReportPage from "./pages/admin/BugReport";
import Categories from "./pages/admin/Categories";
import ChatSupportPage from "./pages/admin/ChatSupportPage";
import CompaniesPage from "./pages/admin/CompaniesPage";
import Consignments from "./pages/consignments/Consignments";
import ContainerForm from "./pages/Containers/AddContainer";
import ContainerReleases from "./pages/Containers/ContainerReleases";
import CustomerAdd from "./pages/Customers/AddCustomer";
import CustomerDetail from "./pages/Customers/CustomerDetail";
import CustomerRequests from "./pages/Customers/CustomerRequests";
import Customers from "./pages/Customers/Customers";
import DashboardCharts from "./pages/dashboard/DashboardCharts";
import DashboardLayout from "./pages/dashboard/Dashboard";
import DocumentTemplatesPage from "./pages/admin/DocumentTemplatesPage";
import DriversPage from "./pages/admin/DriversPage";
import ETAMonitoringPage from "./pages/eta-monitoring/ETAMonitoringPage";
import FinanceOverview from "./pages/finance/FinancePage";
import ForgotPassword from "./pages/auth/ForgotPassword";
import InvoicesPage from "./pages/finance/InvoicesPage";
import KycCustomerDetailPage from "./pages/kyc/KycCustomerDetailPage";
import KycCustomers from "./pages/kyc/KycCustomers";
import KycLogsPage from "./pages/kyc/KycLogsPage";
import KycSubmissionsPage from "./pages/kyc/KycSubmissions";
import Login from "./pages/auth/Login";
import { Navigate, Outlet, createBrowserRouter } from "react-router-dom";
import NotificationSettings from "./pages/notifications/NotificationSetting";
import OrderForm from "./pages/Orders/AddOrder";
import OrderTrackingPage from "./pages/tracking/OrderTrackingPage";
import OrderView from "./pages/Orders/OrderView";
import OrdersList from "./pages/Orders/Orders";
import PaymentTypes from "./pages/admin/PaymentTypes";
import Places from "./pages/admin/Places";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ReportsPage from "./pages/reports/ReportsPage";
import RolePermissions from "./pages/users/RolePermissions";
import StatusesPage from "./pages/admin/NewEtaSetup";
import SystemRatesPage from "./pages/admin/SystemSettings";
import ThirdParties from "./pages/admin/ThirdParties";
import TrackingPage from "./pages/tracking/TrackingPage";
import Unauthorized from "./pages/auth/Unauthorized";
import UsersManagement from "./pages/users/UserModule";
import Vendors from "./pages/Vendors/Vendors";
import VendorsForm from "./pages/Vendors/AddVendors";
import Vessels from "./pages/admin/Vessels";
import ViewConsignmentPage from "./pages/consignments/ViewConsignment";
import ZohoInvoicesPage from "./pages/finance/ZohoInvoicesPage";

export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/unauthorized", element: <Unauthorized /> },

  {
    path: "/",
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardCharts /> },
      { path: "dashboard", element: <DashboardCharts /> },

      {
        path: "customers",
        element: (
          <ProtectedRoute permission={{ module: "customers", action: "view" }}>
            <Customers />
          </ProtectedRoute>
        ),
      },
      {
        path: "customers/party/:zohoId",
        element: (
          <ProtectedRoute permission={{ module: "customers", action: "view" }}>
            <CustomerDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: "customers/add",
        element: (
          <ProtectedRoute
            permission={{ module: "customers", action: "create" }}
          >
            <CustomerAdd mode="add" />
          </ProtectedRoute>
        ),
      },
      {
        path: "customers/:id/edit",
        element: (
          <ProtectedRoute permission={{ module: "customers", action: "edit" }}>
            <CustomerAdd mode="edit" />
          </ProtectedRoute>
        ),
      },

      {
        path: "vendors",
        element: (
          <ProtectedRoute permission={{ module: "vendors", action: "view" }}>
            <Vendors />
          </ProtectedRoute>
        ),
      },
      {
        path: "vendors/add",
        element: (
          <ProtectedRoute permission={{ module: "vendors", action: "create" }}>
            <VendorsForm mode="add" />
          </ProtectedRoute>
        ),
      },
      {
        path: "vendors/:id/edit",
        element: (
          <ProtectedRoute permission={{ module: "vendors", action: "edit" }}>
            <VendorsForm mode="edit" />
          </ProtectedRoute>
        ),
      },

      {
        path: "containers",
        element: (
          <ProtectedRoute permission={{ module: "containers", action: "view" }}>
            <ContainerForm />
          </ProtectedRoute>
        ),
      },
      {
        path: "containers/release",
        element: (
          <ProtectedRoute permission={{ module: "release", action: "view" }}>
            <ContainerReleases />
          </ProtectedRoute>
        ),
      },

      {
        path: "orders",
        element: (
          <ProtectedRoute permission={{ module: "orders", action: "view" }}>
            <OrdersList />
          </ProtectedRoute>
        ),
      },
      {
        path: "orders/add",
        element: (
          <ProtectedRoute permission={{ module: "orders", action: "create" }}>
            <OrderForm mode="add" />
          </ProtectedRoute>
        ),
      },
      {
        path: "orders/:id",
        element: (
          <ProtectedRoute permission={{ module: "orders", action: "view" }}>
            <OrderView />
          </ProtectedRoute>
        ),
      },
      {
        path: "orders/:id/edit",
        element: (
          <ProtectedRoute permission={{ module: "orders", action: "edit" }}>
            <OrderForm mode="edit" />
          </ProtectedRoute>
        ),
      },

      {
        path: "consignments",
        element: (
          <ProtectedRoute
            permission={{ module: "consignments", action: "view" }}
          >
            <Consignments />
          </ProtectedRoute>
        ),
      },
      {
        path: "consignments/add",
        element: (
          <ProtectedRoute
            permission={{ module: "consignments", action: "create" }}
          >
            <AddConsignment mode="add" />
          </ProtectedRoute>
        ),
      },
      {
        path: "consignments/:id/edit",
        element: (
          <ProtectedRoute
            permission={{ module: "consignments", action: "edit" }}
          >
            <AddConsignment mode="edit" />
          </ProtectedRoute>
        ),
      },
      {
        path: "consignments/:consignmentId/view",
        element: (
          <ProtectedRoute
            permission={{ module: "view-consignment", action: "view" }}
          >
            <ViewConsignmentPage />
          </ProtectedRoute>
        ),
      },

      {
        path: "tracking",
        element: (
          <ProtectedRoute permission={{ module: "tracking", action: "view" }}>
            <TrackingPage />
          </ProtectedRoute>
        ),
      },

      {
        path: "tracking-history",
        element: (
          <ProtectedRoute
            permission={{ module: "order-tracking", action: "view" }}
          >
            <OrderTrackingPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "notifications",
        element: (
          <ProtectedRoute
            permission={{ module: "notifications", action: "view" }}
          >
            <NotificationSettings />
          </ProtectedRoute>
        ),
      },
      {
        path: "finance",
        element: (
          <ProtectedRoute permission={{ module: "finance", action: "view" }}>
            <FinanceOverview />
          </ProtectedRoute>
        ),
      },
      {
        path: "invoices",
        element: (
          <ProtectedRoute permission={{ module: "invoices", action: "view" }}>
            <InvoicesPage />
          </ProtectedRoute>
        ),
      },

      {
        path: "users",
        element: (
          <ProtectedRoute permission={{ module: "users", action: "view" }}>
            <UsersManagement />
          </ProtectedRoute>
        ),
      },
      {
        path: "kyc",
        element: (
          <ProtectedRoute permission={{ module: "kyc", action: "view" }}>
            <KycCustomers />
          </ProtectedRoute>
        ),
      },
      {
        path: "kyc-logs",
        element: (
          <ProtectedRoute permission={{ module: "kyc-logs", action: "view" }}>
            <KycLogsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "kyc-submission",
        element: (
          <ProtectedRoute
            permission={{ module: "kyc-submission-details", action: "view" }}
          >
            <KycCustomerDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "kyc-submissions",
        element: (
          <ProtectedRoute
            permission={{ module: "kyc-submissions", action: "view" }}
          >
            <KycSubmissionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "authorize-app-customers",
        element: (
          <ProtectedRoute
            permission={{
              module: "authorize-mobile-customers",
              action: "view",
            }}
          >
            <AuthorizeCustomers />
          </ProtectedRoute>
        ),
      },
      {
        path: "customer-request",
        element: (
          <ProtectedRoute
            permission={{
              module: "customer-request",
              action: "view",
            }}
          >
            <CustomerRequests />
          </ProtectedRoute>
        ),
      },

      {
        path: "role-permissions",
        element: (
          <ProtectedRoute
            permission={{ module: "role-permissions", action: "view" }}
          >
            <RolePermissions />
          </ProtectedRoute>
        ),
      },
      {
        path: "booking-confirmations",
        element: (
          <ProtectedRoute
            permission={{ module: "booking-confirmations", action: "view" }}
          >
            <BookingConfirmationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "zoho-invoices",
        element: (
          <ProtectedRoute
            permission={{ module: "zoho-invoices", action: "view" }}
          >
            <ZohoInvoicesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "eta-monitoring",
        element: (
          <ProtectedRoute
            permission={{ module: "eta-monitoring", action: "view" }}
          >
            <ETAMonitoringPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "order-report",
        element: (
          <ProtectedRoute
            permission={{ module: "order-report", action: "view" }}
          >
            <ReportsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "admin",
        element: <Outlet />,
        children: [
          {
            path: "companies",
            element: (
              <ProtectedRoute
                permission={{ module: "companies", action: "view" }}
              >
                <CompaniesPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "document-templates",
            element: (
              <ProtectedRoute
                permission={{ module: "document-templates", action: "view" }}
              >
                <DocumentTemplatesPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "payment-types",
            element: (
              <ProtectedRoute
                permission={{ module: "payment-types", action: "view" }}
              >
                <PaymentTypes />
              </ProtectedRoute>
            ),
          },
          {
            path: "categories",
            element: (
              <ProtectedRoute
                permission={{ module: "categories", action: "view" }}
              >
                <Categories />
              </ProtectedRoute>
            ),
          },
          {
            path: "vessels",
            element: (
              <ProtectedRoute
                permission={{ module: "vessels", action: "view" }}
              >
                <Vessels />
              </ProtectedRoute>
            ),
          },
          {
            path: "places",
            element: (
              <ProtectedRoute permission={{ module: "places", action: "view" }}>
                <Places />
              </ProtectedRoute>
            ),
          },
          {
            path: "banks",
            element: (
              <ProtectedRoute permission={{ module: "banks", action: "view" }}>
                <Banks />
              </ProtectedRoute>
            ),
          },
          {
            path: "third-parties",
            element: (
              <ProtectedRoute
                permission={{ module: "third-parties", action: "view" }}
              >
                <ThirdParties />
              </ProtectedRoute>
            ),
          },
          {
            path: "drivers",
            element: (
              <ProtectedRoute
                permission={{ module: "drivers", action: "view" }}
              >
                <DriversPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "barcode-print",
            element: (
              <ProtectedRoute
                permission={{ module: "barcode-print", action: "view" }}
              >
                <BarcodePrintTest />
              </ProtectedRoute>
            ),
          },
          {
            path: "eta-setup",
            element: (
              <ProtectedRoute
                permission={{ module: "eta-setup", action: "view" }}
              >
                <StatusesPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "system-settings",
            element: (
              <ProtectedRoute
                permission={{ module: "system-settings", action: "view" }}
              >
                <SystemRatesPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "bug-report",
            element: (
              <ProtectedRoute
                permission={{ module: "bug-report", action: "view" }}
              >
                <BugReportPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "chat-support",
            element: (
              <ProtectedRoute
                permission={{ module: "chat-support", action: "view" }}
              >
                <ChatSupportPage />
              </ProtectedRoute>
            ),
          },
        ],
      },
    ],
  },

  { path: "*", element: <Navigate to="/" replace /> },
]);
