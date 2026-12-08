import { Route, Routes } from "react-router-dom";
import "./App.css";
import Home from "./pages/Home";
import ReportDetail from "./pages/ReportDetail";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/report/:id" element={<ReportDetail />} />
    </Routes>
  );
}
