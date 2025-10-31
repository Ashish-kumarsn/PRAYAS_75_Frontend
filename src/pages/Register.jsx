// frontend/src/pages/Register.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { toast } from "react-toastify";
import { CheckCircle } from "lucide-react"; 
import REG_IMG from "../utilis/register.png";

export const Register = () => {
  const [user, setUser] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
  });

  const [otp, setOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const navigate = useNavigate();
  const { storeTokenInLS, API } = useAuth();

  const sendOtp = async () => {
    if (!user.email) return toast.warn("Please enter your email first!");
    try {
      const res = await fetch(`${API}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("OTP sent successfully!");
        setOtpSent(true);
      } else toast.error(data.message);
    } catch (err) {
      toast.error("Error sending OTP");
      console.error(err);
    }
  };

  const verifyOtp = async () => {
    try {
      const res = await fetch(`${API}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, otp }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Email verified!");
        setEmailVerified(true);
      } else toast.error(data.message);
    } catch (err) {
      toast.error("Error verifying OTP");
      console.error(err);
    }
  };

  // handle inputs
  const handleInput = (e) => {
    const { name, value } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  // handle registration
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!emailVerified) {
      toast.warn("Please verify your email before registering!");
      return;
    }

    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user),
      });
      const data = await res.json();

      if (res.ok) {
        storeTokenInLS(data.token);
        toast.success("Registration successful!");
        setUser({ username: "", email: "", phone: "", password: "" });
        navigate("/");
      } else {
        toast.error(data.message || "Registration failed!");
      }
    } catch (err) {
      toast.error("Error during registration");
      console.error(err);
    }
  };

  return (
    <section className="p-4">
      <main>
        <div className="section-registration">
          <div className="flex md:flex-row flex-col">
            <div className="m-4">
              <img
                src={REG_IMG}
                className="md:h-full h-[20rem] mx-auto"
                alt="register"
              />
            </div>

            {/* Form */}
            <div className="md:mx-10 pt-10 md:pt-20 px-10 md:px-32 md:w-1/2">
              <h1 className="text-3xl md:text-5xl font-bold underline decoration-blue-600">
                Registration Form
              </h1>
              <br />

              <form onSubmit={handleSubmit}>
                {/* Username */}
                <div>
                  <label>Username</label>
                  <input
                    type="text"
                    name="username"
                    value={user.username}
                    onChange={handleInput}
                    className="p-2 my-4 w-full border-2 border-black rounded-lg"
                    placeholder="Username"
                    required
                  />
                </div>

                {/* Email + Verify Button */}
                <div>
                  <label>Email</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      name="email"
                      value={user.email}
                      onChange={handleInput}
                      placeholder="Email"
                      className="p-2 my-4 w-full border-2 border-black rounded-lg"
                      required
                      disabled={emailVerified}
                    />
                    {emailVerified ? (
                      <CheckCircle className="text-green-600 w-6 h-6" />
                    ) : (
                      <button
                        type="button"
                        onClick={sendOtp}
                        className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
                      >
                        Verify
                      </button>
                    )}
                  </div>

                  {/* OTP Section */}
                  {otpSent && !emailVerified && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="Enter OTP"
                        className="p-2 border-2 border-gray-400 rounded-lg w-2/3"
                      />
                      <button
                        type="button"
                        onClick={verifyOtp}
                        className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700"
                      >
                        Confirm OTP
                      </button>
                    </div>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label>Phone</label>
                  <input
                    type="number"
                    name="phone"
                    value={user.phone}
                    onChange={handleInput}
                    placeholder="Phone Number"
                    className="p-2 my-4 w-full border-2 border-black rounded-lg"
                    required
                  />
                </div>

                {/* Password */}
                <div>
                  <label>Password</label>
                  <input
                    type="password"
                    name="password"
                    value={user.password}
                    onChange={handleInput}
                    placeholder="Password"
                    className="p-2 my-4 w-full border-2 border-black rounded-lg"
                    required
                  />
                </div>

                <br />
                <button
                  type="submit"
                  className="bg-green-700 font-bold text-white rounded-lg h-8 w-20 md:w-1/2"
                >
                  Register
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </section>
  );
};
