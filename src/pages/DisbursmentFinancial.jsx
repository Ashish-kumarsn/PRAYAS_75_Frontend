import React, { useEffect, useState } from "react";
import API from "../api"; 
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const DisbursementFinancial = () => {
  const [disbursements, setDisbursements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [sortByDateDesc, setSortByDateDesc] = useState(false);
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

  // ✅ Toggle currency
  const toggleCurrency = () => {
    setCurrency(currency === "INR" ? "USD" : "INR");
  };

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

  const displayedDisbursements = [...getFilteredDisbursements()].sort((a, b) => {
    if (sortByDateDesc) {
      return new Date(b.date) - new Date(a.date);
    }
    return new Date(a.date) - new Date(b.date);
  });

  // Group by year with totals
  const getDisbursementsWithYearTotals = () => {
    const rows = [];
    let currentYear = null;
    let yearTotal2nd = 0;
    let yearTotal3rd = 0;
    let yearTotal4th = 0;
    let rowIndex = 0;

    displayedDisbursements.forEach((d) => {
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
    doc.text(`Disbursement Financial Report — ${currency} ${selectedBatch !== "All" ? `(Batch: ${selectedBatch})` : ""} ${selectedYear !== "All" ? `(Year: ${selectedYear})` : ""}`, 14, 10);

    const tableColumns = [
      "S.No",
      "Name",
      "Roll No.",
      "Branch",
      "Batch",
      `2nd Year (${currency})`,
      `3rd Year (${currency})`,
      `4th Year (${currency})`,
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

    const sortedFiltered = [...filtered].sort((a, b) => {
      if (sortByDateDesc) {
        return new Date(b.date) - new Date(a.date);
      }
      return new Date(a.date) - new Date(b.date);
    });

    sortedFiltered.forEach((d) => {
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

    doc.save(`disbursements_${selectedBatch}_${selectedYear}_${currency}.pdf`);
  };

  const formatAmount = (amount) => {
    if (typeof amount !== "number") return 0;
    return currency === "USD"
      ? (amount / usdValue).toFixed(2)
      : amount.toFixed(2);
  };

  if (loading)
    return (
      <div className="bg-blue-50 min-h-screen flex items-center justify-center">
        <p className="text-center text-gray-500 text-xl">
          Loading disbursements...
        </p>
      </div>
    );

  const batches = getBatches();
  const years = getYears();

  return (
    <div className="bg-blue-50 md:mx-auto scale-75 md:scale-100 md:mt-0 -mt-[30rem] py-8">
      <div className="max-w-7xl mx-auto p-4 text-black">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
          <h2 className="text-2xl font-semibold text-gray-800">
            Disbursement Records
          </h2>

          <div className="flex gap-2 flex-wrap">
            {/* Currency Toggle */}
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
          </div>
        </div>

        {/* Table */}
        {displayedDisbursements.length === 0 ? (
          <p className="text-center text-gray-500 py-12">
            No disbursements found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200 shadow-sm rounded">
              <thead className="bg-blue-600 text-white">
                <tr>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">S.No</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Name</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Roll No.</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Branch</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Batch</th>
                  <th className="px-4 py-2 text-right text-sm font-medium uppercase">2nd Year ({currency})</th>
                  <th className="px-4 py-2 text-right text-sm font-medium uppercase">3rd Year ({currency})</th>
                  <th className="px-4 py-2 text-right text-sm font-medium uppercase">4th Year ({currency})</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Currency</th>
                  <th className="px-4 py-2 text-left text-sm font-medium uppercase">Remarks</th>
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
                      <td colSpan={3}></td>
                    </tr>
                  ) : (
                    <tr
                      key={disb._id || index}
                      className="border-b border-gray-200 hover:bg-gray-50"
                    >
                      <td className="px-4 py-2">{disb.rowIndex + 1}</td>
                      <td className="px-4 py-2">{disb.name}</td>
                      <td className="px-4 py-2">{disb.rollNo}</td>
                      <td className="px-4 py-2">{disb.branch}</td>
                      <td className="px-4 py-2">{disb.batch}</td>
                      <td className="px-4 py-2 text-right">{formatAmount(disb.secondYearAmount)}</td>
                      <td className="px-4 py-2 text-right">{formatAmount(disb.thirdYearAmount)}</td>
                      <td className="px-4 py-2 text-right">{formatAmount(disb.fourthYearAmount)}</td>
                      <td className="px-4 py-2">{new Date(disb.date).toLocaleDateString()}</td>
                      <td className="px-4 py-2">{disb.currency}</td>
                      <td className="px-4 py-2">{disb.remarks || "-"}</td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};