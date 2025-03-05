import RoutingSystem from './ShortestPath';

async function testRouting() {
    const router = new RoutingSystem();
    
    // Test cases
    const testCases = [
        ['A1', 'B5'],
        ['C1', 'D4'],
        ['E1', 'F3'],
        ['G1', 'H1']
    ];

    for (const [start, end] of testCases) {
        console.log(`Finding route from ${start} to ${end}`);
        try {
            const path = await router.findShortestPath(start, end);
            console.log('Path found:', path);
            
            // If using Leaflet map, you can plot the path here
            if (window.drawPathOnMap) {
                window.drawPathOnMap(path, router.nodes);
            }
        } catch (error) {
            console.error(`Error finding path from ${start} to ${end}:`, error);
        }
    }
}

export { testRouting };
