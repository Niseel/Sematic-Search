/**
 * Main Application Entry Point
 * Initializes the semantic search application
 */

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  // Create GraphQL client
  // Use port 3001 if running manually, or 3000 for Docker
  const backendPort = "3001"; // Change to '3000' if using Docker backend
  const graphQLClient = new GraphQLClient(
    `http://localhost:${backendPort}/graphql`
  );

  // Initialize search UI
  const searchUI = new SearchUI(graphQLClient);

  console.log("Semantic Search Application initialized");
  console.log("GraphQL endpoint: http://localhost:3001/graphql");
});
