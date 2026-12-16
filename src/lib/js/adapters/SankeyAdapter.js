import Util from '../util/Util.js'
import {compressToEncodedURIComponent} from 'lz-string'

class SankeyAdapter {

    constructor(context, ops = {}) {
        this.ops = ops || {}
        this.ctx = context
        this.filterMap = context.flipObj(context.validFilterMap)
    }

    /**
     * Compresses an object into a URL-safe encoded string.
     * @param {object} state - Search state to compress
     * @returns {string}
     */
    encodeSearchQueryParam(state) {
        return compressToEncodedURIComponent(JSON.stringify(state))
    }

    /**
     * Checks equality.
     * @param s1
     * @param s2
     * @param insensitive
     * @returns {boolean}
     */
    eq(s1, s2, insensitive = true) {
        return Util.eq(s1, s2, insensitive)
    }

    /**
     * Checks if current column is organ column
     * @param col
     * @returns {boolean}
     */
    isOrganColumn(col) {
        return this.eq(col, 'organ')
    }

    /**
     * Checks if current column is status column
     * @param col
     * @returns {boolean}
     */
    isStatusColumn(col) {
        return this.eq(col, 'status')
    }

    /**
     * Checks if current column is dataset type column
     * @param col
     * @returns {boolean}
     */
    isDatasetTypeColumn(col) {
        return this.eq(col, 'dataset_type')
    }

    /**
     * Returns the actual value from the data with proper casing
     * @param col
     * @param needles
     * @returns {any[]}
     */
    getDataValueByColumn(col, needles) {
        if (this.ctx.validFilterMap[col] === undefined) return []
        needles = needles.split(',')
        let values = new Set()
        const validFilters = {
            [this.ctx.validFilterMap[col]]: needles
        }

        this.ctx.filteredData.forEach((row, index) => {

            for (const [field, validValues] of Object.entries(validFilters)) {
                let rowValues = Array.isArray(row[field]) ? row[field] : [row[field]]
                for (let v of rowValues) {
                    if (validValues.includes(v.toLowerCase())) {
                        let group = [v]
                        group.forEach(item => values.add(item))
                    }
                }
            }

        })
        return Array.from(values)
    }

    /**
     * Will capture data from particular dictionary given matching keys and values.
     * @param {object} keys The keys and values to match against
     * @param {array} data List of data to filter through
     * @returns {*}
     */
    captureByKeysValue(keys, data) {
        return Util.captureByKeysValue(keys, data)
    }

    /**
     * Gets the env function.
     * @returns {string}
     */
    getEnv() {
        return SankeyAdapter.isLocal() && !this.ops.isProd ? 'getDevEnv' : 'getProdEnv'
    }

    /**
     * Opens a given url in blank tab.
     * @param {string} url
     */
    openUrl(url) {
        const a = document.createElement('a')
        a.href = url
        a.setAttribute('target', '_blank')
        document.body.append(a)
        a.click()
        a.remove()
    }

    /**
     * Gets urls required for viewing sankey
     * @returns {*}
     */
    getUrls() {
        const envFn = this.ops.env || this.getEnv()
        this.ops.urls = this.ops.urls || {}
        let urls = this[envFn]()
        Object.assign(urls, this.ops.urls)

        return urls
    }

    /**
     * Checks if running in local or dev env
     * @returns {boolean}
     */
    static isLocal() {
        return Util.isLocal()
    }

    /**
     * Logs message to screen
     * @param {string} msg The message to display
     * @param {object} ops Color options for console
     */
    static log(msg, ops) {
        Util.log(msg, ops)
    }

    /**
     *  Logs message to screen.
     * @param {string} msg The message to display
     * @param {string} fn The type of message {log|warn|error}
     */
    log(msg, fn = 'log') {
        SankeyAdapter.log(msg, {fn})
    }
}

export default SankeyAdapter