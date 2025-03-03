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

const PlumberMap = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const locationState = useLocation();
    const navigate = useNavigate();
    const mapRef = useRef(null);
    const containerRef = useRef(null);
    const routingControlRef = useRef(null);

    // Set default starting coordinates (PDA Office)
    const startingPoint = [13.699314763902745, 123.48868054239962];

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
                            const Icons = (iconUrl, iconSize, iconAnchor, lat, lng, text = '', textColor = 'black') => {
                                const marker = L.marker([lat, lng], {
                                  icon: L.divIcon({
                                    className: 'icon-with-label',
                                    html: `<div style="display: flex; align-items: center;">
                                             <img src="${iconUrl}" style="width: ${iconSize[0]}px; height: ${iconSize[1]}px; margin-right: 5px;" />
                                             <span style="color: ${textColor};">${text}</span>
                                           </div>`,
                                    iconSize: [iconSize[0] + 50, iconSize[1]], // Adjust size as needed
                                    iconAnchor: [iconAnchor[0] + 25, iconAnchor[1]] // Adjust anchor as needed
                                  })
                                }).addTo(mapRef.current);
                      
                                return marker;
                              };
                      
                              Icons(Foods, [20, 20], [15, 30], 13.700180417677439, 123.48794953736363, 'Isang Cusina', '#CD5C08');
                              Icons(Foods, [20, 20], [15, 30], 13.698309, 123.489842, 'Jollibee', '#CD5C08');
                              Icons(Foods, [20, 20], [-20, 20], 13.6998,123.4901, 'Paborito', '#CD5C08');
                              Icons(Foods, [20, 20], [1, 10], 13.6967,123.4865, 'Macdo', '#CD5C08');
                              Icons(Foods, [20, 20], [2, 10], 13.6981, 123.4908, 'Graceland', '#CD5C08');
                              Icons(Shop, [30, 30], [-7, 10], 13.6968,123.4903, '101', '#006BFF');
                              Icons(Shop, [30, 30], [20, 10], 13.6981,123.4889, 'LCC', '#006BFF');
                              Icons(Market, [30, 30], [-6, 5], 13.69814519585813, 123.48964060036022);
                              Icons(School, [30, 30], [-6, 5], 13.69918264245446, 123.48871985313026);
                              Icons(School, [30, 30], [-2, 5], 13.6974,123.4823, 'Partido State University');
                              Icons(School, [30, 30], [ ], 13.6960,123.4871, 'Central School', 'black');
                            
                              // Function to add text at specific coordinates
                              const addTextMarker = (lat, lng, text, rotation = 0, fontSize = '16px', color = 'black', backgroundColor = 'transparent', padding = '5px', borderRadius = '0px') => {
                                L.marker([lat, lng], {
                                  icon: L.divIcon({
                                    className: 'text-marker', // Optional CSS class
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
                                    iconSize: [100, 30], // Adjust size as needed
                                  }),
                                }).addTo(mapRef.current);
                              };
                      
                              // Example: Add text at specific coordinates
                              addTextMarker( 13.6989,123.4856, 'Belen', -5, '13px', '#9F8383'); 
                              addTextMarker(13.6994,123.4876, 'Belen', -20, '13px', '#9F8383'); 
                              addTextMarker( 13.6990, 123.4819, 'Belen', 16, '13px', '#9F8383'); 
                              addTextMarker(13.6995,123.4882, 'Burgos', -98, '10px', '#9F8383'); 
                              addTextMarker(13.6985,123.4882, 'Burgos', -90, '10px', '#9F8383'); 
                              addTextMarker( 13.6974, 123.4848, 'Panday', -8, '13px', '#9F8383'); 
                              addTextMarker( 13.6978,123.4875, 'Panday', -2, '13px', '#9F8383'); 
                              addTextMarker( 13.6978892611838, 123.49112321655518, 'Panday', -2, '12px', '#9F8383'); 
                              addTextMarker(13.6966, 123.4848, 'San Juan Bautista(Pob)', -10, '10px', '#9F8383');
                              addTextMarker(13.69689,123.4877, 'San Juan Bautista (Pob)', -1, '10px', '#9F8383');
                              addTextMarker(13.6969,123.4898, 'San Juan Evangelista (Pob)', -1, '10px', '#9F8383');
                              addTextMarker( 13.6949, 123.4837, 'Mabini', -100, '13px', '#9F8383');
                              addTextMarker( 13.6993,123.4896, 'La purisima', -6, '10px', '#9F8383');
                              addTextMarker( 13.6995,123.4910, 'La purisima', -6, '10px', '#9F8383');
                              addTextMarker( 13.6997,123.4928, 'La purisima', -6, '10px', '#9F8383');
                              addTextMarker(13.69875,123.4907, 'San Isidro', -1, '12px', '#9F8383'); 
                              addTextMarker(13.6988, 123.4935, 'San Isidro', -1, '12px', '#9F8383'); 
                            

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
                            const popupContent = `
                                <div class="incident-popup">
                                    ${details.proof ? `
                                        <div class="popup-image-container">
                                            <img 
                                                src="${details.proof.startsWith('data:') ? 
                                                    details.proof : 
                                                    `data:image/jpeg;base64,${details.proof}`}" 
                                                alt="Report Image"
                                                class="popup-img"
                                                onerror="this.style.display='none';this.parentElement.innerHTML='<div class=\'no-image-fallback\'>No image available</div>'"
                                            />
                                        </div>
                                    ` : ''}
                                    
                                    <div class="popup-content">
                                        <div class="popup-info-grid">
                                            <div class="popup-info-row">
                                                <div class="popup-info-item">
                                                    <span class="info-label">Name:</span>
                                                    <span class="info-value">${details.client_name}</span>
                                                </div>
                                                <div class="popup-info-item">
                                                    <span class="info-label">Contact:</span>
                                                    <span class="info-value">${details.contact_no}</span>
                                                </div>
                                            </div>
                                            
                                            <div class="popup-info-row">
                                                <div class="popup-info-item">
                                                    <span class="info-label">Service:</span>
                                                    <span class="info-value">${details.service}</span>
                                                </div>
                                                <div class="popup-info-item">
                                                    <span class="info-label">Date:</span>
                                                    <span class="info-value">${new Date(details.date).toLocaleDateString()}</span>
                                                </div>
                                            </div>

                                            <div class="popup-info-full">
                                                <span class="info-label">Address:</span>
                                                <span class="info-value">${details.address}</span>
                                            </div>

                                            ${details.service_description ? `
                                                <div class="popup-info-full">
                                                    <span class="info-label">Description:</span>
                                                    <span class="info-value description">${details.service_description}</span>
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                            `;

                            workMarker.bindPopup(popupContent, {
                                maxWidth: 280,
                                className: 'mobile-popup',
                                closeButton: true,
                                autoPan: true,
                                autoPanPadding: [50, 50]
                            }).openPopup();
                        }

                        // Initialize routing control after markers
                        setTimeout(() => {
                            if (mapRef.current) {
                                routingControlRef.current = L.Routing.control({
                                    waypoints: [
                                        L.latLng(startingPoint[0], startingPoint[1]),
                                        L.latLng(lat, lng)
                                    ],
                                    routeWhileDragging: false,
                                    showAlternatives: true,
                                    lineOptions: {
                                        styles: [{ color: '#0d6efd', weight: 4 }]
                                    },
                                    createMarker: () => null,
                                });
                                routingControlRef.current.addTo(mapRef.current);
                            }
                        }, 100);
                    }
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

    return (
        <div className="map-app">
            <main className="main-content">
                <div className="map-view" ref={containerRef}></div>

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