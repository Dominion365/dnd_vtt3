import React, { createContext, useContext, useReducer, useEffect } from 'react';

/**
 * CharactermancerContext.jsx
 * 
 * State management for the character creation wizard
 * Manages step-by-step character building process
 */

const CharactermancerContext = createContext();

export const useCharactermancer = () => {
  const context = useContext(CharactermancerContext);
  if (!context) {
    throw new Error('useCharactermancer must be used within a CharactermancerProvider');
  }
  return context;
};

// Initial state structure
const initialState = {
  // Workflow control
  isActive: false,
  currentStep: 1,
  completedSteps: [],
  validationWarning: null, // { message: string, step: number } or null
  
  // Sourcebook filters (all enabled by default)
  sourcebookFilters: null, // Will be initialized on first load
  
  // Step 1: Welcome & Method Selection
  step1_method: {
    creationMethod: 'guided', // 'guided' | 'quick' | 'manual'
    selectedTemplate: null
  },
  
  // Step 2: Ability Scores
  step2_abilityScores: {
    generationMethod: null, // 'standard' | 'pointBuy' | 'roll' | 'manual'
    rollMethod: null, // '4d6drop1' | '3d6' | '2d6plus6'
    rolledSets: [], // For displaying rolled results
    assignedScoreIndexes: {}, // Track which score indexes are assigned to which abilities
    abilityScores: {
      strength: { base: 0, bonus: 0 },
      dexterity: { base: 0, bonus: 0 },
      constitution: { base: 0, bonus: 0 },
      intelligence: { base: 0, bonus: 0 },
      wisdom: { base: 0, bonus: 0 },
      charisma: { base: 0, bonus: 0 }
    }
  },
  
  // Step 3: Species/Race Selection
  step3_species: {
    species: null,
    subrace: null,
    choices: {} // For optional choices like languages, cantrips, etc.
  },
  
  // Step 4: Background Selection
  step4_background: {
    background: null,
    choices: {} // For language/tool choices
  },
  
  // Step 5: Class Selection
  step5_class: {
    characterClass: null,
    skills: [],
    features: [],
    choices: {}, // Fighting style, expertise, etc.
    spellcasting: null // { cantrips: [], spells: [] }
  },
  
  // Step 6: Equipment Selection
  step6_equipment: {
    method: 'standard', // 'standard' | 'gold'
    classChoices: {}, // Selected equipment from class options
    startingGold: 0
  },
  
  // Step 7: Personalization
  step7_personalization: {
    identity: {
      name: '',
      alignment: 'True Neutral',
      deity: '',
      age: '',
      height: '',
      weight: '',
      eyes: '',
      skin: '',
      hair: ''
    },
    personality: {
      traits: [],
      ideals: '',
      bonds: '',
      flaws: '',
      backstory: ''
    },
    images: {
      portrait: null,
      token: null
    }
  },
  
  // Step 8: Review & Finalize
  step8_review: {
    saveAsTemplate: false,
    templateName: ''
  },
  
  // Metadata
  sessionId: null,
  startedAt: null,
  lastSavedAt: null
};

// Action types
const ACTIONS = {
  START_CHARACTERMANCER: 'START_CHARACTERMANCER',
  CLOSE_CHARACTERMANCER: 'CLOSE_CHARACTERMANCER',
  SET_STEP: 'SET_STEP',
  COMPLETE_STEP: 'COMPLETE_STEP',
  UPDATE_STEP_DATA: 'UPDATE_STEP_DATA',
  LOAD_SAVED_STATE: 'LOAD_SAVED_STATE',
  SAVE_STATE: 'SAVE_STATE',
  RESET_STATE: 'RESET_STATE',
  SET_VALIDATION_WARNING: 'SET_VALIDATION_WARNING',
  CLEAR_VALIDATION_WARNING: 'CLEAR_VALIDATION_WARNING',
  UPDATE_SOURCEBOOK_FILTERS: 'UPDATE_SOURCEBOOK_FILTERS',
  INITIALIZE_SOURCEBOOK_FILTERS: 'INITIALIZE_SOURCEBOOK_FILTERS'
};

