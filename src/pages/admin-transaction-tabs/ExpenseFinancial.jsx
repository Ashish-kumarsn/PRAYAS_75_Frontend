import React, { useEffect, useState } from "react";
import API from "../../api"; 
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";


const ExpenseFinancial = ({ selectedCurrency = "Rs", usdValue = 80 }) => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editIndex, setEditIndex] = useState(null);
  const [editData, setEditData] = useState({});
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newExpense, setNewExpense] = useState({
    date: new Date().toISOString().split("T")[0],
    category: "Infrastructure",
    description: "",
    amount: "",
    currency: "INR",
    paidTo: "",
    paymentMethod: "Bank Transfer",
    remarks: "",
  });

  // Fetch expenses from backend
  const fetchExpenses = async () => {
    try {
      const res = await API.get("/financial/expenses");
      setExpenses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching expenses:", err);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const getExpensesWithYearTotals = () => {
    const sorted = [...expenses].sort((a, b) => new Date(a.date) - new Date(b.date));
    const rows = [];
    let currentYear = null;
    let yearTotal = 0;
    let rowIndex = 0;

    sorted.forEach((exp) => {
      const year = new Date(exp.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        rows.push({
          isYearTotal: true,
          year: currentYear,
          total: yearTotal,
        });
        yearTotal = 0;
      }

      currentYear = year;
      yearTotal += exp.amount || 0;

      rows.push({
        ...exp,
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
    if (!expenses.length) return;

    const doc = new jsPDF({ orientation: "landscape" });
    doc.text(`Expense Financial Report — ${selectedCurrency}`, 14, 10);

    const tableColumns = [
      "S.No",
      "Date",
      "Category",
      "Description",
      `Amount (${selectedCurrency})`,
      "Currency",
      "Paid To",
      "Payment Method",
      "Remarks",
    ];

    const sorted = [...expenses].sort((a, b) => new Date(a.date) - new Date(b.date));
    const tableRows = [];
    let currentYear = null;
    let yearTotal = 0;
    let sNo = 1;

    sorted.forEach((exp) => {
      const year = new Date(exp.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        tableRows.push([
          `Total for ${currentYear}`,
          "",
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
      yearTotal += exp.amount || 0;

      tableRows.push([
        sNo,
        exp.date ? new Date(exp.date).toLocaleDateString() : "-",
        exp.category || "-",
        exp.description || "-",
        formatAmount(exp.amount),
        exp.currency || "-",
        exp.paidTo || "-",
        exp.paymentMethod || "-",
        exp.remarks || "-",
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
      styles: { fontSize: 10 },
    });

    doc.save(`expenses_${selectedCurrency}.pdf`);
  };

  const handleEditChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  const handleNewExpenseChange = (e) => {
    setNewExpense({ ...newExpense, [e.target.name]: e.target.value });
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    try {
      await API.post("/financial/expenses", newExpense);
      fetchExpenses();
      setShowCreateForm(false);
      setNewExpense({
        date: new Date().toISOString().split("T")[0],
        category: "Infrastructure",
        description: "",
        amount: "",
        currency: "INR",
        paidTo: "",
        paymentMethod: "Bank Transfer",
        remarks: "",
      });
    } catch (err) {
      console.error("Error creating expense:", err);
      alert("Error creating expense: " + (err.response?.data?.message || err.message));
    }
  };

  const handleSave = async (id) => {
    try {
      await API.put(`/financial/expenses/${id}`, editData);
      fetchExpenses();
      setEditIndex(null);
      setEditData({});
    } catch (err) {
      console.error("Error updating expense:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) return;
    try {
      await API.delete(`/financial/expenses/${id}`);
      fetchExpenses();
    } catch (err) {
      console.error("Error deleting expense:", err);
    }
  };

  const formatAmount = (amount) => {
    if (typeof amount !== "number") return 0;
    if (selectedCurrency === "USD") return (amount / usdValue).toFixed(2);
    return amount.toFixed(2);
  };

  if (loading) return <p className="text-center text-gray-500">Loading expenses...</p>;

  return (
    <div className="p-6 text-black">
      {/* Header Section */}
      <div className="mb-6 flex justify-between items-center gap-2">
        <h2 className="text-2xl font-bold text-gray-800">Expense Records</h2>
        <div className="flex gap-2">
          <button
            onClick={exportPDF}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Export PDF
          </button>
          {!showCreateForm && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 transition"
            >
              + Add New Expense
            </button>
          )}
        </div>
      </div>

      {/* Create Form Section */}
      {showCreateForm && (
        <div className="bg-white border border-gray-300 rounded-lg p-6 mb-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-gray-800">Add New Expense</h3>
            <button
              onClick={() => setShowCreateForm(false)}
              className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
          <form onSubmit={handleCreateExpense}>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Date</label>
                <input
                  type="date"
                  name="date"
                  value={newExpense.date}
                  onChange={handleNewExpenseChange}
                  required
                  className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Category</label>
                <select
                  name="category"
                  value={newExpense.category}
                  onChange={handleNewExpenseChange}
                  required
                  className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Events">Events</option>
                  <option value="Scholarships">Scholarships</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Staff">Staff</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Paid To</label>
                <input
                  type="text"
                  name="paidTo"
                  placeholder="Paid To"
                  value={newExpense.paidTo}
                  onChange={handleNewExpenseChange}
                  required
                  className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Amount</label>
                <input
                  type="number"
                  name="amount"
                  placeholder="0"
                  value={newExpense.amount}
                  onChange={handleNewExpenseChange}
                  required
                  min="0"
                  step="0.01"
                  className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Currency</label>
                <select
                  name="currency"
                  value={newExpense.currency}
                  onChange={handleNewExpenseChange}
                  required
                  className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">Payment Method</label>
                <select
                  name="paymentMethod"
                  value={newExpense.paymentMethod}
                  onChange={handleNewExpenseChange}
                  className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-gray-700">Description</label>
              <input
                type="text"
                name="description"
                placeholder="Description"
                value={newExpense.description}
                onChange={handleNewExpenseChange}
                required
                className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-gray-700">Remarks</label>
              <textarea
                name="remarks"
                placeholder="Remarks"
                value={newExpense.remarks}
                onChange={handleNewExpenseChange}
                rows="2"
                className="w-full border border-gray-300 px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="bg-gray-300 px-6 py-2 rounded hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Expenses Table */}
      {!expenses.length ? (
        <p className="text-center text-gray-500 py-8">No expenses found.</p>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
          <table className="min-w-full border border-gray-300">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="px-4 py-3">S.No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Amount ({selectedCurrency})</th>
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3">Paid To</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Remarks</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {getExpensesWithYearTotals().map((exp, index) =>
                exp.isYearTotal ? (
                  <tr key={`year-${exp.year}`} className="bg-gray-200 font-semibold">
                    <td colSpan={4} className="px-4 py-3 text-left">
                      Total for {exp.year}
                    </td>
                    <td className="px-4 py-3 text-right">{formatAmount(exp.total)}</td>
                    <td colSpan={5}></td>
                  </tr>
                ) : (
                  <tr key={exp._id || index} className="text-center border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-3">{exp.rowIndex + 1}</td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <input
                          type="date"
                          name="date"
                          value={editData.date?.split("T")[0] ?? exp.date?.split("T")[0] ?? ""}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        />
                      ) : exp.date ? (
                        new Date(exp.date).toLocaleDateString()
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <select
                          name="category"
                          value={editData.category ?? exp.category ?? ""}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        >
                          <option value="Infrastructure">Infrastructure</option>
                          <option value="Events">Events</option>
                          <option value="Scholarships">Scholarships</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Staff">Staff</option>
                          <option value="Miscellaneous">Miscellaneous</option>
                        </select>
                      ) : (
                        exp.category || "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <input
                          type="text"
                          name="description"
                          value={editData.description ?? exp.description ?? ""}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        />
                      ) : (
                        exp.description || "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <input
                          type="number"
                          name="amount"
                          value={editData.amount ?? exp.amount ?? 0}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        />
                      ) : (
                        formatAmount(exp.amount)
                      )}
                    </td>
                    <td className="px-4 py-3">{exp.currency || "-"}</td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <input
                          type="text"
                          name="paidTo"
                          value={editData.paidTo ?? exp.paidTo ?? ""}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        />
                      ) : (
                        exp.paidTo || "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <select
                          name="paymentMethod"
                          value={editData.paymentMethod ?? exp.paymentMethod ?? ""}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        >
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="UPI">UPI</option>
                          <option value="Cash">Cash</option>
                          <option value="Cheque">Cheque</option>
                          <option value="Other">Other</option>
                        </select>
                      ) : (
                        exp.paymentMethod || "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {editIndex === exp.rowIndex ? (
                        <input
                          type="text"
                          name="remarks"
                          value={editData.remarks ?? exp.remarks ?? ""}
                          onChange={handleEditChange}
                          className="border px-2 py-1 rounded"
                        />
                      ) : (
                        exp.remarks || "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center gap-2">
                        {editIndex === exp.rowIndex ? (
                          <>
                            <button
                              onClick={() => handleSave(exp._id)}
                              className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditIndex(null)}
                              className="bg-gray-300 px-3 py-1 rounded hover:bg-gray-400"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setEditIndex(exp.rowIndex);
                                setEditData(exp);
                              }}
                              className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(exp._id)}
                              className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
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

export default ExpenseFinancial;