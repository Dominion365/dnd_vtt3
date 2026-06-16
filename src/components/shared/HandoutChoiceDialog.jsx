import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { useGame } from '../../context/GameContext';
import networkManager from '../../systems/NetworkManager';
import './HandoutChoiceDialog.css';

const MAX_HANDOUT_BYTES = 8 * 1024 * 1024; // 8MB data URL ceiling

const HandoutChoiceDialog = () => {
    const { state, dispatch } = useGame();
    const pending = state.pendingImageDrop;
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    if (!pending) return null;

    const connected = !!state.networkState?.connected;
    const role = state.networkState?.role;
    const isGM = !connected || role === 'gamemaster';
    const canUpload = connected && role === 'gamemaster';

    const close = () => {
        setError(null);
        setBusy(false);
        dispatch({ type: 'CLEAR_PENDING_IMAGE_DROP' });
    };

    const handleLoadAsMap = () => {
        const payload = pending.mapPath || pending.dataUrl;
        if (payload) dispatch({ type: 'SET_MAP', payload });
        close();
    };

    const handleUploadAndLoadForEveryone = async () => {
        if (!pending.dataUrl) { close(); return; }
        setBusy(true);
        setError(null);
        try {
            const result = await networkManager.uploadMap(
                pending.name || 'dropped-map.png',
                pending.dataUrl
            );
            if (!result || !result.url) {
                throw new Error('Server did not return a URL');
            }
            // Use the shareable URL everywhere (GM view + scene broadcasts).
            dispatch({ type: 'SET_MAP', payload: result.url });
            close();
        } catch (err) {
            console.error('[HandoutChoiceDialog] upload failed:', err);
            setError(err.message || 'Upload failed');
            setBusy(false);
        }
    };

    const handleShowToPlayers = () => {
        if (!pending.dataUrl) { close(); return; }
        if (pending.dataUrl.length > MAX_HANDOUT_BYTES) {
            const mb = (pending.dataUrl.length / (1024 * 1024)).toFixed(1);
            if (!window.confirm(
                `This image is ~${mb}MB as a data URL and may be slow to broadcast. Send anyway?`
            )) { return; }
        }

        const imageId = `handout-${Date.now()}`;
        const name = pending.name || null;
        if (connected) {
            networkManager.send({
                type: 'SHOW_IMAGE_TO_PLAYERS',
                payload: { imageId, imageUrl: pending.dataUrl, name }
            });
        }
        // Show it locally immediately so the GM sees it without waiting for
        // the server echo. Offline this is the only path.
        dispatch({
            type: 'SHOW_SHARED_IMAGE',
            payload: {
                url: pending.dataUrl,
                id: imageId,
                fullscreen: true,
                shared: connected,
                name
            }
        });
        close();
    };

    const onBackdropClick = (e) => {
        if (e.target === e.currentTarget) close();
    };

    return ReactDOM.createPortal(
        <div className="handout-choice-backdrop" onClick={onBackdropClick}>
            <div className="handout-choice-dialog" role="dialog" aria-modal="true">
                <div className="handout-choice-preview">
                    <img src={pending.dataUrl} alt={pending.name || 'dropped'} />
                </div>
                <div className="handout-choice-title">{pending.name || 'Dropped image'}</div>
                <div className="handout-choice-body">
                    What should happen with this image?
                </div>
                <div className="handout-choice-actions">
                    <button
                        className="handout-choice-btn primary"
                        onClick={handleLoadAsMap}
                        disabled={busy}
                    >
                        Load as battlemap (local only)
                    </button>
                    {canUpload && (
                        <button
                            className="handout-choice-btn upload"
                            onClick={handleUploadAndLoadForEveryone}
                            disabled={busy}
                            title="Uploads to server under /assets/uploads/ — players can load directly."
                        >
                            {busy ? 'Uploading…' : 'Upload & load as map for everyone'}
                        </button>
                    )}
                    {isGM && (
                        <button
                            className="handout-choice-btn reveal"
                            onClick={handleShowToPlayers}
                            disabled={busy}
                        >
                            Show to players (fullscreen)
                        </button>
                    )}
                    <button
                        className="handout-choice-btn"
                        onClick={close}
                        disabled={busy}
                    >
                        Cancel
                    </button>
                </div>
                {error && (
                    <div className="handout-choice-error">{error}</div>
                )}
            </div>
        </div>,
        document.body
    );
};

export default HandoutChoiceDialog;
