import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';

/**
 * BrowserRouter lives here (not in AppRoutes) so tests can render
 * AppRoutes inside a MemoryRouter instead.
 */
function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
