"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SalaryData, BudgetBreakdown } from "@/types";
import { SalaryService } from "../services/salaryFirebaseService";
import { SalaryCalculator } from "../services/salaryService";

// Lightweight per-user in-memory cache to avoid duplicate Firestore reads across page transitions
const salaryCache = new Map<string, SalaryData | null>();

export function clearSalaryCache(userId?: string): void {
  if (userId) {
    salaryCache.delete(userId);
  } else {
    salaryCache.clear();
  }
}

export function useSalary() {
  const { user, isDemo } = useAuth();
  const activeUserId = user?.uid ?? (isDemo ? "demo" : null);

  const [salaryData, setSalaryData] = useState<SalaryData | null>(() =>
    activeUserId && salaryCache.has(activeUserId)
      ? salaryCache.get(activeUserId) ?? null
      : null
  );
  const [budgetBreakdown, setBudgetBreakdown] =
    useState<BudgetBreakdown | null>(() => {
      const cached =
        activeUserId && salaryCache.has(activeUserId)
          ? salaryCache.get(activeUserId) ?? null
          : null;
      return cached ? SalaryCalculator.calculateBudgetBreakdown(cached) : null;
    });
  const [loading, setLoading] = useState(
    () => !(activeUserId && salaryCache.has(activeUserId))
  );
  const [saving, setSaving] = useState(false);

  const applySalaryData = useCallback((uid: string, data: SalaryData | null) => {
    salaryCache.set(uid, data);
    setSalaryData(data);
    setBudgetBreakdown(
      data ? SalaryCalculator.calculateBudgetBreakdown(data) : null
    );
  }, []);

  const loadSalaryData = useCallback(async () => {
    if (!activeUserId) {
      setSalaryData(null);
      setBudgetBreakdown(null);
      setLoading(false);
      return;
    }

    if (salaryCache.has(activeUserId)) {
      const cached = salaryCache.get(activeUserId) ?? null;
      setSalaryData(cached);
      setBudgetBreakdown(
        cached ? SalaryCalculator.calculateBudgetBreakdown(cached) : null
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await SalaryService.getSalaryData(activeUserId);
      applySalaryData(activeUserId, data);
    } catch (error) {
      console.error("Error loading salary data:", error);
    } finally {
      setLoading(false);
    }
  }, [activeUserId, applySalaryData]);

  useEffect(() => {
    loadSalaryData();
  }, [loadSalaryData]);

  const saveSalaryData = useCallback(
    async (data: Omit<SalaryData, "createdAt" | "updatedAt">) => {
      if (!activeUserId) return;

      try {
        setSaving(true);
        const saved = await SalaryService.saveSalaryData(
          activeUserId,
          data,
          salaryData
        );
        applySalaryData(activeUserId, saved);
      } catch (error) {
        console.error("Error saving salary data:", error);
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [activeUserId, salaryData, applySalaryData]
  );

  const updateSalaryData = useCallback(
    async (updates: Partial<Omit<SalaryData, "createdAt" | "updatedAt">>) => {
      if (!activeUserId) return;

      try {
        setSaving(true);
        const updated = await SalaryService.updateSalaryData(
          activeUserId,
          updates,
          salaryData
        );
        applySalaryData(activeUserId, updated);
      } catch (error) {
        console.error("Error updating salary data:", error);
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [activeUserId, salaryData, applySalaryData]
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
