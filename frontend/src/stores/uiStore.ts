import { create } from 'zustand';

interface UiState {
  isRightPanelOpen: boolean;
  isComposerFocused: boolean;
  isTransferDialogOpen: boolean;

  setRightPanelOpen: (open: boolean) => void;
  toggleRightPanel: () => void;
  setComposerFocused: (focused: boolean) => void;
  setTransferDialogOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isRightPanelOpen: true,
  isComposerFocused: false,
  isTransferDialogOpen: false,

  setRightPanelOpen: (open) => set({ isRightPanelOpen: open }),

  toggleRightPanel: () =>
    set((state) => ({ isRightPanelOpen: !state.isRightPanelOpen })),

  setComposerFocused: (focused) => set({ isComposerFocused: focused }),

  setTransferDialogOpen: (open) => set({ isTransferDialogOpen: open }),
}));
