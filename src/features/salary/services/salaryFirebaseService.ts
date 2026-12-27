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

function createDemoSalarySeed(): SalaryData {
  const now = new Date();
  return {
    monthlySalary: 45000,
    allocations: {
      necessities: 50,
      savings: 20,
      discretionary: 30,
    },
    createdAt: now,
    updatedAt: now,
  };
}

// In-memory demo salary store (seeded lazily so demo users immediately see a live budget)
let demoSalaryData: SalaryData | null = null;
let demoInitialized = false;

export function resetDemoSalary(): void {
  demoSalaryData = null;
  demoInitialized = false;
}

export function sanitizeDeductions(
  deductions?: Partial<SalaryDeductions>
): Partial<SalaryDeductions> | undefined {
  if (!deductions) return undefined;
  const cleaned: Partial<SalaryDeductions> = {};
  if (
    deductions.sss !== undefined &&
    Number.isFinite(deductions.sss) &&
    deductions.sss >= 0
  ) {
    cleaned.sss = deductions.sss;
  }
  if (
    deductions.philHealth !== undefined &&
    Number.isFinite(deductions.philHealth) &&
    deductions.philHealth >= 0
  ) {
    cleaned.philHealth = deductions.philHealth;
  }
  if (
    deductions.pagIbig !== undefined &&
    Number.isFinite(deductions.pagIbig) &&
    deductions.pagIbig >= 0
  ) {
    cleaned.pagIbig = deductions.pagIbig;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export class SalaryService {
  static async getSalaryData(userId: string): Promise<SalaryData | null> {
    if (userId === "demo") {
      if (!demoInitialized) {
        demoSalaryData = createDemoSalarySeed();
        demoInitialized = true;
      }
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
    salaryData: Omit<SalaryData, "createdAt" | "updatedAt">,
    existingData?: SalaryData | null
  ): Promise<SalaryData> {
    const cleanedDeductions = sanitizeDeductions(salaryData.customDeductions);
    const now = new Date();

    if (userId === "demo") {
      demoInitialized = true;
      demoSalaryData = {
        monthlySalary: salaryData.monthlySalary,
        allocations: salaryData.allocations,
        ...(cleanedDeductions ? { customDeductions: cleanedDeductions } : {}),
        createdAt: demoSalaryData?.createdAt ?? now,
        updatedAt: now,
      };
      return demoSalaryData;
    }

    const docRef = doc(db, SALARY_COLLECTION, userId);
    const exists =
      existingData !== undefined
        ? existingData !== null
        : (await getDoc(docRef)).exists();

    if (exists) {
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
      return {
        monthlySalary: salaryData.monthlySalary,
        allocations: salaryData.allocations,
        ...(cleanedDeductions ? { customDeductions: cleanedDeductions } : {}),
        createdAt: existingData?.createdAt ?? now,
        updatedAt: now,
      };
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
    return {
      monthlySalary: salaryData.monthlySalary,
      allocations: salaryData.allocations,
      ...(cleanedDeductions ? { customDeductions: cleanedDeductions } : {}),
      createdAt: now,
      updatedAt: now,
    };
  }

  static async updateSalaryData(
    userId: string,
    updates: Partial<Omit<SalaryData, "createdAt" | "updatedAt">>,
    currentData?: SalaryData | null
  ): Promise<SalaryData | null> {
    const cleanedDeductions =
      "customDeductions" in updates
        ? sanitizeDeductions(updates.customDeductions)
        : undefined;

    const buildNext = (base: SalaryData): SalaryData => {
      const next: SalaryData = {
        ...base,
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
      return next;
    };

    if (userId === "demo") {
      if (demoSalaryData) {
        demoSalaryData = buildNext(demoSalaryData);
      }
      return demoSalaryData;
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
    return currentData ? buildNext(currentData) : this.getSalaryData(userId);
  }
}
