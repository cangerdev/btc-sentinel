import { Outlet } from "react-router-dom";
import "./App.css";

export function App() {
  return (
    <main className="flex min-h-screen w-full flex-col bg-neutral-50 text-neutral-800">
      <nav className="flex items-center justify-between border-b bg-white px-6 py-3">
        <a href="/" className="text-xl font-bold text-orange-500">₿ BTC Sentinel</a>
        <div className="flex items-center gap-4">
          <a href="/" className="text-sm text-neutral-600 hover:text-neutral-900">Dashboard</a>
          <a href="/alerts" className="text-sm text-neutral-600 hover:text-neutral-900">Alerts</a>
        </div>
      </nav>
      <Outlet />
    </main>
  );
}
