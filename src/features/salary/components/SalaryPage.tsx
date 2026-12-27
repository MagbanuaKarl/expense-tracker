"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { LoginPage } from "@/features/auth/components/LoginPage";
import { TopBar } from "@/components/TopBar";
import { useSalary } from "../hooks/useSalary";
import { SalaryInputForm } from "./SalaryInputForm";
import { SalaryBreakdown } from "./SalaryBreakdown";
import { AllocationForm } from "./AllocationForm";
import { BudgetOverview } from "./BudgetOverview";
import styles from "./Salary.module.css";

type SalaryStep = "input" | "breakdown" | "allocation" | "overview";

const STEPS: { key: SalaryStep; label: string; icon: string }[] = [
  { key: "input", label: "Salary Input", icon: "1" },
  { key: "breakdown", label: "Salary Breakdown", icon: "2" },
  { key: "allocation", label: "Budget Allocation", icon: "3" },
  { key: "overview", label: "Budget Overview", icon: "4" },
];

export function SalaryPage() {
  const { user, loading: authLoading, isDemo, enterDemo } = useAuth();
  const {
    salaryData,
    budgetBreakdown,
    loading,
    saving,
    saveSalaryData,
    updateSalaryData,
    hasSalaryData,
  } = useSalary();

  const activeUserId = user?.uid ?? (isDemo ? "demo" : null);
  const [currentStep, setCurrentStep] = useState<SalaryStep>("input");
  const initializedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (!loading && activeUserId && initializedUserRef.current !== activeUserId) {
      initializedUserRef.current = activeUserId;
      setCurrentStep(hasSalaryData ? "overview" : "input");
    }
  }, [loading, hasSalaryData, activeUserId]);

  if (authLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.textCenter} role="status" aria-label="Loading">
            <div className={styles.spinner} />
          </div>
        </div>
      </div>
    );
  }

  if (!user && !isDemo) {
    return <LoginPage onDemo={enterDemo} />;
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <TopBar currentPage="salary" />
        <div className={styles.container}>
          <div className={styles.textCenter} role="status" aria-live="polite">
            <div className={styles.spinner} />
            <p className={styles.subtitle}>Loading salary data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <TopBar currentPage="salary" />
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <div className={styles.iconCircle}>
            <span>◈</span>
          </div>
          <h1 className={styles.title}>Salary &amp; Budget Planner</h1>
          <p className={styles.subtitle}>
            Take control of your finances with budget planning based on your
            Philippine after-tax income
          </p>
        </div>

        <div className={styles.stepper}>
          <div className={styles.stepperInner}>
            {STEPS.map((step, index) => {
              const isActive = currentStep === step.key;
              const isCompleted =
                hasSalaryData &&
                (step.key === "input" ||
                  (step.key === "breakdown" && currentStep !== "input") ||
                  (step.key === "allocation" &&
                    (currentStep === "allocation" ||
                      currentStep === "overview")) ||
                  (step.key === "overview" && currentStep === "overview"));
              const isAccessible = hasSalaryData || step.key === "input";

              return (
                <div key={step.key} className={styles.flexRow}>
                  <button
                    type="button"
                    onClick={() => isAccessible && setCurrentStep(step.key)}
                    disabled={!isAccessible}
                    className={`${styles.stepBtn} ${
                      isActive
                        ? styles.stepBtnActive
                        : isCompleted
                        ? styles.stepBtnCompleted
                        : ""
                    }`}
                  >
                    <span>{step.icon}</span>
                    <span>{step.label}</span>
                  </button>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`${styles.stepConnector} ${
                        isCompleted ? styles.stepConnectorComplete : ""
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.card}>
          {currentStep === "input" && (
            <SalaryInputForm
              key={`input-${activeUserId ?? "none"}`}
              initialData={salaryData}
              onSave={async (data) => {
                await saveSalaryData(data);
                setCurrentStep("breakdown");
              }}
              saving={saving}
            />
          )}

          {currentStep === "breakdown" && budgetBreakdown && (
            <SalaryBreakdown
              key={`breakdown-${activeUserId ?? "none"}`}
              breakdown={budgetBreakdown}
              initialCustomDeductions={salaryData?.customDeductions}
              onUpdateDeductions={async (deductions) => {
                if (salaryData) {
                  await updateSalaryData({ customDeductions: deductions });
                }
              }}
              onNext={() => setCurrentStep("allocation")}
              saving={saving}
            />
          )}

          {currentStep === "allocation" && salaryData && (
            <AllocationForm
              key={`alloc-${activeUserId ?? "none"}`}
              allocations={salaryData.allocations}
              onSave={async (allocations) => {
                await updateSalaryData({ allocations });
                setCurrentStep("overview");
              }}
              saving={saving}
            />
          )}

          {currentStep === "overview" && budgetBreakdown && salaryData && (
            <BudgetOverview breakdown={budgetBreakdown} />
          )}
        </div>

        <div className={styles.footerText}>
          <p>Securely stored and processed with your privacy in mind</p>
        </div>
      </div>
    </div>
  );
}
