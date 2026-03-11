import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from '@/stores/uiStore';

beforeEach(() => {
  useUiStore.setState({
    isRightPanelOpen: true,
    isComposerFocused: false,
    isTransferDialogOpen: false,
  });
});

describe('setRightPanelOpen', () => {
  it('closes the right panel', () => {
    useUiStore.getState().setRightPanelOpen(false);
    expect(useUiStore.getState().isRightPanelOpen).toBe(false);
  });

  it('opens the right panel', () => {
    useUiStore.setState({ isRightPanelOpen: false });
    useUiStore.getState().setRightPanelOpen(true);
    expect(useUiStore.getState().isRightPanelOpen).toBe(true);
  });
});

describe('toggleRightPanel', () => {
  it('toggles from open to closed', () => {
    useUiStore.getState().toggleRightPanel();
    expect(useUiStore.getState().isRightPanelOpen).toBe(false);
  });

  it('toggles from closed to open', () => {
    useUiStore.setState({ isRightPanelOpen: false });
    useUiStore.getState().toggleRightPanel();
    expect(useUiStore.getState().isRightPanelOpen).toBe(true);
  });
});

describe('setComposerFocused', () => {
  it('sets focused to true', () => {
    useUiStore.getState().setComposerFocused(true);
    expect(useUiStore.getState().isComposerFocused).toBe(true);
  });

  it('sets focused to false', () => {
    useUiStore.setState({ isComposerFocused: true });
    useUiStore.getState().setComposerFocused(false);
    expect(useUiStore.getState().isComposerFocused).toBe(false);
  });
});

describe('setTransferDialogOpen', () => {
  it('opens the transfer dialog', () => {
    useUiStore.getState().setTransferDialogOpen(true);
    expect(useUiStore.getState().isTransferDialogOpen).toBe(true);
  });

  it('closes the transfer dialog', () => {
    useUiStore.setState({ isTransferDialogOpen: true });
    useUiStore.getState().setTransferDialogOpen(false);
    expect(useUiStore.getState().isTransferDialogOpen).toBe(false);
  });
});
