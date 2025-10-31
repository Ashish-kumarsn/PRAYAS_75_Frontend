import { useState, useEffect } from "react";
import { MemberFinancialView } from "./AllTransactionFinancial";
import { FinancialOptions } from "./FinancialOptions";
import { ContributionFinancial } from "./ContributionFinancial";
import { DisbursementFinancial } from "./DisbursmentFinancial";
import { ExpensesFinancial } from "./ExpensesFinancial";

export const Financials = () => {
  const [selectedCurrency, setSelectedCurrency] = useState("Rs");
  const [usdValue, setUsdValue] = useState(83); // Default fallback
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeComponent, setActiveComponent] = useState("AllTransaction");

  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=INR");
        const data = await res.json();
        if (data?.rates?.INR) setUsdValue(data.rates.INR);
      } catch (err) {
        console.error("Error fetching exchange rate:", err);
        setError(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchExchangeRate();
  }, []);

  if (isLoading) return <h1>Loading...</h1>;
  if (error) return <h1>Failed to load currency data.</h1>;

  return (
    <div className="bg-blue-50">
      <div className="md:-mb-10 -mb-96">
        <FinancialOptions
          setSelectedCurrency={setSelectedCurrency}
          setActiveComponent={setActiveComponent}
        />

        {activeComponent === "AllTransaction" && (
          <MemberFinancialView
            selectedCurrency={selectedCurrency}
            usdValue={usdValue}
          />
        )}
        {activeComponent === "Contributions" && <ContributionFinancial />}
        {activeComponent === "Disbursment" && <DisbursementFinancial />}
        {activeComponent === "Expenses" && <ExpensesFinancial />}
      </div>
    </div>
  );
};
