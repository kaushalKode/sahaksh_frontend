import { create } from "zustand";
type UiState = {
  navigationOpen: boolean;
  activeEventId?: string;
  setNavigationOpen: (value: boolean) => void;
  setActiveEventId: (value?: string) => void;
};
export const useUiStore = create<UiState>((set) => ({
  navigationOpen: false,
  setNavigationOpen: (navigationOpen) => set({ navigationOpen }),
  setActiveEventId: (activeEventId) => set({ activeEventId }),
}));
