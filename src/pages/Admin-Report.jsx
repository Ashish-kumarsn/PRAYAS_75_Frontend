//  THIS PAGE IS DEVELOPED BY THE PREVIOUS DEVELOPER AND IT'S OF NO USE 




import React, { useEffect, useState } from "react";
import API from "../api"; // your axios instance
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const AdminReport = () => {
  const [reportType, setReportType] = useState("all");
  const [year, setYear] = useState("");
  const [batch, setBatch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reportData, setReportData] = useState([]);
  const [totals, setTotals] = useState({ amount: 0, count: 0 });
  const [loading, setLoading] = useState(false);

  const [currency, setCurrency] = useState("INR"); // Display currency
  const [usdValue, setUsdValue] = useState(80); // USD → INR exchange rate

  // Fetch live USD → INR exchange rate
  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        const res = await fetch(
          "https://api.frankfurter.app/latest?from=USD&to=INR"
        );
        const data = await res.json();
        if (data?.rates?.INR) setUsdValue(data.rates.INR);
      } catch (err) {
        console.error("Error fetching exchange rate:", err);
      }
    };
    fetchExchangeRate();
    const interval = setInterval(fetchExchangeRate, 24 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Toggle between INR and USD
  const toggleCurrency = () => {
    setCurrency(currency === "INR" ? "USD" : "INR");
  };

  // Format amounts based on selected currency
  const formatAmount = (amount, transCurrency) => {
    if (typeof amount !== "number") return 0;

    if (currency === transCurrency) return amount.toFixed(2);

    if (currency === "USD" && transCurrency === "INR")
      return (amount / usdValue).toFixed(2);
    if (currency === "INR" && transCurrency === "USD")
      return (amount * usdValue).toFixed(2);

    return amount.toFixed(2);
  };

  // Fetch report data
  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = { type: reportType };
      if (year) params.year = year;
      if (batch) params.batch = batch;
      if (from) params.from = from;
      if (to) params.to = to;

      const res = await API.get("/reports", { params });
      let data = res.data?.data || [];

      // Compute running balance in base INR currency
      let runningBalance = 0;
      const processedData = data.map((row) => {
        const creditInBase =
          row.credit && row.currency === "USD" ? row.credit * usdValue : row.credit || 0;
        const debitInBase =
          row.debit && row.currency === "USD" ? row.debit * usdValue : row.debit || 0;
        runningBalance += creditInBase - debitInBase;

        return { ...row, balance: runningBalance };
      });

      setReportData(processedData);
      setTotals(res.data?.totals || { amount: 0, count: processedData.length });
    } catch (err) {
      console.error("Error fetching report:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, year, batch, from, to, usdValue]);

  // Export PDF respecting selected currency
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.text(`Admin Financial Report — ${reportType}`, 14, 10);

    if (!reportData.length) {
      doc.text("No data available", 14, 20);
      doc.save(`report-${reportType}.pdf`);
      return;
    }

    const tableColumns = Object.keys(reportData[0]);
    const tableRows = reportData.map((row) =>
      tableColumns.map((col) => {
        if (col === "credit" || col === "debit" || col === "balance")
          return formatAmount(row[col], col === "balance" ? "INR" : row.currency);
        return row[col] ?? "-";
      })
    );

    autoTable(doc, {
      head: [tableColumns],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 10 },
    });

    doc.save(`report-${reportType}.pdf`);
  };

  return (
    <div className="md:w-full w-[130%] -ml-16 p-4">
      <h1 className="text-2xl md:text-4xl font-bold my-4 text-center text-white">
        Admin Report Data
      </h1>

      {/* Filters */}
      <div className="flex flex-wrap justify-center gap-4 mb-6">
        <select
          className="border border-gray-400 rounded px-4 py-2 text-black"
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
        >
          <option value="all">All Transactions</option>
          <option value="contributions">Contributions</option>
          <option value="contributionsByYear">Contributions by Year</option>
          <option value="disbursements">Disbursements</option>
          <option value="disbursementsByYear">Disbursements by Year</option>
          <option value="disbursementsByBatch">Disbursements by Batch</option>
        </select>

        {(reportType.includes("ByYear") || reportType === "contributionsByYear") && (
          <input
            type="number"
            placeholder="Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="border border-gray-400 rounded px-4 py-2"
          />
        )}

        {reportType === "disbursementsByBatch" && (
          <input
            type="text"
            placeholder="Batch (e.g., 2019-2023)"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className="border border-gray-400 rounded px-4 py-2"
          />
        )}

        <input
          type="date"
          placeholder="From"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="border border-gray-400 rounded px-4 py-2"
        />
        <input
          type="date"
          placeholder="To"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="border border-gray-400 rounded px-4 py-2"
        />

        <button
          onClick={toggleCurrency}
          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-700"
        >
          Switch to {currency === "INR" ? "USD" : "INR"}
        </button>

        <button
          onClick={exportPDF}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Export as PDF
        </button>
      </div>

      {/* Totals */}
      <div className="flex justify-center gap-6 mb-4 text-white">
        <p>Total Records: {totals.count}</p>
        <p>
          Total Amount: {currency === "INR" ? "₹" : "$"}
          {currency === "INR"
            ? totals.amount
            : (totals.amount / usdValue).toFixed(2)}
        </p>
      </div>

      {/* Report Table */}
      {loading ? (
        <p className="text-center text-gray-500">Loading report...</p>
      ) : (
        <div className="overflow-x-auto bg-slate-200 text-blue-800 rounded-lg p-4">
          <table className="min-w-full table-auto">
            <thead>
              <tr className="bg-gray-100">
                {reportData[0] &&
                  Object.keys(reportData[0]).map((col) => (
                    <th key={col} className="px-4 py-2 border text-left">
                      {col}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {reportData.map((row, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-50">
                  {Object.keys(row).map((col) => (
                    <td key={col} className="px-4 py-2 border text-right">
                      {col === "credit" || col === "debit" || col === "balance"
                        ? formatAmount(row[col], col === "balance" ? "INR" : row.currency)
                        : row[col] ?? "-"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminReport;
