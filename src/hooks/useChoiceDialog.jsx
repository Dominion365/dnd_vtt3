import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import ChoiceDialog from '../components/shared/ChoiceDialog';

/**
 * Hook to manage choice dialog for pending bonus applications
 * 
 * Automatically detects when race, background, class, or feat applications
 * require choices and displays the appropriate dialog.
 */
export const useChoiceDialog = () => {
  const { state } = useGame();
  const [dialogState, setDialogState] = useState({
    isOpen: false,
    pendingApplication: null
  });

  // Check for pending applications that require choices
  useEffect(() => {
    const pendingApplications = [
      state.pendingRaceApplication,
      state.pendingBackgroundApplication,
      state.pendingClassApplication,
      state.pendingFeatApplication
    ].filter(Boolean); // Filter out null/undefined

    // If there are pending applications, show the first one
    if (pendingApplications.length > 0 && !dialogState.isOpen) {
      setDialogState({
        isOpen: true,
        pendingApplication: pendingApplications[0]
      });
    } else if (pendingApplications.length === 0 && dialogState.isOpen) {
      // Close dialog if no pending applications
      setDialogState({
        isOpen: false,
        pendingApplication: null
      });
    }
  }, [
    state.pendingRaceApplication,
    state.pendingBackgroundApplication,
    state.pendingClassApplication,
    state.pendingFeatApplication,
    dialogState.isOpen
  ]);

  const handleClose = () => {
    setDialogState({
      isOpen: false,
      pendingApplication: null
    });
  };

  const handleConfirm = () => {
    setDialogState({
      isOpen: false,
      pendingApplication: null
    });
  };

  const ChoiceDialogComponent = () => (
    <ChoiceDialog
      isOpen={dialogState.isOpen}
      onClose={handleClose}
      onConfirm={handleConfirm}
      pendingApplication={dialogState.pendingApplication}
    />
  );

  return {
    isOpen: dialogState.isOpen,
    pendingApplication: dialogState.pendingApplication,
    ChoiceDialog: ChoiceDialogComponent,
    closeDialog: handleClose,
    openDialog: (pendingApplication) => {
      setDialogState({
        isOpen: true,
        pendingApplication
      });
    }
  };
};

export default useChoiceDialog;