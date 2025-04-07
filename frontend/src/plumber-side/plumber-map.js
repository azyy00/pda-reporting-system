import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import './styles/Pmap.css';
import Foods from '../assets/Food.png'; // Import the image
import Market from '../assets/supermarket.png'; 
import School from '../assets/school.png'; 
import Shop from '../assets/shop.png'; 
import { graph, coordinates, calculateDistance, dijkstra, findNearestNode, initializeGraphData } from '../utils/algorithms.js';

// Define icons object
const iconMap = {
    'food': Foods,
    'market': Market,
    'school': School,
    'shop': Shop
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

const createPlumberPopupContent = (details) => {
    try {
        console.log('Report Details:', details); // Debug log to see what data we're receiving
        
        return `
            <div class="plumber-report-popup">
                <div class="plumber-popup-header">
                    <h5>Report Details</h5>
                </div>

                ${details.proof ? `
                    <div class="plumber-image-wrapper">
                        <img
                            src="${details.proof.startsWith('data:') ? details.proof : `data:image/jpeg;base64,${details.proof}`}"
                            alt="Report Image"
                            onerror="this.parentElement.style.display='none'"
                            style="max-width: 100%; height: auto;"
                        />
                    </div>
                ` : ''}

                <div class="plumber-popup-content">
                    <div class="plumber-status-row">
                        <span class="plumber-status-badge ${details.status === 'working' ? 'in-progress' : details.status}">
                            ${details.status === 'working' ? 'In Progress' : (details.status || 'N/A')}
                        </span>
                        <span class="plumber-date-text">
                            Date: ${details.date ? new Date(details.date).toLocaleDateString() : 'N/A'}
                        </span>
                    </div>

                    <div class="plumber-info-block">
                        <div class="mb-1">
                            <span class="plumber-field-label">Name:</span> 
                            <span class="fw-bold">${details.client_name || 'N/A'}</span>
                        </div>
                        <div class="small text-muted">
                            <span class="plumber-field-label">Contact:</span> 
                            ${details.contact_no || details['contact no.'] || 'N/A'}
                        </div>
                    </div>

                    <div class="plumber-info-block">
                        <div class="mb-1">
                            <span class="plumber-field-label">Address:</span> 
                            ${details.address || 'N/A'}
                        </div>
                        <div>
                            <span class="plumber-field-label">Service:</span> 
                            ${details['nature of service'] || details.service || 'N/A'}
                        </div>
                    </div>

                    <div class="plumber-description-block">
                        <span class="plumber-field-label">Details:</span> 
                        ${details.service_description || details.description || 'No details provided'}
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
    const navigate = useNavigate();
    const mapRef = useRef(null);
    const containerRef = useRef(null);
    const routingControlRef = useRef(null);
    const [pathInfo, setPathInfo] = useState({ distance: 0, nodes: [] });
    const [showPathInfo, setShowPathInfo] = useState(false);
    const pathLayerRef = useRef(null);
    const markersLayerRef = useRef(null);
    const [graphData, setGraphData] = useState({ graph: {}, coordinates: {} });
    const [isInitialized, setIsInitialized] = useState(false);

    // Set default starting coordinates (PDA Office)
    const startingPoint = [13.699314763902745, 123.48868054239962];

    const drawPath = (path, coordinates) => {
        // Clear existing path and markers
        if (pathLayerRef.current) {
            mapRef.current.removeLayer(pathLayerRef.current);
        }
        if (markersLayerRef.current) {
            mapRef.current.removeLayer(markersLayerRef.current);
        }
        
        // Create arrays to store new layers
        const newPathSegments = [];
        const newNodeMarkers = [];
        
        // Draw path segments
        for (let i = 0; i < path.length - 1; i++) {
            const node1 = path[i];
            const node2 = path[i + 1];
            
            if (!coordinates[node1] || !coordinates[node2]) {
                console.error('Missing coordinates for nodes:', { node1, node2 });
                continue;
            }
            
            const [lat1, lng1] = coordinates[node1];
            const [lat2, lng2] = coordinates[node2];
            
            console.log(`Drawing path segment from ${node1} (${lat1},${lng1}) to ${node2} (${lat2},${lng2})`);
            
            const pathSegment = L.polyline(
                [[lat1, lng1], [lat2, lng2]],
                { color: 'red', weight: 3 }
            ).addTo(mapRef.current);
            
            newPathSegments.push(pathSegment);
            
            // Add marker for each node
            const nodeMarker = L.circleMarker([lat1, lng1], {
                radius: 5,
                fillColor: '#ff0000',
                color: '#000',
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(mapRef.current);
            
            nodeMarker.bindTooltip(node1);
            newNodeMarkers.push(nodeMarker);
        }
        
        // Add marker for the last node
        const lastNode = path[path.length - 1];
        if (coordinates[lastNode]) {
            const [lastLat, lastLng] = coordinates[lastNode];
            const lastNodeMarker = L.circleMarker([lastLat, lastLng], {
                radius: 5,
                fillColor: '#ff0000',
                color: '#000',
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(mapRef.current);
            lastNodeMarker.bindTooltip(lastNode);
            newNodeMarkers.push(lastNodeMarker);
        }
        
        // Update state with new layers
        pathLayerRef.current = L.layerGroup(newPathSegments);
        markersLayerRef.current = newNodeMarkers;
    };

    const fetchAndDisplayEstablishments = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/locations');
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
    };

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
                setGraphData(data);
                setIsInitialized(true);

                if (!mapRef.current && containerRef.current) {
                    const [lat, lng] = locationState.state?.location ? 
                        locationState.state.location.split(',').map(num => parseFloat(num.trim())) : 
                        startingPoint;

                    // Initialize map first
                    mapRef.current = L.map(containerRef.current, {
                        zoomControl: false,
                        dragging: true,
                        tap: true,
                        touchZoom: true
                    }).setView([lat, lng], 17);

                    // Add zoom control
                    L.control.zoom({
                        position: 'bottomright'
                    }).addTo(mapRef.current);

                    // Add tile layer
                    L.tileLayer('https://tile.openstreetmap.bzh/ca/{z}/{x}/{y}.png', {
                        maxZoom: 20,
                        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    }).addTo(mapRef.current);

                    // Add establishments to the map
                    await fetchAndDisplayEstablishments();

                    // Add PDA Office marker first
                    L.marker(startingPoint, {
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
                        if (locationState.state.reportDetails) {
                            const details = locationState.state.reportDetails;
                            const popupContent = createPlumberPopupContent(details);

                            workMarker.bindPopup(popupContent, {
                                maxWidth: 300,
                                className: 'pr-popup-container',
                                closeButton: true,
                                autoPan: true,
                                autoPanPadding: [50, 50]
                            });

                            // Automatically open the popup after a short delay
                            setTimeout(() => {
                                workMarker.openPopup();
                                // Center the map on the marker with some offset for the popup
                                mapRef.current.setView(
                                    [lat + 0.0005, lng], // Small offset to account for popup
                                    18 // Closer zoom level for better detail
                                );
                            }, 500);
                        }

                        // Calculate path using Dijkstra's algorithm
                        const startNode = 'A1';
                        const endNode = findNearestNode(lat, lng, data.coordinates);
                        
                        if (!endNode) {
                            console.error('Could not find nearest node to report location');
                            return;
                        }
                        
                        console.log('Path calculation:', { startNode, endNode });
                        
                        const { path, distance } = dijkstra(data.graph, startNode, endNode);
                        console.log('Calculated path:', path);
                        console.log('Path distance:', distance);
                        
                        if (path.length > 0) {
                            // Draw the path
                            drawPath(path, data.coordinates);
                            
                            // Update path information
                            setPathInfo({
                                distance: distance.toFixed(2),
                                nodes: path
                            });
                            
                            // Fit bounds to include the entire path
                            const pathCoordinates = path
                                .map(node => data.coordinates[node])
                                .filter(coords => coords); // Filter out any undefined coordinates
                            
                            if (pathCoordinates.length > 0) {
                                const bounds = L.latLngBounds(pathCoordinates);
                                mapRef.current.fitBounds(bounds, { padding: [50, 50] });
                            }
                        } else {
                            console.error('No valid path found');
                            setPathInfo({
                                distance: '0',
                                nodes: []
                            });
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
            } catch (error) {
                console.error('Map initialization error:', error);
                setError(error.message);
                setIsLoading(false);
            }
        };

        initializeMap();

        // Cleanup function
        return () => {
            if (mapRef.current) {
                if (routingControlRef.current) {
                    try {
                        mapRef.current.removeControl(routingControlRef.current);
                        routingControlRef.current = null;
                    } catch (error) {
                        console.error('Error removing routing control:', error);
                    }
                }
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [locationState.state]);

    const PathInfoOverlay = () => (
      <div
        className={`position-fixed ${showPathInfo ? 'bottom-0' : 'translate-y-full'}`}
        style={{
          left: 0,
          right: 0,
          background: 'white',
          borderTopLeftRadius: '15px',
          borderTopRightRadius: '15px',
          boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
          transition: 'transform 0.3s ease-in-out',
          transform: showPathInfo ? 'translateY(0)' : 'translateY(100%)',
          zIndex: 1000,
          maxHeight: '40vh',
          overflowY: 'auto'
        }}
      >
        {/* Path info content */}
        <div className="p-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="mb-0">Route Details</h6>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowPathInfo(false)}>
              <i className="bi bi-x"></i>
            </button>
          </div>
          <div className="mb-2">
            <strong>Distance:</strong> {pathInfo.distance} km
          </div>
          <div className="path-nodes">
            {pathInfo.nodes.map((node, index) => (
              <div key={node} className="d-flex align-items-center mb-1">
                <i className="bi bi-circle-fill text-danger me-2" style={{ fontSize: '8px' }}></i>
                <span>Node {node}</span>
                {index < pathInfo.nodes.length - 1 && (
                  <i className="bi bi-arrow-down ms-2" style={{ fontSize: '12px' }}></i>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );

    return (
        <div className="map-app">
            <main className="main-content">
                <div className="map-view" ref={containerRef}></div>
                
                {pathInfo.distance > 0 && (
                  <>
                    <button
                      className="btn btn-danger rounded-circle position-fixed"
                      style={{
                        bottom: '80px',
                        right: '20px',
                        width: '50px',
                        height: '50px',
                        zIndex: 1001,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onClick={() => setShowPathInfo(!showPathInfo)}
                    >
                      <i className="bi bi-map"></i>
                    </button>
                    <PathInfoOverlay />
                  </>
                )}

                {isLoading && (
                    <div className="loading-overlay">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                )}

                <div className="action-panel">
                    <button 
                        className="btn-secondary"
                        onClick={() => navigate('/plumber/requests')}
                    >
                        <i className="bi bi-arrow-left"></i>
                        Back to Reports
                    </button>
                </div>
            </main>
        </div>
    );
};

export default PlumberMap;