// Reducer
function charactermancerReducer(state, action) {
  switch (action.type) {
    case ACTIONS.START_CHARACTERMANCER:
      return {
        ...initialState,
        isActive: true,
        sessionId: crypto.randomUUID(),
        startedAt: Date.now()
      };
    
    case ACTIONS.CLOSE_CHARACTERMANCER:
      return {
        ...state,
        isActive: false
      };
    
    case ACTIONS.SET_STEP:
      return {
        ...state,
        currentStep: action.payload
      };
    
    case ACTIONS.COMPLETE_STEP:
      const stepNumber = action.payload;
      if (!state.completedSteps.includes(stepNumber)) {
        return {
          ...state,
          completedSteps: [...state.completedSteps, stepNumber].sort((a, b) => a - b)
        };
      }
      return state;
    
    case ACTIONS.UPDATE_STEP_DATA:
      const { step, data } = action.payload;
      return {
        ...state,
        [step]: {
          ...state[step],
          ...data
        },
        lastSavedAt: Date.now()
      };
    
    case ACTIONS.LOAD_SAVED_STATE:
      return {
        ...action.payload,
        // Preserve the isActive state from the loaded state
        isActive: action.payload.isActive
      };
    
    case ACTIONS.SAVE_STATE:
      // Save to localStorage
      localStorage.setItem('charactermancer_draft', JSON.stringify({
        ...state,
        lastSavedAt: Date.now()
      }));
      return {
        ...state,
        lastSavedAt: Date.now()
      };
    
    case ACTIONS.RESET_STATE:
      return initialState;
    
    case ACTIONS.SET_VALIDATION_WARNING:
      return {
        ...state,
        validationWarning: action.payload
      };
    
    case ACTIONS.CLEAR_VALIDATION_WARNING:
      return {
        ...state,
        validationWarning: null
      };
    
    case ACTIONS.UPDATE_SOURCEBOOK_FILTERS:
      // Save filters to localStorage
      const updatedState = {
        ...state,
        sourcebookFilters: action.payload
      };
      localStorage.setItem('charactermancer_sourcebook_filters', JSON.stringify(action.payload));
      return updatedState;
    
    case ACTIONS.INITIALIZE_SOURCEBOOK_FILTERS:
      return {
        ...state,
        sourcebookFilters: action.payload
      };
    
    default:
      return state;
  }
}

