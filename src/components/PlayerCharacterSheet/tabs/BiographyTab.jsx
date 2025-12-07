import React from 'react';
import BackgroundInfo from './biography/BackgroundInfo';
import PersonalityFields from './biography/PersonalityFields';
import AppearanceSection from './biography/AppearanceSection';
import BackstoryEditor from './biography/BackstoryEditor';
import NotesSection from './biography/NotesSection';
import '../PCSheet.css';

// Inline styles to force biography styling to apply
const biographyTabStyles = {
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  backgroundColor: "linear-gradient(135deg, rgba(30, 30, 40, 0.8), rgba(20, 20, 35, 0.95))",
  borderRadius: "12px",
  backdropFilter: "blur(10px)",
  width: "100%",
  height: "100%",
  overflowY: "auto",
  border: "1px solid rgba(255, 215, 0, 0.3)",
  padding: "20px"
};

const scrollContainerStyles = {
  height: "100%",
  overflowY: "auto",
  padding: "20px",
  display: "flex",
  flexDirection: "column",
  gap: "24px"
};

const sectionTitleStyles = {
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
};

const sectionStyles = {
  background: "rgba(20, 20, 30, 0.4)",
  border: "2px solid rgba(255, 215, 0, 0.3)",
  borderRadius: "12px",
  padding: "20px",
  backdropFilter: "blur(5px)",
  transition: "all 0.3s ease",
  marginBottom: "16px"
};

const fieldLabelStyles = {
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  fontSize: "12px",
  fontWeight: "600",
  color: "#FFD700",
  textTransform: "uppercase",
  letterSpacing: "0.5px",
  marginBottom: "8px",
  display: "block"
};

const inputStyles = {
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
};

const selectStyles = {
  ...inputStyles,
  appearance: "none",
  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23FFD700' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 12px center",
  backgroundSize: "12px",
  cursor: "pointer"
};

const textareaStyles = {
  ...inputStyles,
  padding: "12px 16px",
  lineHeight: "1.6",
  resize: "vertical",
  minHeight: "120px"
};

// Specific styles for notes textarea
const notesTextareaStyles = {
  ...textareaStyles,
  minHeight: "280px"
};

// Specific styles for backstory textarea
const backstoryTextareaStyles = {
  ...textareaStyles,
  minHeight: "320px",
  fontSize: "14px",
  lineHeight: "1.7"
};

// Export styles for child components
export const BiographyStyles = {
  sectionTitle: sectionTitleStyles,
  section: sectionStyles,
  fieldLabel: fieldLabelStyles,
  input: inputStyles,
  select: selectStyles,
  textarea: textareaStyles,
  notesTextarea: notesTextareaStyles,
  backstoryTextarea: backstoryTextareaStyles,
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
  const dynamicBiographyTabStyles = {
    ...biographyTabStyles,
    fontSize: `${14 * fontSizeMultiplier}px`
  };
  
  const dynamicSectionTitleStyles = {
    ...sectionTitleStyles,
    fontSize: `${18 * fontSizeMultiplier}px`
  };
  
  const dynamicFieldLabelStyles = {
    ...fieldLabelStyles,
    fontSize: `${12 * fontSizeMultiplier}px`
  };
  
  const dynamicInputStyles = {
    ...inputStyles,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicSelectStyles = {
    ...selectStyles,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicTextareaStyles = {
    ...textareaStyles,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicNotesTextareaStyles = {
    ...notesTextareaStyles,
    fontSize: `${13 * fontSizeMultiplier}px`
  };
  
  const dynamicBackstoryTextareaStyles = {
    ...backstoryTextareaStyles,
    fontSize: `${14 * fontSizeMultiplier}px`
  };
  
  const dynamicHintTextStyles = {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: `${12 * fontSizeMultiplier}px`,
    color: "#FFFFFF",
    fontStyle: "italic"
  };
  
  // Create dynamic styles object for child components
  const dynamicBiographyStyles = {
    sectionTitle: dynamicSectionTitleStyles,
    section: sectionStyles,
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