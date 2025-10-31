import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { toast } from "react-toastify";

export const AdminContacts = () => {
  const [contactData, setContactData] = useState([]);
  const { authorizationToken, API } = useAuth();

  // Fetch all contact data
  const getContactsData = async () => {
    try {
      const response = await fetch(`${API}/api/admin/contacts`, {
        method: "GET",
        headers: {
          Authorization: authorizationToken,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setContactData(data);
      }
    } catch (error) {
      console.log(error);
    }
  };

  // Delete contact by ID
  const deleteContactById = async (id) => {
    try {
      const response = await fetch(`${API}/api/admin/contacts/delete/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: authorizationToken,
        },
      });
      if (response.ok) {
        getContactsData();
        toast.success("Deleted Successfully");
      } else {
        toast.error("Not Deleted");
      }
    } catch (error) {
      console.log(error);
    }
  };

  // Mark contact as replied
  const markAsReplied = async (id) => {
    try {
      const response = await fetch(`${API}/api/admin/contacts/replied/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: authorizationToken,
        },
      });
      if (response.ok) {
        getContactsData();
        toast.success("Marked as Replied");
      } else {
        toast.error("Failed to mark as Replied");
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getContactsData();
  }, []);

  return (
    <div className="overflow-x-auto">
      <section className="w-full overflow-x-auto">
        <p className="text-3xl md:text-6xl font-bold text-white my-4 text-center">
          Admin Contact Data
        </p>

        <div className="w-full">
          <div className="relative overflow-x-auto shadow-md sm:rounded-lg">
            <table className="w-full text-sm rtl:text-right text-gray-500 dark:text-gray-400">
              <thead className="text-lg text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                <tr>
                  <th scope="col" className="px-6 py-3">NAME</th>
                  <th scope="col" className="px-6 py-3">MOBILE NO.</th>
                  <th scope="col" className="px-6 py-3">EMAIL</th>
                  <th scope="col" className="px-6 py-3">STATUS</th>
                  <th scope="col" className="px-6 py-3">MESSAGE</th>
                  <th scope="col" className="px-6 py-3">DELETE</th>
                </tr>
              </thead>

              <tbody>
                {contactData.map((curContactData, index) => (
                  <tr
                    key={index}
                    className="bg-white border-b hover:bg-blue-100 dark:bg-gray-800 dark:border-gray-700"
                  >
                    {/* Name */}
                    <th
                      scope="row"
                      className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white"
                    >
                      {curContactData?.username}
                    </th>

                    {/* Phone */}
                    <td className="px-6 py-4">{curContactData?.phone}</td>

                    {/* Email (click → mark as replied) */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://mail.google.com/mail/?view=cm&to=${curContactData?.email}&su=Re: Your Message&body=Hi ${curContactData?.username},%0D%0A%0D%0AThank you for contacting us.`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => markAsReplied(curContactData?._id)}
                          className="text-blue-600 hover:underline"
                        >
                          {curContactData?.email}
                        </a>
                      </div>
                    </td>

                    {/* ✅ STATUS Column */}
                    <td className="px-6 py-4">
                      {curContactData?.replied ? (
                        <span className="text-green-600 font-semibold">✔ Replied</span>
                      ) : (
                        <span className="text-yellow-500 font-semibold">Pending</span>
                      )}
                    </td>

                    {/* Message */}
                    <td className="px-6 py-4">{curContactData?.message}</td>

                    {/* Delete Button */}
                    <td className="px-6 py-4">
                      <button
                        onClick={() => deleteContactById(curContactData?._id)}
                        className="font-medium text-red-600 dark:text-red-500 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
