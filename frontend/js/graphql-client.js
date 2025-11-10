/**
 * GraphQL Client for Semantic Search
 * Handles all GraphQL queries and mutations
 */

class GraphQLClient {
    constructor(endpoint = 'http://localhost:3000/graphql') {
        this.endpoint = endpoint;
    }

    /**
     * Execute a GraphQL query
     * @param {string} query - GraphQL query string
     * @param {object} variables - Query variables
     * @returns {Promise<object>} GraphQL response
     */
    async query(query, variables = {}) {
        try {
            const response = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    query,
                    variables,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            if (result.errors) {
                throw new Error(result.errors[0].message || 'GraphQL error');
            }

            return result.data;
        } catch (error) {
            console.error('GraphQL query error:', error);
            throw error;
        }
    }

    /**
     * Search products using semantic search
     * @param {string} query - Search query
     * @param {number} limit - Maximum number of results
     * @returns {Promise<Array>} Array of search results
     */
    async searchProducts(query, limit = 10) {
        const searchQuery = `
            query SearchProducts($query: String!, $limit: Int) {
                searchProducts(query: $query, limit: $limit) {
                    similarity
                    product {
                        id
                        name
                        description
                        category
                        price
                    }
                }
            }
        `;

        const data = await this.query(searchQuery, { query, limit });
        return data.searchProducts || [];
    }

    /**
     * Get products by category
     * @param {string} category - Product category
     * @param {number} limit - Maximum number of results
     * @returns {Promise<Array>} Array of products
     */
    async getProductsByCategory(category, limit = 10) {
        const query = `
            query GetProducts($category: String, $limit: Int) {
                products(category: $category, limit: $limit) {
                    id
                    name
                    description
                    category
                    price
                }
            }
        `;

        const data = await this.query(query, { category, limit });
        return data.products || [];
    }

    /**
     * Get a single product by ID
     * @param {string} id - Product ID
     * @returns {Promise<object>} Product object
     */
    async getProduct(id) {
        const query = `
            query GetProduct($id: ID!) {
                product(id: $id) {
                    id
                    name
                    description
                    category
                    price
                }
            }
        `;

        const data = await this.query(query, { id });
        return data.product;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GraphQLClient;
}

