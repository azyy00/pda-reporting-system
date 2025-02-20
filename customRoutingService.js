import express from 'express';
import cors from 'cors';
import { preprocessGraph, findShortestPath } from './routingAlgorithms.js'; // Corrected import path

const app = express();
const PORT = 5001; // Use a different port for the custom routing service

app.use(cors());
app.use(express.json());

// Preprocess the graph using Contraction Hierarchies
const graph = preprocessGraph();

// Route to handle routing requests
app.get('/route/v1/driving/:coordinates', (req, res) => {
    const coordinates = req.params.coordinates.split(';').map(coord => coord.split(',').map(Number));
    const [start, end] = coordinates;

    // Use Dijkstra's algorithm with Contraction Hierarchies to find the shortest path
    const route = findShortestPath(graph, start, end);

    if (route) {
        res.json({
            routes: [{
                geometry: {
                    coordinates: route,
                    type: 'LineString'
                },
                legs: [{
                    steps: [],
                    summary: '',
                    weight: 0,
                    duration: 0,
                    distance: 0
                }],
                weight_name: 'routability',
                weight: 0,
                duration: 0,
                distance: 0
            }],
            waypoints: coordinates.map(coord => ({
                location: coord,
                name: ''
            })),
            code: 'Ok'
        });
    } else {
        res.status(404).json({ message: 'Route not found' });
    }
});

app.listen(PORT, () => {
    console.log(`Custom routing service is running on http://localhost:${PORT}`);
});
