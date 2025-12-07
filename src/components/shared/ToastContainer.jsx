import React from 'react';
import { useNotifications } from '../../context/NotificationContext';
import ToastNotification from './ToastNotification';
import './ToastNotification.css';

/**
 * ToastContainer - Manages the display of multiple toast notifications
 * 
 * Handles:
 * - Rendering multiple notifications in a stack
 * - Proper z-index management for stacking
 * - Responsive positioning
 * - Maximum notification limits
 */
const ToastContainer = () => {
  const { notifications, remove } = useNotifications();

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="toast-container">
      {notifications.map((notification, index) => (
        <ToastNotification
          key={notification.id}
          {...notification}
          onDismiss={remove}
          style={{
            // Stacking effect - higher notifications appear slightly offset
            transform: `translateY(${index * 10}px)`,
            zIndex: 10000 - index
          }}
        />
      ))}
    </div>
  );
};

export default ToastContainer;