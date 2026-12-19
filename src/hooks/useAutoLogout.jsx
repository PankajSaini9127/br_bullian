import { toast } from "react-toastify";
import { jwtDecode } from "jwt-decode";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const MAX_TIMEOUT_MS = 2147483647; // 32-bit signed int max (~24.8 days)

const useAutoLogout = (token, onLogout) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;

    const handleLogout = () => {
      if (typeof onLogout === "function") {
        onLogout();
      } else {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("isAuthenticated");
      }
      toast.error("Session expired! Please login again.");
      navigate("/login", { replace: true });
    };

    let expiryTime;
    try {
      const decoded = jwtDecode(token);
      if (!decoded || typeof decoded.exp !== "number") {
        handleLogout();
        return;
      }
      expiryTime = decoded.exp * 1000;
    } catch {
      handleLogout();
      return;
    }

    let timer;
    const schedule = () => {
      const remaining = expiryTime - Date.now();
      if (remaining <= 0) {
        handleLogout();
        return;
      }
      const delay = Math.min(remaining, MAX_TIMEOUT_MS);
      timer = setTimeout(() => {
        if (expiryTime - Date.now() <= 0) {
          handleLogout();
        } else {
          schedule();
        }
      }, delay);
    };

    schedule();
    return () => clearTimeout(timer);
  }, [token, onLogout, navigate]);
};

export default useAutoLogout;