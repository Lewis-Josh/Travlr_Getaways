const escapeRegex = (value) => {
    return value
        .toString()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const toSafeString = (value) => {
    if (value === null || value === undefined) {
        return '';
    }

    return value.toString().trim();
};

const parsePositiveNumber = (value) => {
    const safeValue = toSafeString(value)
        .replace(/,/g, '')
        .replace(/[^0-9.]/g, '');

    if (!safeValue) {
        return null;
    }

    const parsedValue = Number(safeValue);

    if (Number.isNaN(parsedValue) || parsedValue < 0) {
        return null;
    }

    return parsedValue;
};

const parseStartDate = (value) => {
    const safeValue = toSafeString(value);

    if (!safeValue) {
        return null;
    }

    const parsedDate = new Date(safeValue);

    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    parsedDate.setHours(0, 0, 0, 0);

    return parsedDate;
};

const buildCaseInsensitiveRegex = (value) => {
    return new RegExp(escapeRegex(value), 'i');
};

const buildKeywordFilter = (keyword) => {
    const keywordRegex = buildCaseInsensitiveRegex(keyword);

    return {
        $or: [
            { code: keywordRegex },
            { name: keywordRegex },
            { resort: keywordRegex },
            { description: keywordRegex }
        ]
    };
};

const buildNumericValueExpression = (fieldName) => {
    return {
        $let: {
            vars: {
                numericText: {
                    $regexFind: {
                        input: {
                            $ifNull: [`$${fieldName}`, '']
                        },
                        regex: /[0-9][0-9,]*(\.[0-9]+)?/
                    }
                }
            },
            in: {
                $convert: {
                    input: {
                        $replaceAll: {
                            input: {
                                $ifNull: ['$$numericText.match', '']
                            },
                            find: ',',
                            replacement: ''
                        }
                    },
                    to: 'double',
                    onError: null,
                    onNull: null
                }
            }
        }
    };
};

const buildNumericRangeExpression = (fieldName, minimumValue, maximumValue) => {
    const numericValueExpression = buildNumericValueExpression(fieldName);
    const rangeConditions = [
        {
            $ne: ['$$numericValue', null]
        }
    ];

    if (minimumValue !== null) {
        rangeConditions.push({
            $gte: ['$$numericValue', minimumValue]
        });
    }

    if (maximumValue !== null) {
        rangeConditions.push({
            $lte: ['$$numericValue', maximumValue]
        });
    }

    return {
        $expr: {
            $let: {
                vars: {
                    numericValue: numericValueExpression
                },
                in: {
                    $and: rangeConditions
                }
            }
        }
    };
};

const buildSortOptions = (sortValue) => {
    const safeSortValue = toSafeString(sortValue);

    switch (safeSortValue) {
        case 'name':
            return { name: 1 };

        case 'startDate':
        case 'start':
            return { start: 1, name: 1 };

        case 'priceLowToHigh':
            return { perPerson: 1, name: 1 };

        case 'priceHighToLow':
            return { perPerson: -1, name: 1 };

        case 'resort':
            return { resort: 1, name: 1 };

        case 'code':
            return { code: 1 };

        case 'bestMatch':
        default:
            return { name: 1 };
    }
};

const buildTripQuery = (queryParams) => {
    const filters = [];
    const activeFilters = [];

    const keyword = toSafeString(queryParams.keyword);
    const resort = toSafeString(queryParams.resort);
    const maxPrice = parsePositiveNumber(queryParams.maxPrice);
    const minLength = parsePositiveNumber(queryParams.minLength);
    const maxLength = parsePositiveNumber(queryParams.maxLength);
    const startDate = parseStartDate(queryParams.startDate);

    if (keyword) {
        filters.push(buildKeywordFilter(keyword));
        activeFilters.push('keyword');
    }

    if (resort) {
        filters.push({
            resort: buildCaseInsensitiveRegex(resort)
        });
        activeFilters.push('resort');
    }

    if (maxPrice !== null) {
        filters.push(
            buildNumericRangeExpression('perPerson', null, maxPrice)
        );
        activeFilters.push('maxPrice');
    }

    if (minLength !== null || maxLength !== null) {
        filters.push(
            buildNumericRangeExpression('length', minLength, maxLength)
        );
        activeFilters.push('length');
    }

    if (startDate) {
        filters.push({
            start: {
                $gte: startDate
            }
        });
        activeFilters.push('startDate');
    }

    const filter = filters.length > 0
        ? { $and: filters }
        : {};

    const sort = buildSortOptions(queryParams.sort || queryParams.sortBy);

    return {
        filter: filter,
        sort: sort,
        activeFilters: activeFilters
    };
};

module.exports = {
    buildTripQuery
};