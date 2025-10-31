import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { toast } from "react-toastify";
import LOGIN_IMG from "../utilis/login.png";

export const Login = () => {
  const [user, setUser] = useState({
    email: "",
    password: "",
  });

  const [forgotPassword, setForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const navigate = useNavigate();
  const { setLogin, storeTokenInLS, API } = useAuth();
  const URL = `${API}/api/auth/login`;

  // Handle input for login form
  const handleInput = (e) => {
    let name = e.target.name;
    let value = e.target.value;

    setUser({
      ...user,
      [name]: value,
    });
  };

  // Handle login submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(user),
      });

      const res_data = await response.json();

      if (response.ok) {
        storeTokenInLS(res_data.token);
        setUser({ email: "", password: "" });
        setLogin(true);
        toast.success("Login Successful");
        navigate("/");
      } else {
        toast.error(
          res_data.extraDetails ? res_data.extraDetails : res_data.message
        );
        console.log("invalid credentials");
      }
    } catch (error) {
      console.log("register", error);
    }
  };

  // Send OTP for password reset
  const handleSendOTP = async () => {
    if (!resetEmail) {
      toast.error("Please enter your email");
      return;
    }

    try {
      const response = await fetch(`${API}/api/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: resetEmail }),
      });

      const res_data = await response.json();

      if (response.ok) {
        toast.success("OTP sent to your email!");
        setOtpSent(true);
      } else {
        toast.error(res_data.message || "Failed to send OTP");
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      toast.error("Failed to send OTP");
    }
  };

  // Reset password with OTP
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!otp || !newPassword) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      const response = await fetch(`${API}/api/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: resetEmail,
          otp: otp,
          newPassword: newPassword,
        }),
      });

      const res_data = await response.json();

      if (response.ok) {
        toast.success("Password reset successful! Please login.");
        // Reset all states
        setForgotPassword(false);
        setResetEmail("");
        setOtp("");
        setNewPassword("");
        setOtpSent(false);
      } else {
        toast.error(res_data.message || "Password reset failed");
      }
    } catch (error) {
      console.error("Error resetting password:", error);
      toast.error("Password reset failed");
    }
  };

  return (
    <div className="p-4">
      <section>
        <main>
          <div className="flex md:flex-row flex-col">
            <div className="m-4">
              <img
                src={LOGIN_IMG}
                className="md:h-full h-[20rem] mx-auto"
                alt="Let's fill the login form "
              />
            </div>
            {/* Main login/reset password form */}
            <div className="md:mx-10 pt-8 w-full md:pt-36 px-10 md:px-32 md:w-1/2">
              {!forgotPassword ? (
                <>
                  <p className="text-3xl md:text-5xl font-bold underline decoration-blue-600">
                    Login Form
                  </p>
                  <br />
                  <form onSubmit={handleSubmit}>
                    <div>
                      <label htmlFor="email">Email</label>
                      <input
                        type="text"
                        name="email"
                        value={user.email}
                        onChange={handleInput}
                        placeholder="Email"
                        className="p-2 my-4 w-full border-2 border-black rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="password">Password</label>
                      <input
                        type="password"
                        name="password"
                        value={user.password}
                        onChange={handleInput}
                        className="p-2 my-4 w-full border-2 border-black rounded-lg"
                        placeholder="Password"
                      />
                    </div>

                    {/* Forgot Password Link */}
                    <div className="text-right -mt-2 mb-4">
                      <button
                        type="button"
                        onClick={() => setForgotPassword(true)}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        Forgot Password?
                      </button>
                    </div>

                    <br />
                    <div className="-mt-6">
                      <button
                        type="submit"
                        className="bg-blue-600 font-bold text-white rounded-lg h-8 w-20 md:w-1/2"
                      >
                        Login
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <p className="text-3xl md:text-5xl font-bold underline decoration-blue-600">
                    Reset Password
                  </p>
                  <br />

                  {!otpSent ? (
                    // Step 1: Enter email to get OTP
                    <div>
                      <div>
                        <label htmlFor="resetEmail">Email</label>
                        <input
                          type="email"
                          name="resetEmail"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="Enter your email"
                          className="p-2 my-4 w-full border-2 border-black rounded-lg"
                        />
                      </div>

                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={handleSendOTP}
                          className="bg-blue-600 font-bold text-white rounded-lg h-10 px-6"
                        >
                          Send OTP
                        </button>
                        <button
                          type="button"
                          onClick={() => setForgotPassword(false)}
                          className="bg-gray-500 font-bold text-white rounded-lg h-10 px-6"
                        >
                          Back to Login
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Step 2: Enter OTP and new password
                    <form onSubmit={handleResetPassword}>
                      <div>
                        <label htmlFor="otp">Enter OTP</label>
                        <input
                          type="text"
                          name="otp"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          placeholder="Enter 6-digit OTP"
                          maxLength="6"
                          className="p-2 my-4 w-full border-2 border-black rounded-lg"
                        />
                      </div>

                      <div>
                        <label htmlFor="newPassword">New Password</label>
                        <input
                          type="password"
                          name="newPassword"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="p-2 my-4 w-full border-2 border-black rounded-lg"
                        />
                      </div>

                      <br />
                      <div className="flex gap-4 -mt-6">
                        <button
                          type="submit"
                          className="bg-blue-600 font-bold text-white rounded-lg h-10 px-6"
                        >
                          Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotPassword(false);
                            setOtpSent(false);
                            setResetEmail("");
                            setOtp("");
                            setNewPassword("");
                          }}
                          className="bg-gray-500 font-bold text-white rounded-lg h-10 px-6"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </main>
      </section>
    </div>
  );
};