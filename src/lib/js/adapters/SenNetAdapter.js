import SankeyAdapter from './SankeyAdapter.js'

class SenNetAdapter extends SankeyAdapter {

    constructor(context, ops = {}) {
        super(context, ops);
        this.facetsMap = {
            organ: 'origin_samples.organ.keyword',
            source_type: 'sources.source_type',
            analyte_class: 'dataset_type_hierarchy.analyte.keyword',
            dataset_type: 'dataset_type_hierarchy.dataset_type.keyword'
        }
    }

    onDataBuildCallback() {
        this.urlFilters = this.getSankeyFilters(this.facetsMap)
    }

    /**
     * Get additional filters that were passed to the sankey
     * @param facetsMap
     * @returns {{}}
     */
    getSankeyFilters(facetsMap = {}) {
        let additionalFilters = ''
        let facet
        let properFacetName
        const format = (f) => Array.isArray(f) ? f.join(',') : f.toString()
        for (let f in this.ctx.filters) {
            facet = facetsMap[f] || f
            properFacetName = this.ctx.filters[f]
            let nameFromData = this.getDataValueByColumn(f, this.ctx.filters[f])
            properFacetName = nameFromData.length ? nameFromData : properFacetName
            if (this.isOrganColumn(f)) {
                properFacetName = Array.from(this.ctx.organsDictByCategory[properFacetName])
            }
            additionalFilters += `;${facet}=${format(properFacetName)}`
        }
        SankeyAdapter.log('getSankeyFilters', {color: 'purple', data: {facetsMap, additionalFilters}})
        return additionalFilters
    }

    /**
     * Returns urls for production.
     * @returns {{portal: string, api: {sankey: string}}}
     */
    getProdEnv() {
        return {
            portal: 'https://data.sennetconsortium.org/'
        }
    }

    /**
     * Returns urls for dev.
     * @returns {{portal: string, api: {sankey: string}}}
     */
    getDevEnv() {
        return {
            portal: 'https://data.dev.sennetconsortium.org/'
        }
    }

    /**
     * Callback when building css for nodes
     * @param {object} d
     * @returns {string|string}
     */
    onNodeBuildCssCallback(d, type = 'node') {
        if (this.eq(d.columnName, this.ctx.validFilterMap.dataset_type) || this.eq(d.columnName, this.ctx.validFilterMap.analyte_class)) {
            const assay = this.captureByKeysValue({
                matchKey: d.columnName,
                matchValue: d.name,
                keepKey: 'dataset_type_description'
            }, this.ctx.rawData)
            return assay.length <= 0 ? `c-sankey__entity--default c-sankey__${type}--default` : ''
        }
        return ''
    }

    /**
     * Callback when building css for link
     * @param {object} d
     * @returns {string|string}
     */
    onLinkBuildCssCallback(d) {
        return this.onNodeBuildCssCallback(d.source, 'link')
    }

    /**
     * Callback from click a link
     * @param {object} d
     */
    goToFromLink(d) {
        const source = this.goTo(d.source)
        const target = this.goTo(d.target)
        console.log('ts', source, target)
        const filterString = `${source.filter};${target.filter}${source.addFilters}`
        SankeyAdapter.log('goToFromLink', {data: filterString})
        const filters = this.encodeSearchQueryParam(this.buildSearchState(filterString))
        if (source.baseUrl && target.baseUrl) {
            this.openUrl(`${source.baseUrl}${filters}`)
        }
    }

    /**
     * Callback from clicking a node
     * @param {object} d
     */
    goToFromNode(d) {
        const {baseUrl, filter, addFilters} = this.goTo(d)

        if (baseUrl) {
            const filters = this.encodeSearchQueryParam(
                this.buildSearchState(`${filter}${addFilters}`)
            )

            this.openUrl(`${baseUrl}${filters}`)
        }
    }

    /**
     * Opens a new tab/window based on data
     * @param {object} d - The current data node
     */
    goTo(d) {
        let col = this.filterMap[d.columnName]

        let values = [d.name]

        if (col === 'organ') {
            values = this.ctx.organsDictByCategory[d.name]
        }

        if (col === 'dataset_type' || col === 'analyte_class') {
            values = this.captureByKeysValue({
                matchKey: d.columnName,
                matchValue: d.name,
                keepKey: 'dataset_type_description'
            }, this.ctx.rawData)
            // It should point to the dataset_type even if col is analyte_class
            col = 'dataset_type'
        }

        const facet = this.facetsMap[col] || col
        const urlFilters = this.urlFilters || ''
        const addFilters = `;data_class=Create Dataset Activity;entity_type=Dataset${urlFilters}`
        if (values && (values.length || values.size)) {
            values = Array.from(values)
            const filter = `${facet}=${values.join(',')}`
            const baseUrl = `${this.getUrls().portal}search?s=`
            return {baseUrl, filter, addFilters}
        }
        return {}
    }

    /**
     * Builds the SenNet search state from filter parameters.
     * @param {string} uriComponent - Semicolon-separated filters
     * @returns {object}
     */
    buildSearchState(uriComponent) {
        const state = {
            n: 20,
            f: []
        }

        const strFilters = uriComponent.split(';').map(f => f.trim())

        for (const f of strFilters) {
            const [field, values] = f.split('=')

            if (field && values) {
                state.f.push({
                    field: field.trim(),
                    values: values.split(',').map(v => v.trim()),
                    type: 'any'
                })
            }
        }

        return state
    }
}

try {
    window.SenNetAdapter = SenNetAdapter
} catch (e) {
}

export default SenNetAdapter