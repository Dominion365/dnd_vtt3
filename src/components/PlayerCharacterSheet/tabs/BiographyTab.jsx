import React from 'react';
import BackgroundInfo from './biography/BackgroundInfo';
import PersonalityFields from './biography/PersonalityFields';
import AppearanceSection from './biography/AppearanceSection';
import BackstoryEditor from './biography/BackstoryEditor';
import NotesSection from './biography/NotesSection';
import '../PCSheet.css';

// Export styles for child components
export const BiographyStyles = {
  sectionTitle: {
    margin: "0 0 16px 0",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "18px",
    fontWeight: "600",
    color: "#FFD700",
    paddingBottom: "8px",
    borderBottom: "2px solid rgba(255, 215, 0, 0.3)",
    textShadow: "0 0 8px rgba(255, 215, 0, 0.2)",
    letterSpacing: "normal",
    textTransform: "uppercase"
  },
  section: {
    background: "rgba(20, 20, 30, 0.4)",
    border: "2px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "12px",
    padding: "20px",
    backdropFilter: "blur(5px)",
    transition: "all 0.3s ease",
    marginBottom: "16px"
  },
  fieldLabel: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "12px",
    fontWeight: "600",
    color: "#FFD700",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    marginBottom: "8px",
    display: "block"
  },
  input: {
    background: "rgba(0, 0, 0, 0.3)",
    border: "2px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "8px",
    padding: "10px 14px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "13px",
    color: "#FFFFFF",
    outline: "none",
    transition: "all 0.3s ease",
    boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
    marginBottom: "8px",
    width: "100%"
  },
  select: {
    background: "rgba(0, 0, 0, 0.3)",
    border: "2px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "8px",
    padding: "10px 14px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "13px",
    color: "#FFFFFF",
    outline: "none",
    transition: "all 0.3s ease",
    boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
    marginBottom: "8px",
    width: "100%",
    appearance: "none",
    backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23FFD700' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 12px center",
    backgroundSize: "12px",
    cursor: "pointer"
  },
  textarea: {
    background: "rgba(0, 0, 0, 0.3)",
    border: "2px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "8px",
    padding: "12px 16px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "13px",
    color: "#FFFFFF",
    outline: "none",
    transition: "all 0.3s ease",
    boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
    marginBottom: "8px",
    width: "100%",
    lineHeight: "1.6",
    resize: "vertical",
    minHeight: "120px"
  },
  notesTextarea: {
    background: "rgba(0, 0, 0, 0.3)",
    border: "2px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "8px",
    padding: "12px 16px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "13px",
    color: "#FFFFFF",
    outline: "none",
    transition: "all 0.3s ease",
    boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
    marginBottom: "8px",
    width: "100%",
    lineHeight: "1.6",
    resize: "vertical",
    minHeight: "280px"
  },
  backstoryTextarea: {
    background: "rgba(0, 0, 0, 0.3)",
    border: "2px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "8px",
    padding: "12px 16px",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "14px",
    color: "#FFFFFF",
    outline: "none",
    transition: "all 0.3s ease",
    boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
    marginBottom: "8px",
    width: "100%",
    lineHeight: "1.7",
    resize: "vertical",
    minHeight: "320px"
  },
  hintContainer: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 14px",
    background: "rgba(60, 60, 80, 0.3)",
    border: "1px solid rgba(255, 215, 0, 0.3)",
    borderRadius: "8px",
    marginTop: "6px"
  },
  hintIcon: {
    fontSize: "16px"
  },
  hintText: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: "12px",
    color: "#FFFFFF",
    fontStyle: "italic"
  }
};

/**
 * BiographyTab - Character biography and narrative elements
 * Phase 12: Biography Tab
 * 
 * Contains:
 * - Background & Alignment
 * - Personality Traits, Ideals, Bonds, Flaws
 * - Appearance details
 * - Backstory
 * - Notes & Journal
 */
const BiographyTab = ({ character }) => {
  // Get font size from character settings
  const fontSize = character.settings?.display?.fontSize || 'medium';
  
  // Create font size multiplier for dynamic sizing
  const fontSizeMultiplier = fontSize === 'small' ? 0.85 : fontSize === 'large' ? 1.15 : 1;
  
  // Create dynamic styles based on font size setting
  const dynamicSectionTitleStyles = {
    ...BiographyStyles.sectionTitle,
    fontSize: `${18 * fontSizeMultiplier}px`
  };
  
  const dynamicFieldLabelStyles = {
    ...BiographyStyles.fieldLabel,
    fontSize: `${12 * fontSizeMultiplier}px`
  };
  
  const dynamicInputStyles = {
    ...BiographyStyles.input,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicSelectStyles = {
    ...BiographyStyles.select,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicTextareaStyles = {
    ...BiographyStyles.textarea,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicNotesTextareaStyles = {
    ...BiographyStyles.notesTextarea,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicBackstoryTextareaStyles = {
    ...BiographyStyles.backstoryTextarea,
    fontSize: `${14 * fontSizeMultiplier}px`
  };
  
  const dynamicHintTextStyles = {
    ...BiographyStyles.hintText,
    fontSize: `${12 * fontSizeMultiplier}px`
  };
  
  // Create dynamic styles object for child components
  const dynamicBiographyStyles = {
    sectionTitle: dynamicSectionTitleStyles,
    section: BiographyStyles.section,
    fieldLabel: dynamicFieldLabelStyles,
    input: dynamicInputStyles,
    select: dynamicSelectStyles,
    textarea: dynamicTextareaStyles,
    notesTextarea: dynamicNotesTextareaStyles,
    backstoryTextarea: dynamicBackstoryTextareaStyles,
    hintContainer: BiographyStyles.hintContainer,
    hintIcon: BiographyStyles.hintIcon,
    hintText: dynamicHintTextStyles
  };
  
  return (
    <div className={`pc-biography-tab pc-sheet-font-${fontSize}`}>
      <div className="pc-biography-scroll-container">
        {/* Portrait Display */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '24px' }}>
          {character.images?.portrait ? (
            <img 
              src={character.images.portrait} 
              alt={character.name} 
              style={{
                width: '100%',
                maxWidth: '100%',
                height: 'auto',
                maxHeight: '512px',
                objectFit: 'contain',
                borderRadius: '8px',
                border: '3px solid rgba(255, 215, 0, 0.3)',
                boxShadow: '0 0 16px rgba(255, 215, 0, 0.4), 0 0 32px rgba(255, 215, 0, 0.2)',
                cursor: 'pointer'
              }}
            />
          ) : (
            <div style={{
              width: '100%',
              maxWidth: '1024px',
              aspectRatio: '1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(20, 20, 30, 0.6)',
              border: '3px dashed rgba(255, 215, 0, 0.3)',
              borderRadius: '8px',
              fontFamily: "'Cinzel', serif",
              fontSize: '72px',
              fontWeight: '600',
              color: 'rgba(255, 215, 0, 0.95)',
              cursor: 'pointer',
              boxShadow: '0 0 16px rgba(255, 215, 0, 0.2)'
            }}>
              {character.name ? character.name.charAt(0).toUpperCase() : '?'}
            </div>
          )}
        </div>
        
        <BackgroundInfo character={character} biographyStyles={dynamicBiographyStyles} />
        <PersonalityFields character={character} biographyStyles={dynamicBiographyStyles} />
        <AppearanceSection character={character} biographyStyles={dynamicBiographyStyles} />
        <BackstoryEditor character={character} biographyStyles={dynamicBiographyStyles} />
        <NotesSection character={character} biographyStyles={dynamicBiographyStyles} />
      </div>
    </div>
  );
};

export default BiographyTab;