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
import { graph, coordinates, calculateDistance, dijkstra, findNearestNode } from '../utils/algorithms.js';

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

    // Set default starting coordinates (PDA Office)
    const startingPoint = [13.699314763902745, 123.48868054239962];

    const drawPath = (path) => {
      // Clear existing path and markers
      if (pathLayerRef.current) {
        mapRef.current.removeLayer(pathLayerRef.current);
      }
      if (markersLayerRef.current) {
        mapRef.current.removeLayer(markersLayerRef.current);
      }
      
      // Create layers
      pathLayerRef.current = L.layerGroup().addTo(mapRef.current);
      markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
      
      // Draw path segments
      for (let i = 0; i < path.length - 1; i++) {
        const [lat1, lng1] = coordinates[path[i]];
        const [lat2, lng2] = coordinates[path[i + 1]];

        // Draw path segment with solid red line
        L.polyline([[lat1, lng1], [lat2, lng2]], {
          color: '#FF0000',
          weight: 4,
          opacity: 0.8,
          smoothFactor: 1
        }).addTo(pathLayerRef.current);

        // Add node markers
        L.circle([lat1, lng1], {
          color: '#FF0000',
          fillColor: '#FF0000',
          fillOpacity: 0.7,
          radius: 5
        }).addTo(markersLayerRef.current);
      }

      // Add final node marker
      if (path.length > 0) {
        const [lastLat, lastLng] = coordinates[path[path.length - 1]];
        L.circle([lastLat, lastLng], {
          color: '#FF0000',
          fillColor: '#FF0000',
          fillOpacity: 0.7,
          radius: 5
        }).addTo(markersLayerRef.current);
      }
    };

    const Icons = (iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
        const marker = L.marker([lat, lng], {
            icon: L.divIcon({
                className: 'icon-with-label',
                html: `<div style="display: flex; align-items: center;">
                         <img src="${iconUrl}" style="width: ${iconSize[0]}px; height: ${iconSize[1]}px; margin-right: 5px;" />
                         <span style="color: ${textColor};">${text}</span>
                       </div>`,
                iconSize: [iconSize[0] + 50, iconSize[1]],
                iconAnchor: [iconAnchor[0] + 25, iconAnchor[1]]
            })
        }).addTo(mapRef.current);

        // Add a simple popup without edit/delete buttons
        marker.bindPopup(`
            <div class="establishment-popup">
                <h3>${text}</h3>
                <div class="info-row">
                    <i class="bi bi-geo-alt"></i>
                    <span>${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
                </div>
            </div>
        `);

        return marker;
    };

    const fetchAndDisplayEstablishments = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/locations');
            if (response.ok) {
                const locations = await response.json();
                
                // Create markers for each location
                Object.entries(locations).forEach(([name, data]) => {
                    const { lat, lng, type } = data;
                    const iconMap = {
                        food: Foods,
                        market: Market,
                        school: School,
                        shop: Shop
                    };

                    Icons(
                        iconMap[type] || Foods,
                        [20, 20],
                        [15, 30],
                        lat,
                        lng,
                        name,
                        '#333'
                    );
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
                                autoPanPadding: [10, 10]
                            });
                        }

                        // Use the imported functions
                        const startNode = 'A1';
                        const endNode = findNearestNode(lat, lng);
                        const pathInfo = dijkstra(graph, startNode, endNode);
                        drawPath(pathInfo.path);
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