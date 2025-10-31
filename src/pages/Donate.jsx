import { useState } from "react";

export const Donate = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    whatsappAvailable: false,
    countryCode: "",
    amount: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Popular country codes
  const countryCodes = [
    { name: "India", code: "+91" },
    { name: "United States", code: "+1" },
    { name: "United Kingdom", code: "+44" },
    { name: "Canada", code: "+1" },
    { name: "Australia", code: "+61" },
    { name: "Germany", code: "+49" },
    { name: "France", code: "+33" },
    { name: "Japan", code: "+81" },
    { name: "China", code: "+86" },
    { name: "Singapore", code: "+65" },
    { name: "UAE", code: "+971" },
    { name: "Saudi Arabia", code: "+966" },
    { name: "Pakistan", code: "+92" },
    { name: "Bangladesh", code: "+880" },
    { name: "Nepal", code: "+977" },
    { name: "Sri Lanka", code: "+94" },
    { name: "Malaysia", code: "+60" },
    { name: "Thailand", code: "+66" },
    { name: "Indonesia", code: "+62" },
    { name: "Philippines", code: "+63" },
    { name: "South Korea", code: "+82" },
    { name: "New Zealand", code: "+64" },
    { name: "Brazil", code: "+55" },
    { name: "Mexico", code: "+52" },
    { name: "South Africa", code: "+27" },
  ];

  // Filter countries based on search
  const filteredCountries = countryCodes.filter(
    (country) =>
      country.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.code.includes(searchTerm)
  );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleCountrySelect = (code, name) => {
    setFormData({ ...formData, countryCode: `${name} ${code}` });
    setSearchTerm("");
    setIsDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      
      const res = await fetch(`${API_URL}/api/donations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        alert("✅ Message sent successfully! We will contact you soon.");
        setFormData({
          name: "",
          email: "",
          phone: "",
          whatsappAvailable: false,
          countryCode: "",
          amount: "",
        });
      } else {
        alert(`❌ ${data.message || "Failed to send message. Please try again."}`);
      }
    } catch (err) {
      console.error("Error:", err);
      alert("❌ Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 bg-blue-50 min-h-screen">
      {/* Account Details Section */}
      <div className="rounded-lg shadow-xl border-2 md:w-1/2 mx-auto p-10 bg-white">
        <p className="py-10 text-xl md:text-3xl font-bold text-center text-blue-900">
          Thank You
        </p>
        <p className="font-serif py-4 text-gray-700">
          We appreciate your thoughtfulness in helping poor deserving students
          of BIT Sindri. To proceed with the payment, kindly transfer the
          funds to the following account:
        </p>
        <p className="py-4 text-center font-medium text-lg underline text-gray-800">
          Organization Account Details
        </p>
        <p className="text-white mx-auto bg-blue-800 text-center font-bold py-2 my-4 rounded-lg w-7/12">
          Account Number: 242601000895
        </p>
        <p className="text-white mx-auto bg-blue-800 text-center font-bold py-2 my-4 rounded-lg w-7/12">
          IFSC Code: ICIC0002426
        </p>
        <p className="text-white mx-auto bg-blue-800 text-center font-bold py-2 my-4 rounded-lg w-7/12">
          Bank: ICICI BANK LIMITED
        </p>
        <p className="text-white mx-auto bg-blue-800 text-center font-bold py-2 my-4 rounded-lg w-7/12">
          Account Holder Name: SUJIT KUMAR MITRA
        </p>
      </div>

      {/* Donation Message Form */}
      <div className="rounded-lg shadow-xl border-2 md:w-1/2 mx-auto p-10 my-10 bg-white">
        <form onSubmit={handleSubmit}>
          <p className="font-serif py-4 text-center text-gray-700">
            If you encounter any issues with making payments, please fill in the
            following information and we will reach out to you for payment
            arrangement. Thank you again.
          </p>

          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="p-2 my-4 w-full bg-slate-100 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            placeholder="Your Name*"
            required
            disabled={isSubmitting}
          />

          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="p-2 my-4 w-full bg-slate-100 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            placeholder="Email*"
            required
            disabled={isSubmitting}
          />

          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className="p-2 my-4 w-full bg-slate-100 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            placeholder="Phone no.*"
            required
            disabled={isSubmitting}
          />

          <label className="flex items-center gap-3 cursor-pointer py-2">
            <input
              type="checkbox"
              name="whatsappAvailable"
              checked={formData.whatsappAvailable}
              onChange={handleChange}
              className="w-5 h-5 accent-green-600"
              disabled={isSubmitting}
            />
            <span className="text-lg text-gray-700">
              Do you receive WhatsApp messages on this number?
            </span>
          </label>

          {/* Searchable Country Code Dropdown */}
          <div className="relative my-4">
            <input
              type="text"
              value={formData.countryCode || searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setIsDropdownOpen(true);
                if (!e.target.value) {
                  setFormData({ ...formData, countryCode: "" });
                }
              }}
              onFocus={() => setIsDropdownOpen(true)}
              className="p-2 w-full bg-slate-100 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              placeholder="Search country (e.g., India, +91)*"
              required
              disabled={isSubmitting}
            />

            {/* Dropdown List */}
            {isDropdownOpen && !isSubmitting && (
              <div className="absolute z-10 w-full mt-1 bg-white border-2 border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {filteredCountries.length > 0 ? (
                  filteredCountries.map((country, index) => (
                    <div
                      key={index}
                      onClick={() => handleCountrySelect(country.code, country.name)}
                      className="p-3 hover:bg-blue-100 cursor-pointer border-b border-gray-200 last:border-b-0"
                    >
                      <span className="font-semibold">{country.name}</span>
                      <span className="text-gray-600 ml-2">{country.code}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-3 text-gray-500">No countries found</div>
                )}
              </div>
            )}
          </div>

          <input
            type="number"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            className="p-2 my-4 w-full bg-slate-100 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            placeholder="Amount (₹)*"
            required
            min="1"
            disabled={isSubmitting}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="md:mx-[15rem] mx-[10rem] h-12 md:h-10 bg-blue-800 font-bold text-white md:w-3/12 w-4/12 rounded-3xl hover:bg-blue-900 transition-all disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
};