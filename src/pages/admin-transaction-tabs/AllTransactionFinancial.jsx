import React, { useEffect, useState } from "react";
import API from "../../api"; 
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";




const AllTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("INR"); // default currency
  const [usdValue, setUsdValue] = useState(80); // dynamic exchange rate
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

    fetchExchangeRate(); // Initial fetch
    
    // Auto-refresh every 3 hours
    const interval = setInterval(fetchExchangeRate, 24 * 60 * 60 * 1000);
    
    return () => clearInterval(interval); // Cleanup on unmount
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
        balance: 0, // computed later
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
        balance: 0, // computed later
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
        balance: 0, // computed later
        currency: e.currency,
        remarks: e.remarks || e.description || "",
        type: "Expense",
      }));

      // Merge all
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
        const amountInBase = t.currency === "USD" ? t.credit * usdValue - t.debit * usdValue : t.credit - t.debit;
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

  //export the pdf 
  const exportPDF = () => {
    const filtered = getFilteredTransactions();
    if (!filtered.length) return;

    const doc = new jsPDF({ orientation: "landscape" });

    doc.text(`All Transactions Report — ${currency} ${selectedYear !== "All" ? `(Year: ${selectedYear})` : ""}`, 14, 10);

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
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
        <h2 className="text-2xl font-semibold text-gray-800">All Transactions</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm text-gray-600">1 USD = ₹{usdValue.toFixed(2)}</p>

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
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
          >
            Export PDF
          </button>

          <button
            onClick={toggleCurrency}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
          >
            Switch to {currency === "INR" ? "USD" : "INR"}
          </button>
        </div>

      </div>

      {getFilteredTransactions().length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          No transactions found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200 shadow-sm rounded">
            <thead className="bg-blue-600 text-white">
              <tr>
                {[
                  "S.No",
                  "Date",
                  "Name / Entity",
                  "Credit",
                  "Debit",
                  "Balance",
                  "Currency",
                  "Remarks",
                  "Type",
                ].map((th) => (
                  <th
                    key={th}
                    className="px-4 py-2 text-left text-sm font-medium uppercase"
                  >
                    {th}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {getTransactionsWithYearTotals().map((t, index) =>
                t.isYearTotal ? (
                  <tr key={`year-${t.year}`} className="bg-gray-200 font-semibold">
                    <td colSpan={3} className="px-4 py-2 text-left">
                      Total for {t.year}
                    </td>
                    <td className="px-4 py-2 text-right">{formatAmount(t.totalCredit, "INR")}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(t.totalDebit, "INR")}</td>
                    <td colSpan={4}></td>
                  </tr>
                ) : (
                  <tr
                    key={t.rowIndex}
                    className="border-b border-gray-200 hover:bg-gray-50"
                  >
                    <td className="px-4 py-2">{t.rowIndex + 1}</td>
                    <td className="px-4 py-2">{new Date(t.date).toLocaleDateString()}</td>
                    <td className="px-4 py-2">{t.name}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(t.credit, t.currency)}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(t.debit, t.currency)}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(t.balance, "INR")}</td>
                    <td className="px-4 py-2">{currency}</td>
                    <td className="px-4 py-2">{t.remarks}</td>
                    <td className="px-4 py-2">{t.type}</td>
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

export default AllTransactions;