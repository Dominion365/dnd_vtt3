import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import { createFeature } from '../../../../models/PlayerCharacter';
import '../../PCSheet.css';

/**
 * AddFeatureDialog - Dialog for adding custom features/abilities
 * Allows users to create custom features with usage tracking
 */
const AddFeatureDialog = ({ characterId, isOpen, onClose }) => {
  const { dispatch } = useGame();
  
  const [formData, setFormData] = useState({
    name: '',
    source: '',
    description: '',
    category: 'other', // 'class', 'race', 'feat', 'other'
    type: 'passive', // 'active', 'passive'
    actionType: '', // 'action', 'bonus action', 'reaction', 'free'
    hasUsageLimit: false,
    maxUses: 1,
    resetOn: 'long rest', // 'short rest', 'long rest', 'at-will'
    rollFormula: '',
    tags: ''
  });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Build feature data
    const featureData = {
      name: formData.name,
      source: formData.source || getCategorySource(formData.category),
      description: formData.description,
      type: formData.type,
      actionType: formData.actionType || null,
      rollFormula: formData.rollFormula || null,
      tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : []
    };

    // Add usage limits if applicable
    if (formData.hasUsageLimit && formData.type === 'active') {
      featureData.uses = {
        max: parseInt(formData.maxUses) || 1,
        current: parseInt(formData.maxUses) || 1,
        resetOn: formData.resetOn
      };
    }

    // Create the feature
    const newFeature = createFeature(featureData);

    // Dispatch action to add feature to character
    dispatch({
      type: 'ADD_PC_FEATURE',
      payload: {
        characterId,
        feature: newFeature
      }
    });

    // Reset form and close
    resetForm();
    onClose();
  };

  const getCategorySource = (category) => {
    const sources = {
      class: 'Class Feature',
      race: 'Racial Trait',
      feat: 'Feat',
      other: 'Custom'
    };
    return sources[category] || 'Custom';
  };

  const resetForm = () => {
    setFormData({
      name: '',
      source: '',
      description: '',
      category: 'other',
      type: 'passive',
      actionType: '',
      hasUsageLimit: false,
      maxUses: 1,
      resetOn: 'long rest',
      rollFormula: '',
      tags: ''
    });
  };

  const handleCancel = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="dialog-overlay" onClick={handleCancel}>
      <div className="dialog-content" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>Add New Feature</h2>
          <button className="dialog-close" onClick={handleCancel}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="dialog-form">
          <div className="form-group">
            <label htmlFor="name">Feature Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              placeholder="e.g., Second Wind"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
              >
                <option value="class">Class Feature</option>
                <option value="race">Racial Trait</option>
                <option value="feat">Feat</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="source">Source (optional)</label>
              <input
                type="text"
                id="source"
                name="source"
                value={formData.source}
                onChange={handleInputChange}
                placeholder="e.g., Fighter 1"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              rows={4}
              placeholder="Describe what this feature does..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="type">Type</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleInputChange}
              >
                <option value="passive">Passive</option>
                <option value="active">Active</option>
              </select>
            </div>

            {formData.type === 'active' && (
              <div className="form-group">
                <label htmlFor="actionType">Action Type</label>
                <select
                  id="actionType"
                  name="actionType"
                  value={formData.actionType}
                  onChange={handleInputChange}
                >
                  <option value="">None</option>
                  <option value="action">Action</option>
                  <option value="bonus action">Bonus Action</option>
                  <option value="reaction">Reaction</option>
                  <option value="free">Free</option>
                </select>
              </div>
            )}
          </div>

          {formData.type === 'active' && (
            <>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="hasUsageLimit"
                    checked={formData.hasUsageLimit}
                    onChange={handleInputChange}
                  />
                  <span>Has usage limit</span>
                </label>
              </div>

              {formData.hasUsageLimit && (
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="maxUses">Max Uses</label>
                    <input
                      type="number"
                      id="maxUses"
                      name="maxUses"
                      value={formData.maxUses}
                      onChange={handleInputChange}
                      min="1"
                      max="10"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="resetOn">Recharge On</label>
                    <select
                      id="resetOn"
                      name="resetOn"
                      value={formData.resetOn}
                      onChange={handleInputChange}
                    >
                      <option value="short rest">Short Rest</option>
                      <option value="long rest">Long Rest</option>
                      <option value="at-will">At Will</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="form-group">
            <label htmlFor="rollFormula">Roll Formula (optional)</label>
            <input
              type="text"
              id="rollFormula"
              name="rollFormula"
              value={formData.rollFormula}
              onChange={handleInputChange}
              placeholder="e.g., 1d10+@level"
            />
            <small className="form-hint">Use @level for character level substitution</small>
          </div>

          <div className="form-group">
            <label htmlFor="tags">Tags (optional)</label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleInputChange}
              placeholder="e.g., healing, combat, utility"
            />
            <small className="form-hint">Separate tags with commas</small>
          </div>

          <div className="dialog-actions">
            <button type="button" className="btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add Feature
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddFeatureDialog;