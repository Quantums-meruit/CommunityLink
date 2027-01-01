import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import Loader from "../components/common/Loader";
import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";

const HomePage = lazy(() => import("../pages/Home/HomePage"));
const LoginPage = lazy(() => import("../pages/Auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/Auth/RegisterPage"));
const DashboardPage = lazy(() => import("../pages/Dashboard/DashboardPage"));
const ProfilePage = lazy(() => import("../pages/Profile/ProfilePage"));
const BusinessListPage = lazy(() =>
  import("../pages/Businesses/BusinessListPage")
);
const BusinessDetailsPage = lazy(() =>
  import("../pages/Businesses/BusinessDetailsPage")
);
const BusinessSubmissionPage = lazy(() =>
  import("../pages/Businesses/BusinessSubmissionPage")
);
const BusinessReviewPage = lazy(() =>
  import("../pages/Admin/BusinessReviewPage")
);
const EventDetailsPage = lazy(() =>
  import("../pages/Events/EventDetailsPage")
);

const lazyGenericPage = (name) =>
  lazy(() =>
    import("../pages/GenericPages").then((pages) => ({
      default: pages[name],
    })),
  );

const Communities = lazyGenericPage("Communities");
const Events = lazyGenericPage("Events");
const Opportunities = lazyGenericPage("Opportunities");
const CreateCommunity = lazyGenericPage("CreateCommunity");
const CreateEvent = lazyGenericPage("CreateEvent");
const CreateOpportunity = lazyGenericPage("CreateOpportunity");
const CommunityDetail = lazyGenericPage("CommunityDetail");
const OpportunityDetail = lazyGenericPage("OpportunityDetail");
const Applications = lazyGenericPage("Applications");
const OpportunityApplications = lazyGenericPage("OpportunityApplications");ssss
const Notifications = lazyGenericPage("Notifications");
const AdminDashboard = lazyGenericPage("AdminDashboard");
const GenericNotFound = lazyGenericPage("NotFound");

function PageFallback() {
  return <Loader label="Loading page..." />;
}

export default function AppRoutes() {
  const guard = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="communities" element={<Communities />} />
          <Route path="communities/:id" element={<CommunityDetail />} />
          <Route path="events" element={<Events />} />
          <Route path="events/:id" element={<EventDetailsPage />} />
          <Route path="businesses" element={<BusinessListPage />} />
          <Route path="businesses/:id" element={<BusinessDetailsPage />} />
          <Route path="opportunities" element={<Opportunities />} />
          <Route path="opportunities/:id" element={<OpportunityDetail />} />
          <Route path="opportunities/:id/applications" element={<OpportunityApplications />} />
          <Route path="dashboard" element={guard(<DashboardPage />)} />
          <Route path="profile" element={guard(<ProfilePage />)} />
          <Route
            path="communities/create"
            element={guard(<CreateCommunity />)}
          />
          <Route path="events/create" element={guard(<CreateEvent />)} />
          <Route
            path="businesses/create"
            element={guard(<BusinessSubmissionPage />)}
          />
          <Route
            path="opportunities/create"
            element={guard(<CreateOpportunity />)}
          />
          <Route path="applications" element={guard(<Applications />)} />
          <Route path="notifications" element={guard(<Notifications />)} />
          <Route
            path="admin"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/businesses"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <BusinessReviewPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<GenericNotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
