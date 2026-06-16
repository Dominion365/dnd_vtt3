import React, { useState, useEffect } from 'react';
import AdventureInfoWindow from '../../Compendium/AdventureInfoWindow';
import './CompendiumView.css';

const AdventureView = ({ onPinWindow, pinnedWindows = [] }) => {
    const [adventures, setAdventures] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedAdventure, setSelectedAdventure] = useState(null);

    useEffect(() => {
        const loadAdventures = async () => {
            try {
                setLoading(true);
                // Load the specific calimshan adventure
                const response = await fetch('/assets/campaign/Calimshan_adventure/adventure.json');
                if (!response.ok) throw new Error('Could not fetch adventure data');
                const data = await response.json();
                setAdventures([data]); // Just one for now
            } catch (err) {
                console.error('Failed to load adventures:', err);
            } finally {
                setLoading(false);
            }
        };
        loadAdventures();
    }, []);

    const handleAdventureClick = (adv) => {
        setSelectedAdventure(adv);
    };

    if (loading) {
        return (
            <div className="compendium-view">
                <div className="compendium-loading">
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
                        <div>Scouring the Archives...</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="compendium-view">
            <div className="compendium-item-list fablecraft-scrollbar">
                {adventures.length === 0 ? (
                    <div className="compendium-empty-state">No adventures found</div>
                ) : (
                    adventures.map((adv) => (
                        <div
                            key={adv.id}
                            className="compendium-item"
                            onClick={() => handleAdventureClick(adv)}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="compendium-item-header">
                                <div className="compendium-item-icon">
                                    <span style={{ fontSize: '24px' }}>🗺️</span>
                                </div>
                                <div className="compendium-item-info">
                                    <div className="compendium-item-name">{adv.name}</div>
                                    <div className="compendium-item-stats">
                                        {adv.overview?.setting}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Adventure Details Modal */}
            {selectedAdventure && !pinnedWindows.some(w => w.id === `adventure-${selectedAdventure.id}`) && (
                <AdventureInfoWindow
                    adventure={selectedAdventure}
                    onClose={() => setSelectedAdventure(null)}
                    onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedAdventure, 'adventure', isPinned)}
                />
            )}
        </div>
    );
};

export default AdventureView;
