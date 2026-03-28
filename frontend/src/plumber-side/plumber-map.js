import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './styles/Pmap.css';
import Foods from '../assets/Food.png'; // Import the image
import Market from '../assets/supermarket.png'; 
import School from '../assets/school.png'; 
import Shop from '../assets/shop.png'; 
import RCF from '../assets/fuelgas.png';
import { motion } from 'framer-motion';
import { getRouteToPoint, initializeGraphData, parseCoordinatePair } from '../utils/algorithms.js';
import { resolveMediaSource } from '../utils/media.js';
import { apiUrl } from '../utils/api.js';

// Define icons object
const iconMap = {
    'food': Foods,
    'market': Market,
    'school': School,
    'shop': Shop,
    'gas': RCF
};

// Add establishment style configurations
const establishmentStyles = {
    food: {
        iconSize: [15, 15],
        iconAnchor: [15, 30],
        textColor: '#CD5C08',
        fontSize: '12px',
        fontWeight: '200'
    },
    market: {
        iconSize: [15, 15],
        iconAnchor: [-6, 5],
        textColor: '#006633',
        fontSize: '12px',
        fontWeight: '200'
    },
    school: {
        iconSize: [15, 15],
        iconAnchor: [-6, 5],
        textColor: '#000000',
        fontSize: '12px',
        fontWeight: '200'
    },
    shop: {
        iconSize: [15, 15],
        iconAnchor: [-7, 10],
        textColor: '#006BFF',
        fontSize: '12px',
        fontWeight: '200'
    },
    gas: {
        iconSize: [15, 15],
        iconAnchor: [-7, 10],
        textColor: '#8B0000',
        fontSize: '12px',
        fontWeight: '200'
    }
};

// Create icon function from Map.js
const createIcon = (iconUrl, iconSize, iconAnchor, lat, lng, text, textColor = '#333') => {
    const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `
            <div class="icon-container">
                <img 
                    src="${iconUrl}" 
                    class="establishment-icon" 
                    alt="${text}"
                />
                <span class="icon-label" style="color: ${textColor};">${text}</span>
            </div>
        `,
        iconSize: [120, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
    });

    return L.marker([lat, lng], { icon });
};

const STARTING_POINT = [13.699314763902745, 123.48868054239962];

const formatDistanceLabel = (distanceKm) => {
    const value = Number(distanceKm);

    if (!Number.isFinite(value) || value <= 0) {
        return '--';
    }

    return `${value < 1 ? value.toFixed(2) : value.toFixed(1)} km`;
};

const estimateTravelMinutes = (distanceKm) => {
    const value = Number(distanceKm);

    if (!Number.isFinite(value) || value <= 0) {
        return 0;
    }

    return Math.max(1, Math.round((value / 5.5) * 60));
};

const formatEtaLabel = (minutes) => {
    const value = Number(minutes);

    if (!Number.isFinite(value) || value <= 0) {
        return '--';
    }

    return `${value} min`;
};

