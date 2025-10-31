import React, { useState } from "react";

// Import the four tab components
import AllTransactionFinancial from "./admin-transaction-tabs/AllTransactionFinancial";
import ContributorFinancial from "./admin-transaction-tabs/ContributorFinancial";
import DisbursementFinancial from "./admin-transaction-tabs/DisbursementFinancial";
import ExpenseFinancial from "./admin-transaction-tabs/ExpenseFinancial";

const AdminTransaction = () => {
  // State to track active tab
  const [activeTab, setActiveTab] = useState("transactions");

  // Tab definitions
  const tabs = [
    { id: "transactions", label: "All Transactions", component: <AllTransactionFinancial /> },
    { id: "contributors", label: "Contributors", component: <ContributorFinancial /> },
    { id: "disbursements", label: "Disbursements", component: <DisbursementFinancial /> },
    { id: "expenses", label: "Expenses", component: <ExpenseFinancial /> },
  ];

  return (
    <div className="md:w-full w-[130%] md:ml-0 -ml-16 md:mb-0 -mb-96">
      <p className="text-3xl md:text-6xl font-bold text-white my-4 text-center">
        Admin Financial Panel
      </p>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap justify-center gap-4 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-2 rounded-md font-semibold transition-all ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-gray-200 text-gray-800 hover:bg-gray-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-xl p-4 shadow-md min-h-[400px]">
        {tabs.find((tab) => tab.id === activeTab)?.component}
      </div>
    </div>
  );
};

export default AdminTransaction;
