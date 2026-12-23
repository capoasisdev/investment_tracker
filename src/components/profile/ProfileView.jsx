import React from "react";
import { useApp } from "../../context/AppContext";
import { ProfileSummary } from "./ProfileSummary";
import { ProfileWizard } from "./ProfileWizard";

export function ProfileView() {
  const { wizardMode, profile } = useApp();
  if (!wizardMode && profile.origin) return <ProfileSummary />;
  return <ProfileWizard />;
}