const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const createPlumberPopupContent = (details) => {
    try {
        console.log('Report Details:', details); // Debug log to see what data we're receiving
        const clientName = escapeHtml(details.client_name || 'Unknown');
        const address = escapeHtml(details.address || 'No address');
        const contact = escapeHtml(details.contact_no || details['contact no.'] || 'N/A');
        const service = escapeHtml(details['nature of service'] || details.service || 'N/A');
        const description = escapeHtml(details.service_description || details.description || 'No details provided');
        const rawStatus = String(details.status || 'pending');
        const statusClass = rawStatus === 'working'
            ? 'in-progress'
            : rawStatus.toLowerCase().replace(/\s+/g, '-');
        const statusLabel = rawStatus === 'working'
            ? 'In Progress'
            : rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
        const reportDate = details.date
            ? new Date(details.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            })
            : 'No date';
        const proofSource = resolveMediaSource(details.proof);
        const proofMarkup = details.proof
            ? `
                <div class="plumber-image-wrapper">
                    <img
                        src="${proofSource}"
                        alt="Report"
                        onerror="this.parentElement.style.display='none'"
                    />
                </div>
            `
            : '';
        
        return `
            <div class="plumber-report-popup">
                <div class="plumber-popup-topline">
                    <span class="plumber-popup-kicker">Incident report</span>
                    <span class="plumber-status-badge ${statusClass}">
                        ${statusLabel}
                    </span>
                </div>
                <div class="plumber-popup-heading">
                    <div>
                        <h5>${clientName}</h5>
                        <p>${address}</p>
                    </div>
                    <span class="plumber-date-text">${reportDate}</span>
                </div>

                ${proofMarkup}

                <div class="plumber-popup-content">
                    <div class="plumber-popup-facts">
                        <div class="plumber-popup-fact">
                            <span>Contact</span>
                            <strong>${contact}</strong>
                        </div>
                        <div class="plumber-popup-fact">
                            <span>Service</span>
                            <strong>${service}</strong>
                        </div>
                    </div>

                    <div class="plumber-description-block">
                        <span class="plumber-field-label">Description</span>
                        <p>${description}</p>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Error creating popup content:', error);
        return `
            <div class="plumber-report-popup">
                <div class="plumber-popup-header">
                    <h5>Error Loading Report</h5>
                </div>
                <div class="plumber-popup-content">
                    <div class="plumber-info-block">
                        <p>There was an error loading the report details. Please try again later.</p>
                    </div>
                </div>
            </div>
        `;
    }
};

const PlumberMap = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const locationState = useLocation();
    const mapRef = useRef(null);
    const containerRef = useRef(null);
    const [pathInfo, setPathInfo] = useState({
        distance: 0,
        networkDistance: 0,
        approachDistance: 0,
        etaMinutes: 0,
        nodes: []
    });
    const pathLayerRef = useRef(null);
    const markersLayerRef = useRef(null);
    const routeBoundsRef = useRef(null);
    const routeDistanceKm = Number.parseFloat(pathInfo.distance) || 0;
    const routeRoadDistanceKm = Number.parseFloat(pathInfo.networkDistance) || 0;
    const routeApproachDistanceKm = Number.parseFloat(pathInfo.approachDistance) || 0;
    const etaMinutes = Number.parseInt(pathInfo.etaMinutes, 10) || estimateTravelMinutes(routeDistanceKm);
    const routeReady = routeDistanceKm > 0 && pathInfo.nodes.length > 0;

    const clearRouteLayers = useCallback(() => {
        if (!mapRef.current) {
            return;
        }

        if (pathLayerRef.current) {
            mapRef.current.removeLayer(pathLayerRef.current);
            pathLayerRef.current = null;
        }
        if (markersLayerRef.current) {
            mapRef.current.removeLayer(markersLayerRef.current);
            markersLayerRef.current = null;
        }
    }, []);

    const drawRoute = useCallback((route, nodeCoordinates) => {
        if (!mapRef.current) {
            return;
        }

        clearRouteLayers();

        const segmentLayers = [];
        const markerLayers = [];
        const hasApproachSegment = Number.isFinite(route.approachDistance) && route.approachDistance > 0.001;
        const roadCoordinates = hasApproachSegment
            ? route.pathCoordinates.slice(0, -1)
            : route.pathCoordinates;
        const incidentPoint = route.pathCoordinates[route.pathCoordinates.length - 1];

        if (roadCoordinates.length > 1) {
            segmentLayers.push(
                L.polyline(roadCoordinates, {
                    color: '#1d4ed8',
                    weight: 14,
                    opacity: 0.16,
                    lineCap: 'round',
                    lineJoin: 'round',
                }),
                L.polyline(roadCoordinates, {
                    color: '#f59e0b',
                    weight: 8,
                    opacity: 0.96,
                    lineCap: 'round',
                    lineJoin: 'round',
                }),
                L.polyline(roadCoordinates, {
                    color: '#fff7ed',
                    weight: 3,
                    opacity: 0.92,
                    lineCap: 'round',
                    lineJoin: 'round',
                })
            );
        }

        if (hasApproachSegment && route.snappedPoint && incidentPoint) {
            segmentLayers.push(
                L.polyline([route.snappedPoint, incidentPoint], {
                    color: '#ef4444',
                    weight: 4,
                    opacity: 0.92,
                    dashArray: '7 7',
                    lineCap: 'round',
                })
            );
        }

        route.path
            .filter((nodeId) => nodeCoordinates[nodeId])
            .forEach((nodeId) => {
                const [lat, lng] = nodeCoordinates[nodeId];
                const nodeMarker = L.circleMarker([lat, lng], {
                    radius: 4,
                    fillColor: '#1d4ed8',
                    color: '#ffffff',
                    weight: 1.5,
                    opacity: 1,
                    fillOpacity: 0.95,
                });

                nodeMarker.bindTooltip(nodeId);
                markerLayers.push(nodeMarker);
            });

        if (route.snappedPoint) {
            const [snappedLat, snappedLng] = route.snappedPoint;
            const snappedMarker = L.circleMarker([snappedLat, snappedLng], {
                radius: 6,
                fillColor: '#f59e0b',
                color: '#7c2d12',
                weight: 1,
                opacity: 1,
                fillOpacity: 0.9,
            });

            snappedMarker.bindTooltip('Road snap point');
            markerLayers.push(snappedMarker);
        }

        pathLayerRef.current = L.layerGroup(segmentLayers).addTo(mapRef.current);
        markersLayerRef.current = L.layerGroup(markerLayers).addTo(mapRef.current);
        routeBoundsRef.current = route.pathCoordinates.length > 1
            ? L.latLngBounds(route.pathCoordinates)
            : null;
    }, [clearRouteLayers]);

    const fetchAndDisplayEstablishments = useCallback(async () => {
        try {
            const response = await fetch(apiUrl('/api/locations'));
            if (response.ok) {
                const locations = await response.json();
                
                // Create markers for each location using the new createIcon function
                Object.entries(locations).forEach(([name, data]) => {
                    const { lat, lng, type } = data;
                    const iconUrl = iconMap[type] || Foods;
                    const style = establishmentStyles[type] || establishmentStyles.food;
                    
                    const marker = createIcon(
                        iconUrl,
                        style.iconSize || [20, 20],
                        style.iconAnchor || [15, 30],
                        lat,
                        lng,
                        name,
                        style.textColor || '#333'
                    );

                    marker.addTo(mapRef.current);
                    
                    // Add popup
                    marker.bindPopup(`
                        <div class="establishment-popup">
                            <h3>${name}</h3>
                            <div class="info-row">
                                <i class="bi bi-geo-alt"></i>
                                <span>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
                            </div>
                        </div>
                    `);
                });
            }
        } catch (error) {
            console.error('Error fetching establishments:', error);
        }
    }, []);

    // Add the text marker function
    const addTextMarker = (lat, lng, text, rotation = 0, fontSize = '16px', color = 'black', backgroundColor = 'transparent', padding = '5px', borderRadius = '0px') => {
      L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'text-marker',
          html: `
            <div style="
              font-size: ${fontSize};
              font-weight: bold;
              color: ${color};
              background-color: ${backgroundColor};
              padding: ${padding};
              border-radius: ${borderRadius};
              transform: rotate(${rotation}deg);
              white-space: nowrap;
            ">
              ${text}
            </div>
          `,
          iconSize: [100, 30],
        }),
      }).addTo(mapRef.current);
    };

    useEffect(() => {
        const initializeMap = async () => {
            try {
                // Initialize graph data first
                const data = await initializeGraphData();
                if (!data || !data.coordinates || !data.graph) {
                    throw new Error('Failed to initialize graph data - invalid data structure');
                }
                console.log('Graph data initialized:', data);

                if (!mapRef.current && containerRef.current) {
                    const [lat, lng] = parseCoordinatePair(locationState.state?.location) || STARTING_POINT;

                    // Initialize map first
                    mapRef.current = L.map(containerRef.current, {
                        zoomControl: false,
                        dragging: true,
                        tap: true,
                        touchZoom: true
                    }).setView([lat, lng], 17);

                    // Add tile layer
                    L.tileLayer('https://tile.openstreetmap.bzh/ca/{z}/{x}/{y}.png', {
                        maxZoom: 20,
                        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    }).addTo(mapRef.current);

                    // Add establishments to the map
                    await fetchAndDisplayEstablishments();

                    // Add PDA Office marker first
                    L.marker(STARTING_POINT, {
                        icon: L.divIcon({
                            className: 'starting-marker',
                            html: '<div class="starting-dot"></div>',
                            iconSize: [20, 20]
                        })
                    })
                    .addTo(mapRef.current)
                    .bindPopup('PDA Office');

                    // Only add routing and destination marker if we have location
                    if (locationState.state?.location) {
                        // Add destination marker
                        const workMarker = L.marker([lat, lng], {
                            icon: L.divIcon({
                                className: 'pulsing-marker',
                                html: '<div class="marker-dot"></div>',
                                iconSize: [20, 20]
                            })
                        }).addTo(mapRef.current);

                        // Add popup if we have report details
                        const route = getRouteToPoint({
                            network: data.graph,
                            nodeCoordinates: data.coordinates,
                            startLat: STARTING_POINT[0],
                            startLng: STARTING_POINT[1],
                            endLat: lat,
                            endLng: lng,
                        });

                        console.log('Calculated route:', route);

                        if (route.path.length > 0 && Number.isFinite(route.distance)) {
                            drawRoute(route, data.coordinates);
                            const estimatedMinutes = estimateTravelMinutes(route.distance);
                            
                            setPathInfo({
                                distance: route.distance,
                                networkDistance: route.networkDistance,
                                approachDistance: route.approachDistance,
                                etaMinutes: estimatedMinutes,
                                nodes: route.displayNodes
                            });

                            if (locationState.state.reportDetails) {
                                const details = locationState.state.reportDetails;
                                const popupContent = createPlumberPopupContent(details);

                                workMarker.bindPopup(popupContent, {
                                    maxWidth: 248,
                                    className: 'pr-popup-container',
                                    closeButton: true,
                                    autoPan: true,
                                    autoPanPadding: [50, 50]
                                });
                            }
                            
                            const pathCoordinates = [STARTING_POINT, ...route.pathCoordinates].filter(Boolean);
                            
                            if (pathCoordinates.length > 1) {
                                const bounds = L.latLngBounds(pathCoordinates);
                                mapRef.current.fitBounds(bounds, {
                                    paddingTopLeft: [24, 140],
                                    paddingBottomRight: [24, 88]
                                });
                            }
                        } else {
                            console.error('No valid path found');
                            clearRouteLayers();
                            setPathInfo({
                                distance: 0,
                                networkDistance: 0,
                                approachDistance: 0,
                                etaMinutes: 0,
                                nodes: []
                            });

                            if (locationState.state.reportDetails) {
                                const details = locationState.state.reportDetails;
                                const popupContent = createPlumberPopupContent(details);

                                workMarker.bindPopup(popupContent, {
                                    maxWidth: 248,
                                    className: 'pr-popup-container',
                                    closeButton: true,
                                    autoPan: true,
                                    autoPanPadding: [50, 50]
                                });
                            }
                        }
                    }

                    // Add text markers after map initialization
                    addTextMarker(13.6989, 123.4856, 'Belen', -5, '13px', '#9F8383');
                    addTextMarker(13.6994, 123.4876, 'Belen', -20, '13px', '#9F8383');
                    addTextMarker(13.6990, 123.4819, 'Belen', 16, '13px', '#9F8383');
                    addTextMarker(13.6995, 123.4882, 'Burgos', -98, '10px', '#9F8383');
                    addTextMarker(13.6985, 123.4882, 'Burgos', -90, '10px', '#9F8383');
                    addTextMarker(13.6974, 123.4848, 'Panday', -8, '13px', '#9F8383');
                    addTextMarker(13.6978, 123.4875, 'Panday', -2, '13px', '#9F8383');
                    addTextMarker(13.6978892611838, 123.49112321655518, 'Panday', -2, '12px', '#9F8383');
                    addTextMarker(13.6966, 123.4848, 'San Juan Bautista(Pob)', -10, '10px', '#9F8383');
                    addTextMarker(13.69689, 123.4877, 'San Juan Bautista (Pob)', -1, '10px', '#9F8383');
                    addTextMarker(13.6969, 123.4898, 'San Juan Evangelista (Pob)', -1, '10px', '#9F8383');
                    addTextMarker(13.6949, 123.4837, 'Mabini', -100, '13px', '#9F8383');
                    addTextMarker(13.6993, 123.4896, 'La purisima', -6, '10px', '#9F8383');
                    addTextMarker(13.6995, 123.4910, 'La purisima', -6, '10px', '#9F8383');
                    addTextMarker(13.6997, 123.4928, 'La purisima', -6, '10px', '#9F8383');
                    addTextMarker(13.69875, 123.4907, 'San Isidro', -1, '12px', '#9F8383');
                    addTextMarker(13.6988, 13.6935, 'San Isidro', -1, '12px', '#9F8383');
                }

                setIsLoading(false);
                setError(null);
            } catch (error) {
                console.error('Map initialization error:', error);
                setError(error.message);
                setIsLoading(false);
            }
        };

        initializeMap();

        // Cleanup function
        return () => {
            clearRouteLayers();
            if (mapRef.current) {
                mapRef.current.off();
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [clearRouteLayers, drawRoute, fetchAndDisplayEstablishments, locationState.state]);

    return (
        <div className="map-app plumber-route-screen">
            <main className="main-content">
                <div className="map-view" ref={containerRef}></div>

                <motion.section
                    className="plumber-map-topbar"
                    initial={{ opacity: 0, y: -18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38 }}
                >
                    <div className="plumber-map-shortcuts">
                        <div className="plumber-map-shortcut-card">
                            <span>Shortest road</span>
                            <strong>{formatDistanceLabel(routeRoadDistanceKm || routeDistanceKm)}</strong>
                        </div>
                        <div className="plumber-map-shortcut-card">
                            <span>ETA</span>
                            <strong>{formatEtaLabel(etaMinutes)}</strong>
                        </div>
                    </div>
                    <div className="plumber-map-algorithm-note">
                        <i className="bi bi-diagram-3"></i>
                        <div>
                            <strong>Dijkstra shortest path</strong>
                            <span>
                                {routeReady
                                    ? `Bright route line shows the least-distance connected road path.${routeApproachDistanceKm > 0.001 ? ' Dashed red line marks the final exact incident offset.' : ''}`
                                    : 'Waiting for a valid route so the shortest connected path can be highlighted.'}
                            </span>
                        </div>
                    </div>
                </motion.section>

                {isLoading && (
                    <div className="loading-overlay">
                        <motion.div
                            className="plumber-map-loading-card"
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                        >
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <h3>Syncing route workspace</h3>
                            <p>Loading job details, nearby landmarks, and the incident route.</p>
                        </motion.div>
                    </div>
                )}

                {error && !isLoading && (
                    <div className="plumber-map-error" role="alert">
                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                        {error}
                    </div>
                )}
            </main>
        </div>
    );
};

export default PlumberMap;
