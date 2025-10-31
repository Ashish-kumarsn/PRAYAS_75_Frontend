import React, { useEffect, useState } from "react";
import API from "../../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";


const ContributorFinancial = ({ selectedCurrency = "Rs", usdValue = 80 }) => {
  const [contributors, setContributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editIndex, setEditIndex] = useState(null);
  const [editData, setEditData] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedYear, setSelectedYear] = useState("All");
  const [sortByDateDesc, setSortByDateDesc] = useState(false);
  const [newContributor, setNewContributor] = useState({
    name: "",
    date: new Date().toISOString().split("T")[0],
    contributedAmount: 0,
    debitAmount: 0,
    currency: "INR",
    remarks: "",
  });

  // Fetch contributors
  const fetchContributors = async () => {
    try {
      const res = await API.get("/financial/contributors");
      setContributors(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching contributors:", err);
      setContributors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContributors();
  }, []);

  // Handlers
  const handleChange = (e, isNew = false) => {
    const { name, value } = e.target;
    if (isNew) {
      setNewContributor({ ...newContributor, [name]: value });
    } else {
      setEditData({ ...editData, [name]: value });
    }
  };

  const handleAdd = async () => {
    try {
      await API.post("/financial/contributors", newContributor);
      fetchContributors();
      setShowAddForm(false);
      setNewContributor({
        name: "",
        date: new Date().toISOString().split("T")[0],
        contributedAmount: 0,
        debitAmount: 0,
        currency: "INR",
        remarks: "",
      });
    } catch (err) {
      console.error("Error adding contributor:", err);
      alert("Failed to add contributor. Please check all fields.");
    }
  };

  const handleSave = async (id) => {
    try {
      await API.put(`/financial/contributors/${id}`, editData);
      fetchContributors();
      setEditIndex(null);
      setEditData({});
    } catch (err) {
      console.error("Error updating contributor:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await API.delete(`/financial/contributors/${id}`);
      fetchContributors();
    } catch (err) {
      console.error("Error deleting contributor:", err);
    }
  };

  const formatAmount = (amount) => {
    if (typeof amount !== "number") return 0;
    return selectedCurrency === "USD"
      ? (amount / usdValue).toFixed(2)
      : amount.toFixed(2);
  };

  // Get unique years
  const getYears = () => {
    const years = [...new Set(contributors.map(c => new Date(c.date).getFullYear()))].filter(Boolean);
    return ["All", ...years.sort((a, b) => b - a)];
  };

  // Filter contributors by selected year
  const getFilteredContributors = () => {
    if (selectedYear === "All") {
      return contributors;
    }
    return contributors.filter(c => new Date(c.date).getFullYear() === parseInt(selectedYear));
  };

  const computeTotal = (index, filteredList) => {
    return filteredList
      .slice(0, index + 1)
      .reduce(
        (sum, c) => sum + (c.contributedAmount || 0) - (c.debitAmount || 0),
        0
      );
  };

  const displayedContributors = [...getFilteredContributors()].sort((a, b) => {
    if (sortByDateDesc) {
      return new Date(b.date) - new Date(a.date);
    }
    return new Date(a.date) - new Date(b.date);
  });

  const displayedContributorsWithYearTotals = () => {
    const rows = [];
    let currentYear = null;
    let yearTotal = 0;
    let rowIndex = 0;

    displayedContributors.forEach((c) => {
      const year = new Date(c.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        // Push year total row
        rows.push({
          isYearTotal: true,
          year: currentYear,
          total: yearTotal,
        });
        yearTotal = 0;
      }

      currentYear = year;
      yearTotal += (c.contributedAmount || 0) - (c.debitAmount || 0);

      rows.push({
        ...c,
        isYearTotal: false,
        rowIndex: rowIndex,
      });
      rowIndex++;
    });

    // Push total for last year
    if (currentYear !== null) {
      rows.push({
        isYearTotal: true,
        year: currentYear,
        total: yearTotal,
      });
    }

    return rows;
  };

  const exportPDF = () => {
    const filtered = getFilteredContributors();
    if (!filtered.length) return;

    const doc = new jsPDF({ orientation: "landscape" });

    doc.text(`Contributor Financial Report — ${selectedCurrency} ${selectedYear !== "All" ? `(Year: ${selectedYear})` : ""}`, 14, 10);

    const tableColumns = [
      "S.No",
      "Date",
      "Name",
      `Contributed (${selectedCurrency})`,
      `Debit (${selectedCurrency})`,
      `Running (${selectedCurrency})`,
      "Currency",
      "Remarks"
    ];

    const tableRows = [];
    let currentYear = null;
    let yearTotal = 0;
    let sNo = 1;

    const sortedFiltered = [...filtered].sort((a, b) => {
      if (sortByDateDesc) {
        return new Date(b.date) - new Date(a.date);
      }
      return new Date(a.date) - new Date(b.date);
    });

    sortedFiltered.forEach((c) => {
      const year = new Date(c.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        tableRows.push([
          `Total for ${currentYear}`,
          "",
          "",
          formatAmount(yearTotal),
          "",
          "",
          "",
          ""
        ]);
        yearTotal = 0;
      }

      currentYear = year;
      yearTotal += (c.contributedAmount || 0) - (c.debitAmount || 0);

      tableRows.push([
        sNo,
        new Date(c.date).toLocaleDateString(),
        c.name,
        formatAmount(c.contributedAmount),
        formatAmount(c.debitAmount),
        formatAmount(computeTotal(sNo - 1, sortedFiltered)),
        c.currency,
        c.remarks || "-"
      ]);
      sNo++;
    });

    // Add last year total
    if (currentYear !== null) {
      tableRows.push([
        `Total for ${currentYear}`,
        "",
        "",
        formatAmount(yearTotal),
        "",
        "",
        "",
        ""
      ]);
    }

    autoTable(doc, {
      head: [tableColumns],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 10 }
    });

    doc.save(`contributors_${selectedYear}_${selectedCurrency}.pdf`);
  };

  if (loading)
    return (
      <p className="text-center text-gray-500 py-12">
        Loading contributors...
      </p>
    );

  const years = getYears();

  return (
    <div className="max-w-7xl mx-auto p-4 text-black">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
        <h2 className="text-2xl font-semibold text-gray-800">
          Contributor Records
        </h2>

        <div className="flex gap-2 flex-wrap">
          {/* Year Filter */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="border px-4 py-2 rounded bg-white hover:bg-gray-50"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year === "All" ? "All Years" : `Year: ${year}`}
              </option>
            ))}
          </select>

          <button
            onClick={() => setSortByDateDesc(!sortByDateDesc)}
            className={`px-4 py-2 rounded font-medium transition-colors ${
              sortByDateDesc
                ? "bg-gray-300 hover:bg-gray-400 text-gray-700"
                : "bg-purple-600 hover:bg-purple-700 text-white"
            }`}
          >
            {sortByDateDesc ? "Unsort" : "Sort by Latest"}
          </button>

          <button
            onClick={exportPDF}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
          >
            Export PDF
          </button>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={`px-5 py-2 rounded font-medium transition-colors ${
              showAddForm
                ? "bg-gray-300 hover:bg-gray-400 text-gray-700"
                : "bg-green-600 hover:bg-green-700 text-white"
            }`}
          >
            {showAddForm ? "Cancel" : "+ Add New"}
          </button>
        </div>
      </div>

      {/* Add New Form */}
      {showAddForm && (
        <div className="bg-white border rounded shadow p-6 mb-6">
          <h3 className="text-xl font-semibold mb-4 text-gray-700">
            Add New Contributor
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: "Name", name: "name", type: "text", placeholder: "Contributor Name" },
              { label: "Date", name: "date", type: "date" },
              { label: "Contributed Amount", name: "contributedAmount", type: "number", placeholder: "Amount" },
              { label: "Debit Amount", name: "debitAmount", type: "number", placeholder: "Amount" },
              { label: "Currency", name: "currency", type: "select", options: ["INR", "USD"] },
              { label: "Remarks", name: "remarks", type: "text", placeholder: "Remarks" },
            ].map((field) => (
              <div key={field.name}>
                <label className="block text-sm font-medium mb-1">{field.label}</label>
                {field.type === "select" ? (
                  <select
                    name={field.name}
                    value={newContributor[field.name]}
                    onChange={(e) => handleChange(e, true)}
                    className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-500"
                  >
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type}
                    name={field.name}
                    value={newContributor[field.name]}
                    placeholder={field.placeholder}
                    onChange={(e) => handleChange(e, true)}
                    className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex gap-3 justify-end">
            <button
              onClick={handleAdd}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-medium"
            >
              Save
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="bg-gray-300 hover:bg-gray-400 px-6 py-2 rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      {displayedContributors.length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          No contributors found. Add your first one above!
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200 shadow-sm rounded">
            <thead className="bg-blue-600 text-white">
              <tr>
                {[
                  "S.No",
                  "Date",
                  "Name",
                  `Contributed (${selectedCurrency})`,
                  `Debit (${selectedCurrency})`,
                  `Running (${selectedCurrency})`,
                  "Currency",
                  "Remarks",
                  "Actions",
                ].map((th) => (
                  <th key={th} className="px-4 py-2 text-left text-sm font-medium uppercase">
                    {th}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayedContributorsWithYearTotals().map((c, index) =>
                c.isYearTotal ? (
                  <tr key={`year-${c.year}`} className="bg-gray-200 font-semibold">
                    <td colSpan={3} className="px-4 py-2 text-left">
                      Total for {c.year}
                    </td>
                    <td className="px-4 py-2 text-right">{formatAmount(c.total)}</td>
                    <td colSpan={5}></td>
                  </tr>
                ) : (
                  <tr key={c._id || index} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-2">{c.rowIndex + 1}</td>
                    <td className="px-4 py-2">
                      {editIndex === c.rowIndex ? (
                        <input
                          type="date"
                          name="date"
                          value={editData.date ? editData.date.split("T")[0] : c.date.split("T")[0]}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        new Date(c.date).toLocaleDateString()
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === c.rowIndex ? (
                        <input
                          type="text"
                          name="name"
                          value={editData.name ?? c.name ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        c.name
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {editIndex === c.rowIndex ? (
                        <input
                          type="number"
                          name="contributedAmount"
                          value={editData.contributedAmount ?? c.contributedAmount ?? 0}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full text-right"
                        />
                      ) : (
                        formatAmount(c.contributedAmount)
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {editIndex === c.rowIndex ? (
                        <input
                          type="number"
                          name="debitAmount"
                          value={editData.debitAmount ?? c.debitAmount ?? 0}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full text-right"
                        />
                      ) : (
                        formatAmount(c.debitAmount)
                      )}
                    </td>
                    <td className="px-4 py-2 text-right font-medium">
                      {formatAmount(computeTotal(c.rowIndex, displayedContributors))}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === c.rowIndex ? (
                        <select
                          name="currency"
                          value={editData.currency ?? c.currency ?? "INR"}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        >
                          <option value="INR">INR</option>
                          <option value="USD">USD</option>
                        </select>
                      ) : (
                        c.currency
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === c.rowIndex ? (
                        <input
                          type="text"
                          name="remarks"
                          value={editData.remarks ?? c.remarks ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        c.remarks
                      )}
                    </td>
                    <td className="px-4 py-2 flex gap-2">
                      {editIndex === c.rowIndex ? (
                        <>
                          <button
                            onClick={() => handleSave(c._id)}
                            className="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditIndex(null)}
                            className="bg-gray-300 hover:bg-gray-400 px-2 py-1 rounded"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditIndex(c.rowIndex);
                              setEditData(c);
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(c._id)}
                            className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ContributorFinancial;