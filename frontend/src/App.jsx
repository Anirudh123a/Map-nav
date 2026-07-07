import { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";

const Home = lazy(() => import("./pages/Home.jsx"));
const NavigationPage = lazy(() => import("./pages/NavigationPage.jsx"));
const DriverPage = lazy(() => import("./pages/DriverPage.jsx"));
const CustomerPage = lazy(() => import("./pages/CustomerPage.jsx"));

function PageFallback() {
  return (
    <div className="loading-state">
      <div className="spinner" />
      <span>Loading…</span>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/navigate" element={<NavigationPage />} />
        <Route path="/driver" element={<DriverPage />} />
        <Route path="/driver/:tripId" element={<DriverPage />} />
        <Route path="/track" element={<CustomerPage />} />
        <Route path="/track/:tripId" element={<CustomerPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Suspense>
  );
}
