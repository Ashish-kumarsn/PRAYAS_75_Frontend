// frontend/src/pages/VerifyOTP.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../auth";

export const VerifyOTP = () => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const navigate = useNavigate();
  const { API } = useAuth();

  const sendOtp = async () => {
    const res = await fetch(`${API}/api/auth/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (res.ok) toast.success("OTP sent successfully!");
    else toast.error(data.message);
  };

  const verifyOtp = async () => {
    const res = await fetch(`${API}/api/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success("Email verified! Proceed to registration");
      navigate("/register", { state: { verifiedEmail: email } });
    } else toast.error(data.message);
  };

  return (
    <div className="p-8 flex flex-col gap-4 items-center">
      <h2 className="text-2xl font-bold mb-4">Email Verification</h2>
      <input
        type="email"
        placeholder="Enter email"
        className="p-2 border rounded w-80"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button onClick={sendOtp} className="bg-blue-600 text-white px-4 py-2 rounded">
        Send OTP
      </button>

      <input
        type="text"
        placeholder="Enter OTP"
        className="p-2 border rounded w-80"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
      />
      <button onClick={verifyOtp} className="bg-green-600 text-white px-4 py-2 rounded">
        Verify OTP
      </button>
    </div>
  );
};
