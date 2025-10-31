import React, { useEffect, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Mock API for demonstration
const API = {
  get: async (endpoint) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (endpoint === "/financial/contributors") {
      return {
        data: [
          { date: "2025-10-18", name: "efe", contributedAmount: 233, currency: "INR", remarks: "" }
        ]
      };
    }
    if (endpoint === "/financial/disbursements") {
      return {
        data: [
          { date: "2025-10-22", name: "Ashish", totalAmount: 13666, currency: "INR", remarks: "" }
        ]
      };
    }
    if (endpoint === "/financial/expenses") {
      return {
        data: [
          { date: "2025-10-22", paidTo: "Ashish", amount: 4545, currency: "INR", remarks: "fwfiewhfiewi" }
        ]
      };
    }
    return { data: [] };
  }
};

const MemberFinancialView = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("INR");
  const [usdValue, setUsdValue] = useState(80);
  const [selectedYear, setSelectedYear] = useState("All");

  // Fetch live exchange rate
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

  // Fetch data from backend
  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const [contriRes, disbRes, expenseRes] = await Promise.all([
        API.get("/financial/contributors"),
        API.get("/financial/disbursements"),
        API.get("/financial/expenses"),
      ]);

      // Map contributors as credit transactions
      const contributorData = (contriRes.data || []).map((c) => ({
        date: c.date,
        name: c.name,
        credit: c.contributedAmount,
        debit: 0,
        balance: 0,
        currency: c.currency,
        remarks: c.remarks || "",
        type: "Contribution",
      }));

      // Map disbursements as debit transactions
      const disbursementData = (disbRes.data || []).map((d) => ({
        date: d.date,
        name: d.name,
        credit: 0,
        debit: d.totalAmount,
        balance: 0,
        currency: d.currency,
        remarks: d.remarks || "",
        type: "Disbursement",
      }));

      // Map expenses as debit transactions
      const expenseData = (expenseRes.data || []).map((e) => ({
        date: e.date,
        name: e.paidTo,
        credit: 0,
        debit: e.amount,
        balance: 0,
        currency: e.currency,
        remarks: e.remarks || e.description || "",
        type: "Expense",
      }));

      // Merge all transactions
      let allTransactions = [
        ...contributorData,
        ...disbursementData,
        ...expenseData,
      ];

      // Sort by date ascending
      allTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

      // Compute running balance in base currency (INR)
      let runningBalance = 0;
      allTransactions = allTransactions.map((t) => {
        const amountInBase = t.currency === "USD" 
          ? t.credit * usdValue - t.debit * usdValue 
          : t.credit - t.debit;
        runningBalance += amountInBase;
        return { ...t, balance: runningBalance };
      });

      setTransactions(allTransactions);
    } catch (err) {
      console.error("Error fetching all transactions:", err);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [usdValue]);

  const toggleCurrency = () => {
    setCurrency(currency === "INR" ? "USD" : "INR");
  };

  // Get unique years
  const getYears = () => {
    const years = [...new Set(transactions.map(t => new Date(t.date).getFullYear()))].filter(Boolean);
    return ["All", ...years.sort((a, b) => b - a)];
  };

  // Filter transactions by selected year
  const getFilteredTransactions = () => {
    if (selectedYear === "All") {
      return transactions;
    }
    return transactions.filter(t => new Date(t.date).getFullYear() === parseInt(selectedYear));
  };

  const getTransactionsWithYearTotals = () => {
    const filtered = getFilteredTransactions();
    const rows = [];
    let currentYear = null;
    let yearCredit = 0;
    let yearDebit = 0;
    let rowIndex = 0;

    filtered.forEach((t) => {
      const year = new Date(t.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        rows.push({
          isYearTotal: true,
          year: currentYear,
          totalCredit: yearCredit,
          totalDebit: yearDebit,
        });
        yearCredit = 0;
        yearDebit = 0;
      }

      currentYear = year;
      yearCredit += t.credit || 0;
      yearDebit += t.debit || 0;

      rows.push({
        ...t,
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
        totalCredit: yearCredit,
        totalDebit: yearDebit,
      });
    }

    return rows;
  };

  // Export PDF
  const exportPDF = () => {
    const filtered = getFilteredTransactions();
    if (!filtered.length) return;

    const doc = new jsPDF({ orientation: "landscape" });

    doc.text(`Financial Transactions Report — ${currency} ${selectedYear !== "All" ? `(Year: ${selectedYear})` : ""}`, 14, 10);

    const tableColumns = [
      "S.No",
      "Date",
      "Name / Entity",
      "Credit",
      "Debit",
      "Balance",
      "Currency",
      "Remarks",
      "Type",
    ];

    const sorted = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
    const tableRows = [];
    let currentYear = null;
    let yearCredit = 0;
    let yearDebit = 0;
    let sNo = 1;

    sorted.forEach((t) => {
      const year = new Date(t.date).getFullYear();

      if (currentYear !== null && year !== currentYear) {
        tableRows.push([
          `Total for ${currentYear}`,
          "",
          "",
          formatAmount(yearCredit, "INR"),
          formatAmount(yearDebit, "INR"),
          "",
          "",
          "",
          ""
        ]);
        yearCredit = 0;
        yearDebit = 0;
      }

      currentYear = year;
      yearCredit += t.credit || 0;
      yearDebit += t.debit || 0;

      tableRows.push([
        sNo,
        new Date(t.date).toLocaleDateString(),
        t.name,
        formatAmount(t.credit, t.currency),
        formatAmount(t.debit, t.currency),
        formatAmount(t.balance, "INR"),
        currency,
        t.remarks,
        t.type,
      ]);
      sNo++;
    });

    // Add last year total
    if (currentYear !== null) {
      tableRows.push([
        `Total for ${currentYear}`,
        "",
        "",
        formatAmount(yearCredit, "INR"),
        formatAmount(yearDebit, "INR"),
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

    doc.save(`transactions_${selectedYear}_${currency}.pdf`);
  };

  const formatAmount = (amount, transCurrency) => {
    if (typeof amount !== "number") return 0;
    if (currency === transCurrency) return amount.toFixed(2);
    if (currency === "USD" && transCurrency === "INR") return (amount / usdValue).toFixed(2);
    if (currency === "INR" && transCurrency === "USD") return (amount * usdValue).toFixed(2);
    return amount.toFixed(2);
  };

  if (loading)
    return <p className="text-center text-gray-500 py-12">Loading transactions...</p>;

  const years = getYears();

  return (
    <div className="max-w-7xl mx-auto p-4 text-black">
      {/* Controls Section */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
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
        
        <div className="flex items-center gap-2 flex-wrap">
          {/* Year Filter */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="border px-4 py-2 rounded bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year === "All" ? "All Years" : `Year: ${year}`}
              </option>
            ))}
          </select>

          <button
            onClick={exportPDF}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors"
          >
            Export PDF
          </button>
        </div>
      </div>

      {/* Table Section */}
      {getFilteredTransactions().length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          No transactions found.
        </p>
      ) : (
        <div className="overflow-x-auto shadow-md rounded-lg">
          <table className="min-w-full bg-white border border-gray-200">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="w-[60px] px-4 py-3 text-left text-sm font-medium uppercase">S.No</th>
                <th className="w-[120px] px-4 py-3 text-left text-sm font-medium uppercase">Date</th>
                <th className="w-[160px] px-4 py-3 text-left text-sm font-medium uppercase">Name / Entity</th>
                <th className="w-[100px] px-4 py-3 text-right text-sm font-medium uppercase">Credit</th>
                <th className="w-[100px] px-4 py-3 text-right text-sm font-medium uppercase">Debit</th>
                <th className="w-[120px] px-4 py-3 text-right text-sm font-medium uppercase">Balance</th>
                <th className="w-[80px] px-4 py-3 text-left text-sm font-medium uppercase">Currency</th>
                <th className="w-[200px] px-4 py-3 text-left text-sm font-medium uppercase">Remarks</th>
                <th className="w-[120px] px-4 py-3 text-left text-sm font-medium uppercase">Type</th>
              </tr>
            </thead>

            <tbody>
              {getTransactionsWithYearTotals().map((t, index) =>
                t.isYearTotal ? (
                  <tr key={`year-${t.year}`} className="bg-gray-200 font-semibold">
                    <td colSpan={3} className="px-4 py-3 text-left">
                      Total for {t.year}
                    </td>
                    <td className="px-4 py-3 text-right">{formatAmount(t.totalCredit, "INR")}</td>
                    <td className="px-4 py-3 text-right">{formatAmount(t.totalDebit, "INR")}</td>
                    <td colSpan={4}></td>
                  </tr>
                ) : (
                  <tr
                    key={t.rowIndex}
                    className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3 text-sm">{t.rowIndex + 1}</td>
                    <td className="px-4 py-3 text-sm">{new Date(t.date).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-sm font-medium">{t.name}</td>
                    <td className="px-4 py-3 text-sm text-right text-green-600 font-medium">
                      {t.credit > 0 ? formatAmount(t.credit, t.currency) : "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-red-600 font-medium">
                      {t.debit > 0 ? formatAmount(t.debit, t.currency) : "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-medium">
                      {formatAmount(t.balance, "INR")}
                    </td>
                    <td className="px-4 py-3 text-sm">{currency}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{t.remarks || "-"}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        t.type === "Contribution" ? "bg-green-100 text-green-800" :
                        t.type === "Disbursement" ? "bg-blue-100 text-blue-800" :
                        "bg-orange-100 text-orange-800"
                      }`}>
                        {t.type}
                      </span>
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

export { MemberFinancialView };
export default MemberFinancialView;