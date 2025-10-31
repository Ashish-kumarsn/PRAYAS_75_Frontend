import React, { useEffect, useState } from "react";
import axios from "axios";
import API from "../../api"; 
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const DisbursementFinancial = ({ selectedCurrency = "Rs", usdValue = 80 }) => {
  const [disbursements, setDisbursements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editIndex, setEditIndex] = useState(null);
  const [editData, setEditData] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [newDisbursement, setNewDisbursement] = useState({
    name: "",
    rollNo: "",
    branch: "",
    batch: "",
    secondYearAmount: 0,
    thirdYearAmount: 0,
    fourthYearAmount: 0,
    date: new Date().toISOString().split("T")[0],
    currency: "INR",
    remarks: "",
  });

  // Fetch disbursement data from backend
  const fetchDisbursements = async () => {
    try {
      const res = await API.get("/financial/disbursements");
      setDisbursements(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching disbursements:", err);
      setDisbursements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisbursements();
  }, []);

  const handleChange = (e, isNew = false) => {
    const { name, value } = e.target;
    if (isNew) {
      setNewDisbursement({ ...newDisbursement, [name]: value });
    } else {
      setEditData({ ...editData, [name]: value });
    }
  };

  // Get unique batches
  const getBatches = () => {
    const batches = [...new Set(disbursements.map(d => d.batch))].filter(Boolean);
    return ["All", ...batches.sort()];
  };

  // Get unique years
  const getYears = () => {
    const years = [...new Set(disbursements.map(d => new Date(d.date).getFullYear()))].filter(Boolean);
    return ["All", ...years.sort((a, b) => b - a)];
  };

  // Filter disbursements by selected batch and year
  const getFilteredDisbursements = () => {
    let filtered = disbursements;

    if (selectedBatch !== "All") {
      filtered = filtered.filter(d => d.batch === selectedBatch);
    }

    if (selectedYear !== "All") {
      filtered = filtered.filter(d => new Date(d.date).getFullYear() === parseInt(selectedYear));
    }

    return filtered;
  };

  // Group by year with totals
  const getDisbursementsWithYearTotals = () => {
    const filtered = getFilteredDisbursements();
    const rows = [];
    let currentYear = null;
    let yearTotal2nd = 0;
    let yearTotal3rd = 0;
    let yearTotal4th = 0;
    let rowIndex = 0;

    filtered.forEach((d) => {
      const year = new Date(d.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        rows.push({
          isYearTotal: true,
          year: currentYear,
          total2nd: yearTotal2nd,
          total3rd: yearTotal3rd,
          total4th: yearTotal4th,
        });
        yearTotal2nd = 0;
        yearTotal3rd = 0;
        yearTotal4th = 0;
      }

      currentYear = year;
      yearTotal2nd += d.secondYearAmount || 0;
      yearTotal3rd += d.thirdYearAmount || 0;
      yearTotal4th += d.fourthYearAmount || 0;

      rows.push({
        ...d,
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
        total2nd: yearTotal2nd,
        total3rd: yearTotal3rd,
        total4th: yearTotal4th,
      });
    }

    return rows;
  };

  const exportPDF = () => {
    const filtered = getFilteredDisbursements();
    if (!filtered.length) return;

    const doc = new jsPDF({ orientation: "landscape" });
    doc.text(`Disbursement Financial Report — ${selectedCurrency} ${selectedBatch !== "All" ? `(Batch: ${selectedBatch})` : ""} ${selectedYear !== "All" ? `(Year: ${selectedYear})` : ""}`, 14, 10);

    const tableColumns = [
      "S.No",
      "Name",
      "Roll No.",
      "Branch",
      "Batch",
      `2nd Year (${selectedCurrency})`,
      `3rd Year (${selectedCurrency})`,
      `4th Year (${selectedCurrency})`,
      "Date",
      "Currency",
      "Remarks"
    ];

    const tableRows = [];
    let currentYear = null;
    let yearTotal2nd = 0;
    let yearTotal3rd = 0;
    let yearTotal4th = 0;
    let sNo = 1;

    filtered.forEach((d) => {
      const year = new Date(d.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        tableRows.push([
          `Total for ${currentYear}`,
          "",
          "",
          "",
          "",
          formatAmount(yearTotal2nd),
          formatAmount(yearTotal3rd),
          formatAmount(yearTotal4th),
          "",
          "",
          ""
        ]);
        yearTotal2nd = 0;
        yearTotal3rd = 0;
        yearTotal4th = 0;
      }

      currentYear = year;
      yearTotal2nd += d.secondYearAmount || 0;
      yearTotal3rd += d.thirdYearAmount || 0;
      yearTotal4th += d.fourthYearAmount || 0;

      tableRows.push([
        sNo,
        d.name,
        d.rollNo,
        d.branch,
        d.batch,
        formatAmount(d.secondYearAmount),
        formatAmount(d.thirdYearAmount),
        formatAmount(d.fourthYearAmount),
        new Date(d.date).toLocaleDateString(),
        d.currency,
        d.remarks || "-"
      ]);
      sNo++;
    });

    // Add last year total
    if (currentYear !== null) {
      tableRows.push([
        `Total for ${currentYear}`,
        "",
        "",
        "",
        "",
        formatAmount(yearTotal2nd),
        formatAmount(yearTotal3rd),
        formatAmount(yearTotal4th),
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

    doc.save(`disbursements_${selectedBatch}_${selectedYear}_${selectedCurrency}.pdf`);
  };

  const handleAddNew = async () => {
    try {
      await API.post("/financial/disbursements", newDisbursement);
      fetchDisbursements();
      setShowAddForm(false);
      setNewDisbursement({
        name: "",
        rollNo: "",
        branch: "",
        batch: "",
        secondYearAmount: 0,
        thirdYearAmount: 0,
        fourthYearAmount: 0,
        date: new Date().toISOString().split("T")[0],
        currency: "INR",
        remarks: "",
      });
    } catch (err) {
      console.error("Error adding disbursement:", err);
      alert("Failed to add disbursement. Please check all fields.");
    }
  };

  const handleSave = async (id) => {
    try {
      await API.put(`/financial/disbursements/${id}`, editData);
      fetchDisbursements();
      setEditIndex(null);
      setEditData({});
    } catch (err) {
      console.error("Error updating disbursement:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await API.delete(`/financial/disbursements/${id}`);
      fetchDisbursements();
    } catch (err) {
      console.error("Error deleting disbursement:", err);
    }
  };

  const formatAmount = (amount) => {
    if (typeof amount !== "number") return 0;
    return selectedCurrency === "USD"
      ? (amount / usdValue).toFixed(2)
      : amount.toFixed(2);
  };

  if (loading)
    return (
      <p className="text-center text-gray-500 py-12">
        Loading disbursements...
      </p>
    );

  const batches = getBatches();
  const years = getYears();

  return (
    <div className="max-w-7xl mx-auto p-4 text-black">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
        <h2 className="text-2xl font-semibold text-gray-800">
          Disbursement Records
        </h2>

        <div className="flex gap-2 flex-wrap">
          {/* Batch Filter */}
          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="border px-4 py-2 rounded bg-white hover:bg-gray-50"
          >
            {batches.map((batch) => (
              <option key={batch} value={batch}>
                {batch === "All" ? "All Batches" : `Batch: ${batch}`}
              </option>
            ))}
          </select>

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
            Add New Disbursement
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: "Name of Student", name: "name", type: "text", placeholder: "Name" },
              { label: "Roll No.", name: "rollNo", type: "text", placeholder: "Roll. no." },
              { label: "Branch", name: "branch", type: "text", placeholder: "Branch" },
              { label: "Batch", name: "batch", type: "text", placeholder: "2022-2026" },
              { label: "2nd Year Amount", name: "secondYearAmount", type: "number", placeholder: "2nd year amount" },
              { label: "3rd Year Amount", name: "thirdYearAmount", type: "number", placeholder: "3rd year amount" },
              { label: "4th Year Amount", name: "fourthYearAmount", type: "number", placeholder: "4th year amount" },
              { label: "Date", name: "date", type: "date", placeholder: "" },
              { label: "Currency", name: "currency", type: "select", options: ["INR", "USD"] },
              { label: "Remarks", name: "remarks", type: "text", placeholder: "Remarks" },
            ].map((field) => (
              <div key={field.name} className={field.full ? "md:col-span-2 lg:col-span-3" : ""}>
                <label className="block text-sm font-medium mb-1">{field.label}</label>
                {field.type === "select" ? (
                  <select
                    name={field.name}
                    value={newDisbursement[field.name]}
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
                    value={newDisbursement[field.name]}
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
              onClick={handleAddNew}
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
      {getFilteredDisbursements().length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          No disbursements found. Add your first one above!
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200 shadow-sm rounded">
            <thead className="bg-blue-600 text-white">
              <tr>
                {[
                  "S.No",
                  "Name",
                  "Roll No.",
                  "Branch",
                  "Batch",
                  "2nd Year",
                  "3rd Year",
                  "4th Year",
                  "Date",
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
              {getDisbursementsWithYearTotals().map((disb, index) =>
                disb.isYearTotal ? (
                  <tr key={`year-${disb.year}`} className="bg-gray-200 font-semibold">
                    <td colSpan={5} className="px-4 py-2 text-left">
                      Total for {disb.year}
                    </td>
                    <td className="px-4 py-2 text-right">{formatAmount(disb.total2nd)}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(disb.total3rd)}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(disb.total4th)}</td>
                    <td colSpan={5}></td>
                  </tr>
                ) : (
                  <tr
                    key={disb._id || index}
                    className="border-b border-gray-200 hover:bg-gray-50"
                  >
                    <td className="px-4 py-2">{disb.rowIndex + 1}</td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="text"
                          name="name"
                          value={editData.name ?? disb.name ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        disb.name
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="text"
                          name="rollNo"
                          value={editData.rollNo ?? disb.rollNo ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        disb.rollNo
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="text"
                          name="branch"
                          value={editData.branch ?? disb.branch ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        disb.branch
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="text"
                          name="batch"
                          value={editData.batch ?? disb.batch ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        disb.batch
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="number"
                          name="secondYearAmount"
                          value={editData.secondYearAmount ?? disb.secondYearAmount ?? 0}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full text-right"
                        />
                      ) : (
                        formatAmount(disb.secondYearAmount)
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="number"
                          name="thirdYearAmount"
                          value={editData.thirdYearAmount ?? disb.thirdYearAmount ?? 0}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full text-right"
                        />
                      ) : (
                        formatAmount(disb.thirdYearAmount)
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="number"
                          name="fourthYearAmount"
                          value={editData.fourthYearAmount ?? disb.fourthYearAmount ?? 0}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full text-right"
                        />
                      ) : (
                        formatAmount(disb.fourthYearAmount)
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="date"
                          name="date"
                          value={editData.date ? editData.date.split('T')[0] : disb.date.split('T')[0]}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        new Date(disb.date).toLocaleDateString()
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <select
                          name="currency"
                          value={editData.currency ?? disb.currency ?? "INR"}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        >
                          <option value="INR">INR</option>
                          <option value="USD">USD</option>
                        </select>
                      ) : (
                        disb.currency
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {editIndex === disb.rowIndex ? (
                        <input
                          type="text"
                          name="remarks"
                          value={editData.remarks ?? disb.remarks ?? ""}
                          onChange={handleChange}
                          className="border px-2 py-1 rounded w-full"
                        />
                      ) : (
                        disb.remarks
                      )}
                    </td>
                    <td className="px-4 py-2 flex gap-2">
                      {editIndex === disb.rowIndex ? (
                        <>
                          <button
                            onClick={() => handleSave(disb._id)}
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
                              setEditIndex(disb.rowIndex);
                              setEditData(disb);
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(disb._id)}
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

export default DisbursementFinancial;