import { useState, useEffect } from "react";
import { useUserStore } from "@/stores/userStore";
import { fetchProgrammePresence } from "@/lib/auth";
import type { ProgrammePresence } from "@/lib/types";

const DEMO_PROGRAMMES: Record<string, ProgrammePresence[]> = {
  "BF-Sahel-Soum": [
    {
      id: "prog-001",
      country: "Burkina Faso",
      admin2: "Soum",
      admin1: "Sahel",
      grantee_name: "ACTED",
      programme_type: "Food Security",
      beneficiary_count: 12400,
      status: "active",
    },
    {
      id: "prog-002",
      country: "Burkina Faso",
      admin2: "Soum",
      admin1: "Sahel",
      grantee_name: "IRC",
      programme_type: "WASH",
      beneficiary_count: 8200,
      status: "active",
    },
  ],
  "ML-Mopti-Bandiagara": [
    {
      id: "prog-003",
      country: "Mali",
      admin2: "Bandiagara",
      admin1: "Mopti",
      grantee_name: "Save the Children",
      programme_type: "Education",
      beneficiary_count: 5600,
      status: "active",
    },
  ],
  "NG-Borno-Maiduguri": [
    {
      id: "prog-004",
      country: "Nigeria",
      admin2: "Maiduguri",
      admin1: "Borno",
      grantee_name: "MSF",
      programme_type: "Health",
      beneficiary_count: 31000,
      status: "active",
    },
    {
      id: "prog-005",
      country: "Nigeria",
      admin2: "Maiduguri",
      admin1: "Borno",
      grantee_name: "WFP",
      programme_type: "Food Security",
      beneficiary_count: 48500,
      status: "active",
    },
    {
      id: "prog-006",
      country: "Nigeria",
      admin2: "Maiduguri",
      admin1: "Borno",
      grantee_name: "UNICEF",
      programme_type: "Child Protection",
      beneficiary_count: 14200,
      status: "active",
    },
  ],
};

export function useProgrammePresence(country: string, admin2: string, geoKey: string) {
  const { user } = useUserStore();
  const [programmes, setProgrammes] = useState<ProgrammePresence[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id === "demo-user-001") {
      setProgrammes(DEMO_PROGRAMMES[geoKey] ?? []);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchProgrammePresence(country, admin2)
      .then(setProgrammes)
      .finally(() => setLoading(false));
  }, [country, admin2, geoKey, user?.id]);

  const totalBeneficiaries = programmes.reduce(
    (sum, p) => sum + (p.beneficiary_count ?? 0),
    0,
  );

  return { programmes, totalBeneficiaries, loading };
}
