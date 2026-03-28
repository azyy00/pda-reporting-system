import React, { useEffect, useState } from 'react';
import {
    CircleMarker,
    MapContainer,
    Polyline,
    TileLayer,
    Tooltip,
    useMap,
    useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './styles/ReportLocationPicker.css';
import {
    formatCoordinatePair,
    initializeGraphData,
    parseCoordinatePair,
} from '../utils/algorithms.js';

const DEFAULT_CENTER = [13.699314763902745, 123.48868054239962];

const buildGraphSegments = (network, nodeCoordinates) => {
    const seen = new Set();
    const segments = [];

    Object.entries(network || {}).forEach(([from, neighbors]) => {
        Object.keys(neighbors || {}).forEach((to) => {
            const key = [from, to].sort().join('::');
            if (seen.has(key) || !nodeCoordinates[from] || !nodeCoordinates[to]) {
                return;
            }

            seen.add(key);
            segments.push([nodeCoordinates[from], nodeCoordinates[to]]);
        });
    });

    return segments;
};

const FitToSelection = ({ selectedPosition }) => {
    const map = useMap();

    useEffect(() => {
        if (selectedPosition) {
            map.setView([selectedPosition.lat, selectedPosition.lng], 18, { animate: true });
        }
    }, [map, selectedPosition]);

    return null;
};

const ClickToSelect = ({ selectedPosition, onSelect }) => {
    useMapEvents({
        click(event) {
            onSelect(event.latlng);
        },
    });

    if (!selectedPosition) {
        return null;
    }

    return (
        <CircleMarker
            center={[selectedPosition.lat, selectedPosition.lng]}
            radius={9}
            pathOptions={{
                color: '#b42318',
                fillColor: '#f04438',
                fillOpacity: 0.95,
                weight: 2,
            }}
        >
            <Tooltip direction="top" offset={[0, -6]} permanent>
                Incident point
            </Tooltip>
        </CircleMarker>
    );
};

const ReportLocationPicker = ({ value, onChange, onClose }) => {
    const [segments, setSegments] = useState([]);
    const [draftPosition, setDraftPosition] = useState(() => {
        const parsed = parseCoordinatePair(value);
        return parsed ? { lat: parsed[0], lng: parsed[1] } : null;
    });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const parsed = parseCoordinatePair(value);
        setDraftPosition(parsed ? { lat: parsed[0], lng: parsed[1] } : null);
    }, [value]);

    useEffect(() => {
        let isMounted = true;

        const loadGraph = async () => {
            try {
                const data = await initializeGraphData();
                if (!isMounted) {
                    return;
                }

                setSegments(buildGraphSegments(data.graph, data.coordinates));
                setError(null);
            } catch (loadError) {
                if (!isMounted) {
                    return;
                }

                console.error('Failed to load report picker graph:', loadError);
                setError('Unable to load the map network right now.');
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadGraph();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleConfirm = () => {
        if (!draftPosition) {
            return;
        }

        onChange(formatCoordinatePair(draftPosition.lat, draftPosition.lng));
        onClose();
    };

    return (
        <div className="rlp-overlay" role="dialog" aria-modal="true" aria-label="Pick report location">
            <div className="rlp-panel shadow-lg">
                <div className="rlp-header">
                    <div>
                        <h3 className="rlp-title">Pick Incident Location</h3>
                        <p className="rlp-subtitle">Click the exact report point on the map to save the incident coordinates.</p>
                    </div>
                    <button type="button" className="rlp-close" onClick={onClose} aria-label="Close location picker">
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <div className="rlp-toolbar">
                    <div className="rlp-coordinate-readout">
                        {draftPosition
                            ? formatCoordinatePair(draftPosition.lat, draftPosition.lng)
                            : 'No point selected yet'}
                    </div>
                    <div className="rlp-hint">
                        Blue lines show the routing network. Red marks the incident point.
                    </div>
                </div>

                <div className="rlp-map-shell">
                    {isLoading && (
                        <div className="rlp-state">
                            <div className="spinner-border text-primary mb-2" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <div>Loading map network...</div>
                        </div>
                    )}

                    {error && !isLoading && (
                        <div className="rlp-state rlp-state-error">
                            <i className="bi bi-exclamation-triangle-fill me-2"></i>
                            {error}
                        </div>
                    )}

                    {!isLoading && !error && (
                        <MapContainer
                            center={draftPosition ? [draftPosition.lat, draftPosition.lng] : DEFAULT_CENTER}
                            zoom={17}
                            className="rlp-map"
                        >
                            <TileLayer
                                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution="&copy; OpenStreetMap contributors"
                            />

                            {segments.map((segment, index) => (
                                <Polyline
                                    key={`${segment[0].join(',')}-${segment[1].join(',')}-${index}`}
                                    positions={segment}
                                    pathOptions={{
                                        color: '#1d4ed8',
                                        weight: 2,
                                        opacity: 0.4,
                                    }}
                                />
                            ))}

                            <FitToSelection selectedPosition={draftPosition} />
                            <ClickToSelect selectedPosition={draftPosition} onSelect={setDraftPosition} />
                        </MapContainer>
                    )}
                </div>

                <div className="rlp-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleConfirm}
                        disabled={!draftPosition}
                    >
                        Use Selected Location
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ReportLocationPicker;
