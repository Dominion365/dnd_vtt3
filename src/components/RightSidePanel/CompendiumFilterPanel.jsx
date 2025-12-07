import React, { useState } from 'react';
import FloatingFilterWindow from '../shared/FloatingFilterWindow';
import './CompendiumFilterPanel.css';

const CompendiumFilterPanel = ({ category, filters, setFilters, onClose }) => {
  const [tempFilters, setTempFilters] = useState(filters);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    const defaultFilters = {
      search: '',
      sources: []
    };
    setTempFilters(defaultFilters);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      handleCancel();
    }
  };

  return (
    <FloatingFilterWindow
      title={`Filter ${category}`}
      category={category}
      isOpen={true}
      onClose={handleCancel}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={0} // This filter doesn't have live count
      totalCount={0} // This filter doesn't have total count
      storageKey={`compendium-${category}-filter`}
    >
      {/* Sources Filter Section */}
      <div className="filter-section">
        <div className="filter-section-header">
          <span className="filter-section-title">Sources</span>
        </div>
        <div className="filter-section-content">
          <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px', padding: '10px' }}>
            Advanced filtering will be available in a future update.
          </p>
        </div>
      </div>
    </FloatingFilterWindow>
  );
};

export default CompendiumFilterPanel;