// Provider component
export function CharactermancerProvider({ children }) {
  const [state, dispatch] = useReducer(charactermancerReducer, initialState);
  
  // Initialize sourcebook filters from localStorage or default to all enabled
  useEffect(() => {
    const loadSourcebookFilters = async () => {
      // Check localStorage first
      const savedFilters = localStorage.getItem('charactermancer_sourcebook_filters');
      
      if (savedFilters) {
        try {
          const parsed = JSON.parse(savedFilters);
          dispatch({ type: ACTIONS.INITIALIZE_SOURCEBOOK_FILTERS, payload: parsed });
          return;
        } catch (error) {
          console.error('Failed to parse saved filters:', error);
        }
      }
      
      // If no saved filters, initialize with all sources enabled
      try {
        const response = await fetch('/assets/compendium/sources.json');
        const sourcesData = await response.json();
        
        const allSources = {
          races: [],
          backgrounds: [],
          classes: [],
          subclasses: []
        };
        
        Object.keys(sourcesData).forEach(code => {
          const source = sourcesData[code];
          if (source.categories?.races?.races > 0) {
            allSources.races.push(code);
          }
          if (source.categories?.backgrounds?.backgrounds > 0) {
            allSources.backgrounds.push(code);
          }
          if (source.categories?.classes?.classes > 0) {
            allSources.classes.push(code);
            allSources.subclasses.push(code);
          }
        });
        
        dispatch({ type: ACTIONS.INITIALIZE_SOURCEBOOK_FILTERS, payload: allSources });
        localStorage.setItem('charactermancer_sourcebook_filters', JSON.stringify(allSources));
      } catch (error) {
        console.error('Failed to initialize sourcebook filters:', error);
        // Fallback to empty filters
        dispatch({
          type: ACTIONS.INITIALIZE_SOURCEBOOK_FILTERS,
          payload: { races: [], backgrounds: [], classes: [], subclasses: [] }
        });
      }
    };
    
    loadSourcebookFilters();
  }, []);
  
  // Auto-save to localStorage periodically
  useEffect(() => {
    if (!state.isActive) return;
    
    const saveInterval = setInterval(() => {
      localStorage.setItem('charactermancer_draft', JSON.stringify(state));
    }, 30000); // Auto-save every 30 seconds
    
    return () => clearInterval(saveInterval);
  }, [state]);
  
  // Load saved state on mount
  useEffect(() => {
    const savedState = localStorage.getItem('charactermancer_draft');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        // Don't auto-activate, just keep it ready
        dispatch({ type: ACTIONS.LOAD_SAVED_STATE, payload: { ...parsed, isActive: false } });
      } catch (error) {
        console.error('Failed to load saved Charactermancer state:', error);
      }
    }
  }, []);
  
  // Action creators
  const actions = {
    startCharactermancer: () => {
      dispatch({ type: ACTIONS.START_CHARACTERMANCER });
    },
    
    closeCharactermancer: () => {
      dispatch({ type: ACTIONS.CLOSE_CHARACTERMANCER });
    },
    
    setStep: (stepNumber) => {
      dispatch({ type: ACTIONS.SET_STEP, payload: stepNumber });
    },
    
    completeStep: (stepNumber) => {
      dispatch({ type: ACTIONS.COMPLETE_STEP, payload: stepNumber });
    },
    
    updateStepData: (step, data) => {
      dispatch({ type: ACTIONS.UPDATE_STEP_DATA, payload: { step, data } });
    },
    
    saveState: () => {
      dispatch({ type: ACTIONS.SAVE_STATE });
    },
    
    loadSavedState: () => {
      const savedState = localStorage.getItem('charactermancer_draft');
      if (savedState) {
        try {
          const parsed = JSON.parse(savedState);
          dispatch({ type: ACTIONS.LOAD_SAVED_STATE, payload: parsed });
        } catch (error) {
          console.error('Failed to load saved state:', error);
        }
      }
    },
    
    resetState: () => {
      localStorage.removeItem('charactermancer_draft');
      dispatch({ type: ACTIONS.RESET_STATE });
    },
    
    // Navigate to next step
    nextStep: () => {
      const nextStep = Math.min(state.currentStep + 1, 8);
      dispatch({ type: ACTIONS.SET_STEP, payload: nextStep });
    },
    
    // Navigate to previous step
    previousStep: () => {
      const prevStep = Math.max(state.currentStep - 1, 1);
      dispatch({ type: ACTIONS.SET_STEP, payload: prevStep });
    },
    
    // Set validation warning
    setValidationWarning: (message, step) => {
      dispatch({
        type: ACTIONS.SET_VALIDATION_WARNING,
        payload: { message, step }
      });
    },
    
    // Clear validation warning
    clearValidationWarning: () => {
      dispatch({ type: ACTIONS.CLEAR_VALIDATION_WARNING });
    },
    
    // Update sourcebook filters
    updateSourcebookFilters: (filters) => {
      dispatch({ type: ACTIONS.UPDATE_SOURCEBOOK_FILTERS, payload: filters });
    }
  };
  
  const value = {
    state,
    actions
  };
  
  return (
    <CharactermancerContext.Provider value={value}>
      {children}
    </CharactermancerContext.Provider>
  );
}