import React, { useEffect, useState } from "react";
import API from "../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const ExpensesFinancial = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("INR");
  const [usdValue, setUsdValue] = useState(80);

  // ✅ Fetch live exchange rate
  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=INR");
        const data = await res.json();
        if (data?.rates?.INR) {
          setUsdValue(data.rates.INR);
        }
      } catch (error) {
        console.error("Error fetching exchange rate:", error);
      }
    };

    fetchExchangeRate();
    const interval = setInterval(fetchExchangeRate, 24 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // ✅ Fetch expenses data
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

  // ✅ Toggle currency
  const toggleCurrency = () => {
    setCurrency(currency === "INR" ? "USD" : "INR");
  };

  // ✅ Helper: calculate year totals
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

    if (currentYear !== null) {
      rows.push({
        isYearTotal: true,
        year: currentYear,
        total: yearTotal,
      });
    }

    return rows;
  };

  const formatAmount = (amount) => {
    if (typeof amount !== "number") return 0;
    if (currency === "USD") return (amount / usdValue).toFixed(2);
    return amount.toFixed(2);
  };

  // ✅ Export PDF Functionality
  const exportPDF = () => {
    if (!expenses.length) return;

    const doc = new jsPDF({ orientation: "landscape" });
    doc.text(`Expense Financial Overview (${currency})`, 14, 10);

    const tableColumn = [
      "S.No",
      "Date",
      "Category",
      "Description",
      `Amount (${currency})`,
      "Currency",
      "Paid To",
      "Payment Method",
      "Remarks",
    ];

    const tableRows = [];
    let currentYear = null;
    let yearTotal = 0;
    let sNo = 1;

    const sorted = [...expenses].sort((a, b) => new Date(a.date) - new Date(b.date));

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
          "",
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
        "",
      ]);
    }

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 9 },
      theme: "grid",
      headStyles: { fillColor: [30, 64, 175] },
    });

    doc.save(`Expense_Financial_${currency}.pdf`);
  };

  if (loading)
    return (
      <div className="flex justify-center items-center h-64 text-gray-600 text-lg">
        Loading expenses...
      </div>
    );

  return (
    <div className="p-6 text-black">
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <h2 className="text-2xl font-bold text-gray-800 text-center w-full md:w-auto">
          Expense Financial Overview
        </h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Currency:</span>
            <button
              onClick={toggleCurrency}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors font-medium"
            >
              {currency} {currency === "INR" ? "₹" : "$"}
            </button>
            <span className="text-xs text-gray-500">
              (1 USD = ₹{usdValue.toFixed(2)})
            </span>
          </div>
          {expenses.length > 0 && (
            <button
              onClick={exportPDF}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors"
            >
              Export PDF
            </button>
          )}
        </div>
      </div>

      {!expenses.length ? (
        <p className="text-center text-gray-500 py-10 text-xl font-semibold">
          No Data Found
        </p>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
          <table className="min-w-full border border-gray-300 table-fixed">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="w-[60px] px-4 py-3">S.No</th>
                <th className="w-[120px] px-4 py-3">Date</th>
                <th className="w-[140px] px-4 py-3">Category</th>
                <th className="w-[200px] px-4 py-3">Description</th>
                <th className="w-[120px] px-4 py-3">
                  Amount ({currency})
                </th>
                <th className="w-[80px] px-4 py-3">Currency</th>
                <th className="w-[140px] px-4 py-3">Paid To</th>
                <th className="w-[140px] px-4 py-3">Payment Method</th>
                <th className="w-[180px] px-4 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {getExpensesWithYearTotals().map((exp, index) =>
                exp.isYearTotal ? (
                  <tr
                    key={`year-${exp.year}`}
                    className="bg-gray-200 font-semibold"
                  >
                    <td className="px-4 py-3 text-left" colSpan={4}>
                      Total for {exp.year}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {formatAmount(exp.total)}
                    </td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3"></td>
                  </tr>
                ) : (
                  <tr
                    key={exp._id || index}
                    className="border-b border-gray-200 hover:bg-gray-50 text-center"
                  >
                    <td className="px-4 py-3">{exp.rowIndex + 1}</td>
                    <td className="px-4 py-3">
                      {exp.date ? new Date(exp.date).toLocaleDateString() : "-"}
                    </td>
                    <td className="px-4 py-3">{exp.category || "-"}</td>
                    <td className="px-4 py-3">{exp.description || "-"}</td>
                    <td className="px-4 py-3 text-right">
                      {formatAmount(exp.amount)}
                    </td>
                    <td className="px-4 py-3">{exp.currency || "-"}</td>
                    <td className="px-4 py-3">{exp.paidTo || "-"}</td>
                    <td className="px-4 py-3">{exp.paymentMethod || "-"}</td>
                    <td className="px-4 py-3">{exp.remarks || "-"}</td>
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