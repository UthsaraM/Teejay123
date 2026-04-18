import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProviders } from "@/components/providers/app-providers";
import { useAuthContext } from "@/components/providers/auth-provider";
import { SignInScreen } from "@/components/auth/sign-in-screen";
import { AppLayout } from "@/components/layout/app-layout";
import DashboardPage from "@/pages/Index";
import OrdersPage from "@/pages/orders/page";
import SchedulePage from "@/pages/schedule/page";
import TrackingPage from "@/pages/tracking/page";

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuthContext();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <SignInScreen />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <AuthGate>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/tracking" element={<TrackingPage />} />
        </Route>
      </Routes>
    </AuthGate>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </BrowserRouter>
  );
}
