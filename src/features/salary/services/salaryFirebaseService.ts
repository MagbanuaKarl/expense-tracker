import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteField,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { SalaryData, SalaryDeductions } from "@/types";

const SALARY_COLLECTION = "salaries";

// In-memory demo salary store
let demoSalaryData: SalaryData | null = null;

function sanitizeDeductions(
  deductions?: Partial<SalaryDeductions>
): Partial<SalaryDeductions> | undefined {
  if (!deductions) return undefined;
  const cleaned: Partial<SalaryDeductions> = {};
  if (deductions.sss !== undefined && !Number.isNaN(deductions.sss)) {
    cleaned.sss = deductions.sss;
  }
  if (deductions.philHealth !== undefined && !Number.isNaN(deductions.philHealth)) {
    cleaned.philHealth = deductions.philHealth;
  }
  if (deductions.pagIbig !== undefined && !Number.isNaN(deductions.pagIbig)) {
    cleaned.pagIbig = deductions.pagIbig;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export class SalaryService {
  static async getSalaryData(userId: string): Promise<SalaryData | null> {
    if (userId === "demo") {
      return demoSalaryData;
    }

    const docRef = doc(db, SALARY_COLLECTION, userId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) return null;

    const data = docSnap.data();
    return {
      monthlySalary: data.monthlySalary as number,
      allocations: data.allocations as SalaryData["allocations"],
      customDeductions: data.customDeductions as Partial<SalaryDeductions> | undefined,
      createdAt: (data.createdAt as Timestamp | undefined)?.toDate() ?? new Date(),
      updatedAt: (data.updatedAt as Timestamp | undefined)?.toDate() ?? new Date(),
    };
  }

  static async saveSalaryData(
    userId: string,
    salaryData: Omit<SalaryData, "createdAt" | "updatedAt">
  ): Promise<void> {
    const cleanedDeductions = sanitizeDeductions(salaryData.customDeductions);

    if (userId === "demo") {
      const now = new Date();
      demoSalaryData = {
        monthlySalary: salaryData.monthlySalary,
        allocations: salaryData.allocations,
        ...(cleanedDeductions ? { customDeductions: cleanedDeductions } : {}),
        createdAt: demoSalaryData?.createdAt ?? now,
        updatedAt: now,
      };
      return;
    }

    const docRef = doc(db, SALARY_COLLECTION, userId);
    const existing = await getDoc(docRef);

    if (existing.exists()) {
      const updatePayload: Record<string, unknown> = {
        monthlySalary: salaryData.monthlySalary,
        allocations: salaryData.allocations,
        updatedAt: serverTimestamp(),
      };
      if (cleanedDeductions) {
        updatePayload.customDeductions = cleanedDeductions;
      } else if ("customDeductions" in salaryData) {
        updatePayload.customDeductions = deleteField();
      }
      await updateDoc(docRef, updatePayload);
      return;
    }

    const createPayload: Record<string, unknown> = {
      monthlySalary: salaryData.monthlySalary,
      allocations: salaryData.allocations,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanedDeductions) {
      createPayload.customDeductions = cleanedDeductions;
    }
    await setDoc(docRef, createPayload);
  }

  static async updateSalaryData(
    userId: string,
    updates: Partial<Omit<SalaryData, "createdAt" | "updatedAt">>
  ): Promise<void> {
    const cleanedDeductions =
      "customDeductions" in updates
        ? sanitizeDeductions(updates.customDeductions)
        : undefined;

    if (userId === "demo") {
      if (demoSalaryData) {
        const next: SalaryData = {
          ...demoSalaryData,
          ...(updates.monthlySalary !== undefined
            ? { monthlySalary: updates.monthlySalary }
            : {}),
          ...(updates.allocations !== undefined
            ? { allocations: updates.allocations }
            : {}),
          updatedAt: new Date(),
        };
        if ("customDeductions" in updates) {
          if (cleanedDeductions) {
            next.customDeductions = cleanedDeductions;
          } else {
            delete next.customDeductions;
          }
        }
        demoSalaryData = next;
      }
      return;
    }

    const docRef = doc(db, SALARY_COLLECTION, userId);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.monthlySalary !== undefined) {
      payload.monthlySalary = updates.monthlySalary;
    }
    if (updates.allocations !== undefined) {
      payload.allocations = updates.allocations;
    }
    if ("customDeductions" in updates) {
      payload.customDeductions = cleanedDeductions ?? deleteField();
    }

    await updateDoc(docRef, payload);
  }
}
