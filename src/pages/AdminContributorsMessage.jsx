import { useEffect, useState } from "react";

const AdminContributorsMessage = () => {
  const [contributors, setContributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchContributors = async () => {
      try {
const API_URL = import.meta.env.VITE_APP_URI_API || "https://prayas-75-backend.onrender.com";
        const token = localStorage.getItem("token");

        console.log("🔍 API URL:", API_URL);
        console.log("🔑 Token exists:", !!token);

        const res = await fetch(`${API_URL}/api/admin/donations`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        console.log("📡 Response status:", res.status);

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to fetch contributor messages");
        }

        const data = await res.json();
        console.log("✅ Data received:", data);
        
        setContributors(data.data || []);
      } catch (error) {
        console.error("❌ Error:", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchContributors();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
const API_URL = import.meta.env.VITE_APP_URI_API || "https://prayas-75-backend.onrender.com";
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/api/admin/donations/delete/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        setContributors(contributors.filter((c) => c._id !== id));
        alert("✅ Message deleted successfully");
      } else {
        const errorData = await res.json();
        alert(`❌ ${errorData.message || "Failed to delete message"}`);
      }
    } catch (error) {
      console.error("Error deleting message:", error);
      alert("❌ Error deleting message");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl">Loading message...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900 text-white p-4 rounded-lg">
        <p className="font-bold text-xl mb-2">⚠️ Error:</p>
        <p>{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="mt-4 bg-white text-red-900 px-4 py-2 rounded hover:bg-gray-100"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Contributor Messages</h2>
        <p className="text-gray-400">Total: {contributors.length}</p>
      </div>
      
      {contributors.length === 0 ? (
        <div className="bg-gray-800 p-8 rounded-lg text-center">
          <p className="text-xl mb-2">📭 No contributor messages found.</p>
          <p className="text-gray-400">Messages from the donation form will appear here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-gray-800 border border-gray-700 rounded-lg text-left">
            <thead>
              <tr className="bg-gray-900">
                <th className="py-3 px-4 border-b border-gray-700">Name</th>
                <th className="py-3 px-4 border-b border-gray-700">Email</th>
                <th className="py-3 px-4 border-b border-gray-700">Phone</th>
                <th className="py-3 px-4 border-b border-gray-700">Amount</th>
                <th className="py-3 px-4 border-b border-gray-700">Country</th>
                <th className="py-3 px-4 border-b border-gray-700">WhatsApp</th>
                <th className="py-3 px-4 border-b border-gray-700">Date</th>
                <th className="py-3 px-4 border-b border-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {contributors.map((c) => (
                <tr key={c._id} className="hover:bg-gray-700 transition-colors">
                  <td className="py-2 px-4 border-b border-gray-700">{c.name}</td>
                  <td className="py-2 px-4 border-b border-gray-700">{c.email}</td>
                  <td className="py-2 px-4 border-b border-gray-700">{c.phone}</td>
                  <td className="py-2 px-4 border-b border-gray-700 font-semibold">₹{c.amount}</td>
                  <td className="py-2 px-4 border-b border-gray-700">{c.countryCode}</td>
                  <td className="py-2 px-4 border-b border-gray-700">
                    {c.whatsappAvailable ? "✅ Yes" : "❌ No"}
                  </td>
                  <td className="py-2 px-4 border-b border-gray-700">
                    {new Date(c.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </td>
                  <td className="py-2 px-4 border-b border-gray-700">
                    <button
                      onClick={() => handleDelete(c._id)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded transition-all"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminContributorsMessage;