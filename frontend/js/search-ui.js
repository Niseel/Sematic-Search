/**
 * Search UI Controller
 * Handles search input, debouncing, and result display
 */

class SearchUI {
    constructor(graphQLClient) {
        this.client = graphQLClient;
        this.searchInput = document.getElementById('searchInput');
        this.searchButton = document.getElementById('searchButton');
        this.resultsContainer = document.getElementById('resultsContainer');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.errorMessage = document.getElementById('errorMessage');
        this.searchInfo = document.getElementById('searchInfo');
        this.debounceTimer = null;
        this.currentQuery = '';

        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Search button click
        this.searchButton.addEventListener('click', () => {
            this.performSearch();
        });

        // Enter key in search input
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performSearch();
            }
        });

        // Real-time search with debounce
        this.searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            if (query.length >= 2) {
                this.debounceSearch(query);
            } else {
                this.clearResults();
            }
        });
    }

    /**
     * Debounce search to avoid too many API calls
     * @param {string} query - Search query
     */
    debounceSearch(query) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.performSearch(query);
        }, 300);
    }

    /**
     * Perform search operation
     * @param {string} query - Optional query (uses input value if not provided)
     */
    async performSearch(query = null) {
        const searchQuery = query || this.searchInput.value.trim();

        if (!searchQuery) {
            this.showError('Please enter a search query');
            return;
        }

        this.currentQuery = searchQuery;
        this.hideError();
        this.showLoading();
        this.clearResults();

        try {
            const startTime = performance.now();
            const results = await this.client.searchProducts(searchQuery, 10);
            const endTime = performance.now();
            const searchTime = ((endTime - startTime) / 1000).toFixed(2);

            this.hideLoading();
            this.displayResults(results, searchTime);
        } catch (error) {
            this.hideLoading();
            this.showError(`Search failed: ${error.message}`);
            console.error('Search error:', error);
        }
    }

    /**
     * Display search results
     * @param {Array} results - Array of search results
     * @param {string} searchTime - Time taken for search
     */
    displayResults(results, searchTime) {
        this.resultsContainer.innerHTML = '';

        if (results.length === 0) {
            this.resultsContainer.innerHTML = `
                <div class="no-results">
                    <h2>No results found</h2>
                    <p>Try different keywords or check your spelling</p>
                </div>
            `;
            this.searchInfo.textContent = `No results found for "${this.currentQuery}"`;
            return;
        }

        // Update search info
        this.searchInfo.textContent = `Found ${results.length} result${results.length !== 1 ? 's' : ''} in ${searchTime}s`;

        // Display each result
        results.forEach((result) => {
            const card = this.createResultCard(result);
            this.resultsContainer.appendChild(card);
        });
    }

    /**
     * Create a result card element
     * @param {object} result - Search result object
     * @returns {HTMLElement} Result card element
     */
    createResultCard(result) {
        const card = document.createElement('div');
        card.className = 'result-card';

        const similarity = (result.similarity * 100).toFixed(1);
        const product = result.product;

        card.innerHTML = `
            <div class="result-header">
                <div>
                    <h3 class="result-title">${this.escapeHtml(product.name)}</h3>
                    <span class="result-category">${this.escapeHtml(product.category)}</span>
                </div>
                <div class="similarity-badge">${similarity}% match</div>
            </div>
            <p class="result-description">${this.escapeHtml(product.description)}</p>
            <div class="result-price">$${parseFloat(product.price).toFixed(2)}</div>
        `;

        return card;
    }

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Show loading indicator
     */
    showLoading() {
        this.loadingIndicator.classList.remove('hidden');
    }

    /**
     * Hide loading indicator
     */
    hideLoading() {
        this.loadingIndicator.classList.add('hidden');
    }

    /**
     * Show error message
     * @param {string} message - Error message
     */
    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.classList.remove('hidden');
    }

    /**
     * Hide error message
     */
    hideError() {
        this.errorMessage.classList.add('hidden');
    }

    /**
     * Clear search results
     */
    clearResults() {
        this.resultsContainer.innerHTML = '';
        this.searchInfo.textContent = '';
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SearchUI;
}

