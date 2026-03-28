"use client";

import { useLocalStorageState } from "@/lib/storage";

const STORAGE_KEY = "budgetin:profile:v1";

type Profile = {
  name: string;
};

const DEFAULT_PROFILE: Profile = {
  name: "",
};

export function useProfile() {
  const [profile, setProfile] = useLocalStorageState<Profile>(
    STORAGE_KEY,
    DEFAULT_PROFILE,
  );

  const setName = (name: string) => {
    setProfile((p) => ({ ...p, name }));
  };

  return {
    profile,
    setProfile,
    setName,
  };
}

export function getGreeting(now: Date) {
  const h = now.getHours();
  if (h < 11) return "Good Morning";
  if (h < 15) return "Good Afternoon";
  if (h < 19) return "Good Evening";
  return "Good Night";
}
