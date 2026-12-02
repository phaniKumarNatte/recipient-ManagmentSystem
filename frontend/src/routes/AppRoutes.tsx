import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import NotFoundPage from '../pages/NotFoundPage';
import AppLayout from '../layouts/AppLayout';
import Spinner from '../components/ui/Spinner';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';
import RequireRole from './RequireRole';

/*
 * Code splitting (Step 233): each page below is downloaded only the first time it is visited.
 * Login and Dashboard are loaded immediately because almost every visit starts there.
 */
const RecipientListPage = lazy(() => import('../pages/RecipientListPage'));
const RecipientDetailsPage = lazy(() => import('../pages/RecipientDetailsPage'));
const RecipientFormPage = lazy(() => import('../pages/RecipientFormPage'));
const ImportPage = lazy(() => import('../pages/ImportPage'));
const SendMessagePage = lazy(() => import('../pages/SendMessagePage'));
const DeliveryLogsPage = lazy(() => import('../pages/DeliveryLogsPage'));

function PageLoader() {
  return (
    <div className="flex justify-center py-12">
      <Spinner label="Loading page…" className="h-5 w-5" />
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* Everyone who is logged in */}
            <Route path="/" element={<DashboardPage />} />
            <Route path="/recipients" element={<RecipientListPage />} />
            <Route path="/recipients/:id" element={<RecipientDetailsPage />} />
            <Route path="/deliveries" element={<DeliveryLogsPage />} />

            {/* Admin-only pages (Step 212) */}
            <Route element={<RequireRole action="recipient:create" />}>
              <Route path="/recipients/new" element={<RecipientFormPage />} />
            </Route>
            <Route element={<RequireRole action="recipient:edit" />}>
              <Route path="/recipients/:id/edit" element={<RecipientFormPage />} />
            </Route>
            <Route element={<RequireRole action="recipient:import" />}>
              <Route path="/import" element={<ImportPage />} />
            </Route>
            <Route element={<RequireRole action="message:send" />}>
              <Route path="/messages/send" element={<SendMessagePage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
