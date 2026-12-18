"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SalaryData, BudgetBreakdown } from "@/types";
import { SalaryService } from "../services/salaryFirebaseService";
import { SalaryCalculator } from "../services/salaryService";

export function useSalary() {
  const { user, isDemo } = useAuth();
  const activeUserId = user?.uid ?? (isDemo ? "demo" : null);

  const [salaryData, setSalaryData] = useState<SalaryData | null>(null);
  const [budgetBreakdown, setBudgetBreakdown] = useState<BudgetBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSalaryData = useCallback(async () => {
    if (!activeUserId) {
      setSalaryData(null);
      setBudgetBreakdown(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await SalaryService.getSalaryData(activeUserId);
      setSalaryData(data);
      setBudgetBreakdown(
        data ? SalaryCalculator.calculateBudgetBreakdown(data) : null
      );
    } catch (error) {
      console.error("Error loading salary data:", error);
    } finally {
      setLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    loadSalaryData();
  }, [loadSalaryData]);

  const saveSalaryData = useCallback(
    async (data: Omit<SalaryData, "createdAt" | "updatedAt">) => {
      if (!activeUserId) return;

      try {
        setSaving(true);
        await SalaryService.saveSalaryData(activeUserId, data);
        await loadSalaryData();
      } catch (error) {
        console.error("Error saving salary data:", error);
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [activeUserId, loadSalaryData]
  );

  const updateSalaryData = useCallback(
    async (updates: Partial<Omit<SalaryData, "createdAt" | "updatedAt">>) => {
      if (!activeUserId) return;

      try {
        setSaving(true);
        await SalaryService.updateSalaryData(activeUserId, updates);
        await loadSalaryData();
      } catch (error) {
        console.error("Error updating salary data:", error);
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [activeUserId, loadSalaryData]
  );

  return {
    salaryData,
    budgetBreakdown,
    loading,
    saving,
    saveSalaryData,
    updateSalaryData,
    hasSalaryData: !!salaryData,
  };
}
