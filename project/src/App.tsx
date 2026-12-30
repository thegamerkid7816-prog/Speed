import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, getApiErrorMessage, type ApiUser } from './api';
import Login from './pages/login';
import Dashboard from './pages/dashboard';
import ResetSuccess from './pages/reset-success';
import ResetPassword from './pages/reset-password';
import Signup from './pages/signup';
import Membership from './pages/membership';
import AboutUs from './pages/about-us';
import Categories from './pages/categories';
import FoodKits from './pages/food-kits';
import PracticalMenu from './pages/practical-menu';
import HealthyMenu from './pages/healthy-menu';
import FamilyMenu from './pages/family-menu';
import StudentMenu from './pages/student-menu';
import FoodKitDetail from './pages/food-kit-detail';
import ProfilePageOne from './pages/profile-page-1';
import ProfilePageTwo from './pages/profile-page-2';
import Orders from './pages/Orders';
import Cart from './pages/cart';
import Checkout from './pages/checkout';
import Payment from './pages/payment';
import PaymentSuccessful from './pages/payment-successful';
import GiveRating from './pages/give-rating';
import TrackOrderProcess from './pages/track-order-process';
import TrackOrderSend from './pages/track-order-send';
import TrackOrderArrived from './pages/track-order-arrived';
import TrackOrderFinished from './pages/track-order-finished';
import AdminLogin from './pages/admin-login';
import AdminDashboard from './pages/admin-dashboard';
import AdminProduct from './pages/admin-product';
import AdminCategory from './pages/admin-category';
import AdminOrder from './pages/admin-order';

const AdminMembership = lazy(() => import('./pages/admin-membership'));

function AdminGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'allowed' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ user: ApiUser | null }>('auth/me')
      .then(({ user }) => {
        if (!active) return;
        if (user?.role === 'admin') {
          setState('allowed');
        } else {
          window.location.replace('/admin_login');
        }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(getApiErrorMessage(reason));
        setState('error');
      });
    return () => { active = false; };
  }, []);

  if (state === 'loading') return null;
  if (state === 'error') return <main role="alert" style={{ padding: 32 }}>{error}</main>;
  return children;
}

function App() {
  const route = window.location.pathname.replace(/\/+$/, '');

  if (route === '/admin_membership' || route === '/admin-membership') {
    return <AdminGate><Suspense fallback={null}><AdminMembership /></Suspense></AdminGate>;
  }

  if (route === '/admin_order' || route === '/admin-order' || route === '/admin/orders') {
    return <AdminGate><AdminOrder /></AdminGate>;
  }

  if (route === '/admin_category' || route === '/admin-category') {
    return <AdminGate><AdminCategory /></AdminGate>;
  }

  if (route === '/admin_product' || route === '/admin-product') {
    return <AdminGate><AdminProduct /></AdminGate>;
  }

  if (route === '/admin_dashboard' || route === '/admin-dashboard') {
    return <AdminGate><AdminDashboard /></AdminGate>;
  }

  if (route === '/admin_login' || route === '/admin-login') {
    return <AdminLogin />;
  }

  if (route === '/signup') {
    return <Signup />;
  }

  if (route === '/reset-password') {
    return <ResetPassword />;
  }

  if (route === '/reset-success') {
    return <ResetSuccess />;
  }

  if (route === '/dashboard') {
    return <Dashboard isLoggedIn={localStorage.getItem('isLoggedIn') === 'true'} />;
  }

  if (route === '/membership') {
    return <Membership />;
  }

  if (route === '/about-us') {
    return <AboutUs />;
  }

  if (route === '/categories') {
    return <Categories />;
  }

  if (route === '/food-kits') {
    return <FoodKits />;
  }

  if (route === '/practical-menu') {
    return <PracticalMenu />;
  }

  if (route === '/healthy-menu') {
    return <HealthyMenu />;
  }

  if (route === '/family-menu') {
    return <FamilyMenu />;
  }

  if (route === '/student-menu') {
    return <StudentMenu />;
  }

  if (route === '/profile-page-1') {
    return <ProfilePageOne />;
  }

  if (route === '/profile-page-2') {
    return <ProfilePageTwo />;
  }

  if (['/orders', '/order-settings', '/riwayat-pesanan', '/status-pesanan'].includes(route)) return <Orders />;

  if (route === '/cart' || route === '/keranjang') {
    return <Cart />;
  }

  if (route === '/checkout') {
    return <Checkout />;
  }

  if (route === '/payment') {
    return <Payment />;
  }

  if (route === '/payment_successful' || route === '/payment-successful') {
    return <PaymentSuccessful />;
  }

  if (route === '/give_rating' || route === '/give-rating') {
    return <GiveRating />;
  }

  if (route === '/track_order_process' || route === '/track-order-process') {
    return <TrackOrderProcess />;
  }

  if (route === '/track_order_send' || route === '/track-order-send') {
    return <TrackOrderSend />;
  }

  if (route === '/track_order_arrived' || route === '/track-order-arrived') {
    return <TrackOrderArrived />;
  }

  if (route === '/track_order_finished' || route === '/track-order-finished') {
    return <TrackOrderFinished />;
  }

  if (route.startsWith('/food-kit-detail')) {
    return <FoodKitDetail />;
  }

  return <Login />;
}

export default App