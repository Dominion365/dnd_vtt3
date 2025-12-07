import React from 'react';
import './ActionPanels.css';

const ActionButton = ({
  action,
  label,
  icon,
  disabled = false,
  available = true,
  isPrimary = false,
  isSpecial = false,
  themeColor,
  onClick,
  tooltip,
  className = ''
}) => {
  const handleClick = (e) => {
    e.stopPropagation();
    if (!disabled && available && onClick) {
      onClick(action);
    }
  };

  const getButtonClass = () => {
    const classes = ['action-button'];
    
    if (isPrimary) classes.push('action-primary');
    if (isSpecial) classes.push('action-special');
    if (disabled) classes.push('action-disabled');
    if (!available) classes.push('action-unavailable');
    if (className) classes.push(className);
    
    return classes.join(' ');
  };

  const getButtonStyle = () => {
    if (!themeColor) return {};
    
    const rgb = hexToRgb(themeColor);
    return {
      '--action-theme-color': themeColor,
      '--action-theme-rgb': rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '0, 255, 255'
    };
  };

  return (
    <button
      className={getButtonClass()}
      onClick={handleClick}
      disabled={disabled}
      title={tooltip || label}
      style={getButtonStyle()}
    >
      {icon && <span className="action-icon">{icon}</span>}
      <span className="action-label">{label}</span>
    </button>
  );
};

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

export default ActionButton;