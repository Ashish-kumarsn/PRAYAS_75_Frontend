import React, { useState, useEffect } from "react";
import API from "../api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const Contributors = ({ transactions, selectedCurrency, usdToINR, heading, toggleCurrency }) => {
  const [selectedYear, setSelectedYear] = useState("All");
  const [sortByDateDesc, setSortByDateDesc] = useState(false);

  const formatAmount = (amount) => {
    if (typeof amount !== "number") return 0;
    return selectedCurrency === "USD"
      ? (amount / usdToINR).toFixed(2)
      : amount.toFixed(2);
  };

  // Get unique years
  const getYears = () => {
    const years = [...new Set(transactions.map(c => new Date(c.date).getFullYear()))].filter(Boolean);
    return ["All", ...years.sort((a, b) => b - a)];
  };

  // Filter contributors by selected year
  const getFilteredContributors = () => {
    if (selectedYear === "All") {
      return transactions;
    }
    return transactions.filter(c => new Date(c.date).getFullYear() === parseInt(selectedYear));
  };

  const computeTotal = (index, filteredList) => {
    return filteredList
      .slice(0, index + 1)
      .reduce((sum, c) => sum + (c.contributedAmount || 0), 0);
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
        rows.push({
          isYearTotal: true,
          year: currentYear,
          total: yearTotal,
        });
        yearTotal = 0;
      }

      currentYear = year;
      yearTotal += (c.contributedAmount || 0);

      rows.push({
        ...c,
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

  const exportPDF = () => {
    const filtered = getFilteredContributors();
    if (!filtered.length) return;

    const doc = new jsPDF({ orientation: "landscape" });

    doc.text(`${heading} Financial Report — ${selectedCurrency} ${selectedYear !== "All" ? `(Year: ${selectedYear})` : ""}`, 14, 10);

    const tableColumns = [
      "S.No",
      "Date",
      "Name",
      `Contributed (${selectedCurrency})`,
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
          ""
        ]);
        yearTotal = 0;
      }

      currentYear = year;
      yearTotal += (c.contributedAmount || 0);

      tableRows.push([
        sNo,
        new Date(c.date).toLocaleDateString(),
        c.name,
        formatAmount(c.contributedAmount),
        formatAmount(computeTotal(sNo - 1, sortedFiltered)),
        c.currency,
        c.remarks || "-"
      ]);
      sNo++;
    });

    if (currentYear !== null) {
      tableRows.push([
        `Total for ${currentYear}`,
        "",
        "",
        formatAmount(yearTotal),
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

    doc.save(`${heading.replace(/\s+/g, '_')}_${selectedYear}_${selectedCurrency}.pdf`);
  };

  const years = getYears();

  return (
    <div className="max-w-7xl mx-auto p-4 text-black mb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
        <h2 className="text-2xl font-semibold text-gray-800">
          {heading}
        </h2>

        <div className="flex gap-2 flex-wrap">
          {/* Currency Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Currency:</span>
            <button
              onClick={toggleCurrency}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors font-medium"
            >
              {selectedCurrency} {selectedCurrency === "INR" ? "₹" : "$"}
            </button>
            <span className="text-xs text-gray-500">
              (1 USD = ₹{usdToINR.toFixed(2)})
            </span>
          </div>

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
      {displayedContributors.length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          No contributors found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200 shadow-sm rounded">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium uppercase">S.No</th>
                <th className="px-4 py-2 text-left text-sm font-medium uppercase">Date</th>
                <th className="px-4 py-2 text-left text-sm font-medium uppercase">Name</th>
                <th className="px-4 py-2 text-right text-sm font-medium uppercase">Contributed ({selectedCurrency})</th>
                <th className="px-4 py-2 text-right text-sm font-medium uppercase">Running ({selectedCurrency})</th>
                <th className="px-4 py-2 text-left text-sm font-medium uppercase">Currency</th>
                <th className="px-4 py-2 text-left text-sm font-medium uppercase">Remarks</th>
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
                    <td colSpan={3}></td>
                  </tr>
                ) : (
                  <tr key={c._id || index} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-2">{c.rowIndex + 1}</td>
                    <td className="px-4 py-2">{new Date(c.date).toLocaleDateString()}</td>
                    <td className="px-4 py-2">{c.name}</td>
                    <td className="px-4 py-2 text-right">{formatAmount(c.contributedAmount)}</td>
                    <td className="px-4 py-2 text-right font-medium">
                      {formatAmount(computeTotal(c.rowIndex, displayedContributors))}
                    </td>
                    <td className="px-4 py-2">{c.currency}</td>
                    <td className="px-4 py-2">{c.remarks || "-"}</td>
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

export const ContributionFinancial = () => {
  const [contributors, setContributors] = useState([]);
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

  // ✅ Toggle currency
  const toggleCurrency = () => {
    setCurrency(currency === "INR" ? "USD" : "INR");
  };

  // Fetch contributors from API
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

  if (loading) {
    return (
      <div className="bg-blue-50 min-h-screen flex items-center justify-center">
        <p className="text-center text-gray-500 text-xl">
          Loading contributors...
        </p>
      </div>
    );
  }

  // Separate contributors into founding and additional members
  const foundingMembers = contributors.filter(c => c.memberType === "Founding" || c.isFoundingMember);
  const additionalMembers = contributors.filter(c => c.memberType === "Additional" || !c.isFoundingMember);

  return (
    <div className="bg-blue-50 md:mx-auto scale-75 md:scale-100 md:mt-0 -mt-[30rem] py-8">
      {foundingMembers.length > 0 && (
        <Contributors
          transactions={foundingMembers}
          selectedCurrency={currency}
          usdToINR={usdValue}
          heading={"Founding Members"}
          toggleCurrency={toggleCurrency}
        />
      )}
      {additionalMembers.length > 0 && (
        <Contributors
          transactions={additionalMembers}
          selectedCurrency={currency}
          usdToINR={usdValue}
          heading={"Additional Members"}
          toggleCurrency={toggleCurrency}
        />
      )}
      {contributors.length > 0 && foundingMembers.length === 0 && additionalMembers.length === 0 && (
        <Contributors
          transactions={contributors}
          selectedCurrency={currency}
          usdToINR={usdValue}
          heading={"All Contributors"}
          toggleCurrency={toggleCurrency}
        />
      )}
    </div>
  );
};