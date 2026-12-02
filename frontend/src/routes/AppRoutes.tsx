import { Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import NotFoundPage from '../pages/NotFoundPage';
import RecipientFormPage from '../pages/RecipientFormPage';
import RecipientListPage from '../pages/RecipientListPage';
import RecipientDetailsPage from '../pages/RecipientDetailsPage';
import ImportPage from '../pages/ImportPage';
import SendMessagePage from '../pages/SendMessagePage';
import DeliveryLogsPage from '../pages/DeliveryLogsPage';
import AppLayout from '../layouts/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';
import RequireRole from './RequireRole';

function AppRoutes() {
  return (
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
  );
}

export default AppRoutes;
