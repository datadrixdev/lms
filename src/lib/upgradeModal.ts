export const OPEN_UPGRADE_MODAL_EVENT = "datadrix:open-upgrade-modal";

export function openUpgradeProfessionalModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_UPGRADE_MODAL_EVENT));
  }
}
